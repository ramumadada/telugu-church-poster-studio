import {
  GEMINI_PRIMARY_MODEL,
  parseJsonObjectFromModelText,
  requestGeminiInteractionsJson,
} from '../src/lib/showcase/dailyCalendar';
import type { GenAiProviderId } from '../src/types/poster';

export const WORKERS_AI_MODEL = '@cf/aisingapore/gemma-sea-lion-v4-27b-it';
export const GROQ_CHAT_COMPLETIONS_ENDPOINT =
  'https://api.groq.com/openai/v1/chat/completions';
export const GROQ_MODEL = 'openai/gpt-oss-20b';
export const OPENROUTER_CHAT_COMPLETIONS_ENDPOINT =
  'https://openrouter.ai/api/v1/chat/completions';
export const OPENROUTER_MODEL = 'openrouter/free';

export interface KVNamespaceBinding {
  get(key: string): Promise<string | null>;
  get(key: string, type: 'text'): Promise<string | null>;
  get<T = unknown>(key: string, type: 'json'): Promise<T | null>;
  put(
    key: string,
    value: string,
    options?: {
      expiration?: number;
      expirationTtl?: number;
      metadata?: Record<string, unknown>;
    },
  ): Promise<void>;
  delete?(key: string): Promise<void>;
}

export interface WorkersAiBinding {
  run(model: string, input: Record<string, unknown>): Promise<unknown>;
}

export interface AssetsFetcherBinding {
  fetch(request: Request): Promise<Response>;
}

export interface WorkerExecutionContext {
  waitUntil(promise: Promise<unknown>): void;
  passThroughOnException?(): void;
}

export interface WorkerScheduledEvent {
  scheduledTime?: number;
  cron?: string;
}

export interface WorkerEnv {
  GEMINI_API_KEY?: string;
  GROQ_API_KEY?: string;
  OPENROUTER_API_KEY?: string;
  AI?: WorkersAiBinding;
  DAILY_SHOWCASE_KV?: KVNamespaceBinding;
  ASSETS?: AssetsFetcherBinding;
}

export interface ConfiguredProvidersSummary {
  geminiFree: boolean;
  cloudflareWorkersAi: boolean;
  groqFree: boolean;
  openRouterFree: boolean;
}

export type ActiveGenAiProviderId = Exclude<
  GenAiProviderId,
  'deterministic-calendar'
>;

export interface GenAiCascadeInput {
  prompt: string;
  schema: Record<string, unknown>;
  env: WorkerEnv;
  fetcher?: typeof fetch;
  systemInstruction?: string;
  timeoutMs?: number;
  userGeminiApiKey?: string;
}

export interface GenAiCascadeResult<T> {
  provider: ActiveGenAiProviderId;
  model: string;
  data: T;
}

interface OpenAiCompatibleResponse {
  choices?: Array<{
    message?: {
      content?: unknown;
    };
  }>;
}

interface WorkersAiResponseShape {
  response?: unknown;
  choices?: Array<{
    message?: {
      content?: unknown;
    };
  }>;
}

const DEFAULT_SYSTEM_INSTRUCTION =
  'You are a bilingual Telugu Unicode and English assistant for Telugu Christian churches. Return strict valid JSON only, with NFC-normalized Telugu Unicode.';

export function getConfiguredProvidersSummary(
  env: WorkerEnv,
): ConfiguredProvidersSummary {
  return {
    geminiFree: Boolean(env.GEMINI_API_KEY && env.GEMINI_API_KEY.trim().length > 0),
    cloudflareWorkersAi: Boolean(env.AI && typeof env.AI.run === 'function'),
    groqFree: Boolean(env.GROQ_API_KEY && env.GROQ_API_KEY.trim().length > 0),
    openRouterFree: Boolean(
      env.OPENROUTER_API_KEY && env.OPENROUTER_API_KEY.trim().length > 0,
    ),
  };
}

function extractWorkersAiJson<T>(rawResult: unknown): T | null {
  if (!rawResult) return null;
  if (typeof rawResult === 'string') {
    return parseJsonObjectFromModelText<T>(rawResult);
  }
  if (typeof rawResult === 'object') {
    const obj = rawResult as WorkersAiResponseShape;
    if (obj.response !== undefined) {
      return parseJsonObjectFromModelText<T>(obj.response);
    }
    const choiceText = obj.choices?.[0]?.message?.content;
    if (choiceText !== undefined) {
      return parseJsonObjectFromModelText<T>(choiceText);
    }
    return parseJsonObjectFromModelText<T>(obj);
  }
  return null;
}

async function runWorkersAiProvider<T>(
  ai: WorkersAiBinding,
  prompt: string,
  schema: Record<string, unknown>,
  systemInstruction: string,
  timeoutMs: number,
): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const runPromise = ai.run(WORKERS_AI_MODEL, {
      messages: [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: prompt },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: schema,
      },
      max_tokens: 1500,
      temperature: 0.3,
    });

    const timeoutPromise = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error('Workers AI timeout')), timeoutMs);
    });

    const rawResult = await Promise.race([runPromise, timeoutPromise]);
    const parsed = extractWorkersAiJson<T>(rawResult);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
  }
}

async function runOpenAiCompatibleJsonProvider<T>(params: {
  endpoint: string;
  apiKey: string;
  model: string;
  prompt: string;
  schema: Record<string, unknown>;
  systemInstruction: string;
  timeoutMs: number;
  fetcher: typeof fetch;
  extraBody?: Record<string, unknown>;
  extraHeaders?: Record<string, string>;
}): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), params.timeoutMs);

  try {
    const response = await params.fetcher(params.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${params.apiKey}`,
        ...(params.extraHeaders ?? {}),
      },
      body: JSON.stringify({
        model: params.model,
        messages: [
          { role: 'system', content: params.systemInstruction },
          {
            role: 'user',
            content: `${params.prompt}\n\nRespond ONLY with valid JSON matching schema: ${JSON.stringify(params.schema)}`,
          },
        ],
        response_format: { type: 'json_object' },
        temperature: 0.4,
        ...(params.extraBody ?? {}),
      }),
      signal: controller.signal,
    });

    if (!response.ok) return null;

    const payload = (await response.json()) as OpenAiCompatibleResponse;
    const rawContent = payload?.choices?.[0]?.message?.content;
    const parsed = parseJsonObjectFromModelText<T>(rawContent);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Executes the $0/month multi-provider GenAI cascade in order:
 * 1. Google Gemini Free (Interactions API: gemini-3.5-flash-lite -> gemini-3.8-flash)
 * 2. Cloudflare Workers AI (@cf/aisingapore/gemma-sea-lion-v4-27b-it)
 * 3. Groq Free (openai/gpt-oss-20b)
 * 4. OpenRouter Free (openrouter/free with provider.require_parameters=true)
 * Skips unconfigured providers and falls back gracefully on 429/errors/timeouts.
 */
export async function runFreeGenAiJsonCascade<T>(
  input: GenAiCascadeInput,
): Promise<GenAiCascadeResult<T> | null> {
  const fetcher = input.fetcher ?? globalThis.fetch;
  const timeoutMs = input.timeoutMs ?? 12_000;
  const systemInstruction = input.systemInstruction ?? DEFAULT_SYSTEM_INSTRUCTION;

  // 1. Gemini Free Tier (user BYO key or Worker secret)
  const geminiKey =
    input.userGeminiApiKey?.trim() || input.env.GEMINI_API_KEY?.trim() || '';
  if (geminiKey && typeof fetcher === 'function') {
    const geminiResult = await requestGeminiInteractionsJson<T>({
      apiKey: geminiKey,
      prompt: input.prompt,
      schema: input.schema,
      systemInstruction,
      fetcher,
      timeoutMs,
    });
    if (geminiResult.ok && geminiResult.data) {
      return {
        provider: 'gemini-free',
        model: geminiResult.model ?? GEMINI_PRIMARY_MODEL,
        data: geminiResult.data,
      };
    }
  }

  // 2. Cloudflare Workers AI (zero external key required)
  if (input.env.AI && typeof input.env.AI.run === 'function') {
    const workersAiData = await runWorkersAiProvider<T>(
      input.env.AI,
      input.prompt,
      input.schema,
      systemInstruction,
      timeoutMs,
    );
    if (workersAiData) {
      return {
        provider: 'cloudflare-workers-ai',
        model: WORKERS_AI_MODEL,
        data: workersAiData,
      };
    }
  }

  // 3. Groq Free Tier
  const groqKey = input.env.GROQ_API_KEY?.trim() || '';
  if (groqKey && typeof fetcher === 'function') {
    const groqData = await runOpenAiCompatibleJsonProvider<T>({
      endpoint: GROQ_CHAT_COMPLETIONS_ENDPOINT,
      apiKey: groqKey,
      model: GROQ_MODEL,
      prompt: input.prompt,
      schema: input.schema,
      systemInstruction,
      timeoutMs,
      fetcher,
    });
    if (groqData) {
      return {
        provider: 'groq-free',
        model: GROQ_MODEL,
        data: groqData,
      };
    }
  }

  // 4. OpenRouter Free Router
  const openRouterKey = input.env.OPENROUTER_API_KEY?.trim() || '';
  if (openRouterKey && typeof fetcher === 'function') {
    const openRouterData = await runOpenAiCompatibleJsonProvider<T>({
      endpoint: OPENROUTER_CHAT_COMPLETIONS_ENDPOINT,
      apiKey: openRouterKey,
      model: OPENROUTER_MODEL,
      prompt: input.prompt,
      schema: input.schema,
      systemInstruction,
      timeoutMs,
      fetcher,
      extraBody: {
        provider: { require_parameters: true },
      },
      extraHeaders: {
        'HTTP-Referer': 'https://telugu-church-poster-studio.workers.dev',
        'X-Title': 'Telugu Church Poster Studio',
      },
    });
    if (openRouterData) {
      return {
        provider: 'openrouter-free',
        model: OPENROUTER_MODEL,
        data: openRouterData,
      };
    }
  }

  return null;
}
