import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  GEMINI_FALLBACK_MODEL,
  GEMINI_INTERACTIONS_ENDPOINT,
  GEMINI_PRIMARY_MODEL,
} from '../src/lib/showcase/dailyCalendar';
import type { DailyShowcasePack } from '../src/types/poster';
import {
  GROQ_CHAT_COMPLETIONS_ENDPOINT,
  OPENROUTER_CHAT_COMPLETIONS_ENDPOINT,
  WORKERS_AI_MODEL,
  runFreeGenAiJsonCascade,
  type KVNamespaceBinding,
  type WorkerEnv,
  type WorkerExecutionContext,
} from '../worker/genaiCascade';
import worker from '../worker/index';

function makeJsonResponse(data: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ 'content-type': 'application/json; charset=utf-8' }),
    json: async () => data,
  } as unknown as Response;
}

function createMemoryKv(): {
  kv: KVNamespaceBinding;
  store: Map<string, { value: string; expirationTtl?: number }>;
} {
  const store = new Map<string, { value: string; expirationTtl?: number }>();
  const kv: KVNamespaceBinding = {
    async get(key: string, type?: 'text' | 'json'): Promise<any> {
      const entry = store.get(key);
      if (!entry) return null;
      if (type === 'json') {
        return JSON.parse(entry.value);
      }
      return entry.value;
    },
    async put(key, value, options) {
      store.set(key, { value, expirationTtl: options?.expirationTtl });
    },
    async delete(key) {
      store.delete(key);
    },
  };
  return { kv, store };
}

function createMockCtx(): {
  ctx: WorkerExecutionContext;
  waitUntilCalls: Promise<unknown>[];
} {
  const waitUntilCalls: Promise<unknown>[] = [];
  return {
    waitUntilCalls,
    ctx: {
      waitUntil(promise: Promise<unknown>) {
        waitUntilCalls.push(promise);
      },
    },
  };
}

describe('Worker Free GenAI Cascade & Compliance', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('calls Gemini Interactions API with compliant models, x-goog-api-key, store=false, and falls back from 429 to Workers AI', async () => {
    const requestedBodies: Array<Record<string, unknown>> = [];

    const mockFetch = vi.fn(async (url: string, init?: RequestInit) => {
      expect(url).toBe(GEMINI_INTERACTIONS_ENDPOINT);
      expect((init?.headers as Record<string, string>)['x-goog-api-key']).toBe(
        'test-gemini-secret-never-leak',
      );
      const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
      requestedBodies.push(body);

      // Verify no legacy/deprecated models are ever requested
      expect(String(body.model)).not.toMatch(/gemini-(1\.5|2\.0|2\.5)/);
      expect(body.store).toBe(false);
      expect(body.response_format).toMatchObject({
        type: 'text',
        mime_type: 'application/json',
      });

      return makeJsonResponse({ error: { message: 'Quota exceeded' } }, 429);
    });

    const aiRun = vi.fn().mockResolvedValueOnce({
      response: JSON.stringify({
        suggestions: [
          {
            slot: 'seasonal-primary',
            eventTitleTe: 'క్రిస్మస్ ఆరాధన వేడుక',
            subtitleTe: 'బెత్లెహేము సువార్త సంతోష కూడిక',
          },
        ],
      }),
    });

    const result = await runFreeGenAiJsonCascade<{
      suggestions: Array<{ slot: string; eventTitleTe: string; subtitleTe: string }>;
    }>({
      prompt: 'Generate Christmas copy',
      schema: { type: 'object' },
      env: {
        GEMINI_API_KEY: 'test-gemini-secret-never-leak',
        AI: { run: aiRun },
      },
      fetcher: mockFetch as unknown as typeof fetch,
    });

    // Tried both gemini-3.5-flash-lite and gemini-3.8-flash on 429, then succeeded via Workers AI
    expect(requestedBodies.map((b) => b.model)).toEqual([
      GEMINI_PRIMARY_MODEL,
      GEMINI_FALLBACK_MODEL,
    ]);
    expect(aiRun).toHaveBeenCalledTimes(1);
    expect(aiRun.mock.calls[0][0]).toBe(WORKERS_AI_MODEL);
    expect(result?.provider).toBe('cloudflare-workers-ai');
    expect(result?.data.suggestions[0].eventTitleTe).toBe('క్రిస్మస్ ఆరాధన వేడుక');
  });

  it('cascades through Groq and OpenRouter when upstream providers fail, and returns null when unconfigured', async () => {
    const fetchOpenRouterFallback = vi.fn(async (url: string, init?: RequestInit) => {
      if (url === GROQ_CHAT_COMPLETIONS_ENDPOINT) {
        return makeJsonResponse({ error: 'Groq rate limit' }, 429);
      }
      if (url === OPENROUTER_CHAT_COMPLETIONS_ENDPOINT) {
        const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
        expect(body.model).toBe('openrouter/free');
        expect(body.provider).toEqual({ require_parameters: true });
        return makeJsonResponse({
          choices: [
            {
              message: {
                content: '{"hello":"telugu"}',
              },
            },
          ],
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    });

    const orResult = await runFreeGenAiJsonCascade<{ hello: string }>({
      prompt: 'Test fallback',
      schema: { type: 'object' },
      env: {
        GROQ_API_KEY: 'test-groq-key',
        OPENROUTER_API_KEY: 'test-openrouter-key',
      },
      fetcher: fetchOpenRouterFallback as unknown as typeof fetch,
    });

    expect(orResult?.provider).toBe('openrouter-free');
    expect(orResult?.data.hello).toBe('telugu');

    // All keys/bindings missing -> null without throwing
    const emptyResult = await runFreeGenAiJsonCascade({
      prompt: 'Test empty',
      schema: { type: 'object' },
      env: {},
    });
    expect(emptyResult).toBeNull();

    // Gemini 401 short-circuits fallback model and moves straight to Groq
    const fetchAuthFailThenGroq = vi.fn(async (url: string) => {
      if (url === GEMINI_INTERACTIONS_ENDPOINT) {
        return makeJsonResponse({ error: 'Invalid key' }, 401);
      }
      if (url === GROQ_CHAT_COMPLETIONS_ENDPOINT) {
        return makeJsonResponse({
          choices: [{ message: { content: '{"providerCheck":"groq-ok"}' } }],
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    });
    const groqResult = await runFreeGenAiJsonCascade<{ providerCheck: string }>({
      prompt: 'Test 401 short-circuit',
      schema: { type: 'object' },
      env: {
        GEMINI_API_KEY: 'bad-gemini-key',
        GROQ_API_KEY: 'valid-groq-key',
      },
      fetcher: fetchAuthFailThenGroq as unknown as typeof fetch,
    });
    expect(fetchAuthFailThenGroq).toHaveBeenCalledTimes(2);
    expect(groqResult?.provider).toBe('groq-free');
    expect(groqResult?.data.providerCheck).toBe('groq-ok');
  });
});

describe('Cloudflare Worker HTTP Routes & Daily Cron Handler', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('serves /api/health with provider booleans and never leaks secret tokens', async () => {
    const { kv } = createMemoryKv();
    const env: WorkerEnv = {
      GEMINI_API_KEY: 'SECRET_GEMINI_TOKEN_DO_NOT_EXPOSE',
      GROQ_API_KEY: 'SECRET_GROQ_TOKEN_DO_NOT_EXPOSE',
      AI: { run: vi.fn() },
      DAILY_SHOWCASE_KV: kv,
    };

    const res = await worker.fetch(
      new Request('https://example.workers.dev/api/health'),
      env,
    );
    expect(res.status).toBe(200);
    const bodyText = await res.text();
    expect(bodyText).not.toContain('SECRET_GEMINI_TOKEN_DO_NOT_EXPOSE');
    expect(bodyText).not.toContain('SECRET_GROQ_TOKEN_DO_NOT_EXPOSE');

    const json = JSON.parse(bodyText) as {
      ok: boolean;
      kvConfigured: boolean;
      providers: {
        geminiFree: boolean;
        cloudflareWorkersAi: boolean;
        groqFree: boolean;
        openRouterFree: boolean;
      };
    };

    expect(json.ok).toBe(true);
    expect(json.kvConfigured).toBe(true);
    expect(json.providers).toEqual({
      geminiFree: true,
      cloudflareWorkersAi: true,
      groqFree: true,
      openRouterFree: false,
    });
  });

  it('writes daily KV cache on Cron scheduled run and serves cached showcase on GET /api/daily-showcase', async () => {
    const { kv, store } = createMemoryKv();
    const { ctx, waitUntilCalls } = createMockCtx();

    const aiRun = vi.fn().mockResolvedValue({
      response: JSON.stringify({
        suggestions: [
          {
            slot: 'seasonal-primary',
            eventTitleTe: 'క్రిస్మస్ క్యారల్స్ మహా కూడిక',
            subtitleTe: 'ప్రభువు నామమున ప్రేమపూర్వక ఆహ్వానం',
          },
        ],
      }),
    });

    const env: WorkerEnv = {
      AI: { run: aiRun },
      DAILY_SHOWCASE_KV: kv,
    };

    const scheduledTime = Date.UTC(2026, 11, 16, 0, 5, 0);
    const cronPack = await worker.scheduled(
      { scheduledTime, cron: '5 0 * * *' },
      env,
      ctx,
    );

    expect(waitUntilCalls.length).toBe(1);
    expect(cronPack.dateIso).toBe('2026-12-16');
    expect(cronPack.activeSeasonId).toBe('advent-carols');
    expect(cronPack.generatedBy).toBe('cloudflare-workers-ai');
    expect(cronPack.cards[0].config.fields.eventTitleTe).toBe(
      'క్రిస్మస్ క్యారల్స్ మహా కూడిక',
    );

    const kvEntry = store.get('daily:2026-12-16');
    expect(kvEntry).toBeDefined();
    expect(kvEntry?.expirationTtl).toBe(172800);

    // Subsequent GET /api/daily-showcase hits KV cache without calling AI again
    aiRun.mockClear();
    const getRes = await worker.fetch(
      new Request(
        'https://example.workers.dev/api/daily-showcase?date=2026-12-16',
      ),
      env,
      ctx,
    );

    expect(getRes.status).toBe(200);
    expect(getRes.headers.get('Access-Control-Allow-Origin')).toBe('*');
    expect(getRes.headers.get('Cache-Control')).toBe('public, max-age=1800');
    expect(getRes.headers.get('X-Showcase-Source')).toBe('kv-cache');
    expect(aiRun).not.toHaveBeenCalled();

    const fetchedPack = (await getRes.json()) as DailyShowcasePack;
    expect(fetchedPack.cards[0].config.fields.eventTitleTe).toBe(
      'క్రిస్మస్ క్యారల్స్ మహా కూడిక',
    );

    // Custom ?season= override bypasses KV cleanly
    const overrideRes = await worker.fetch(
      new Request(
        'https://example.workers.dev/api/daily-showcase?date=2026-12-16&season=easter-resurrection',
      ),
      env,
      ctx,
    );
    const overridePack = (await overrideRes.json()) as DailyShowcasePack;
    expect(overridePack.activeSeasonId).toBe('easter-resurrection');
  });

  it('handles POST /api/generate-concept with BYO key header or Workers AI without leaking keys, and falls back cleanly', async () => {
    const mockFetch = vi.fn().mockResolvedValueOnce(
      makeJsonResponse({
        steps: [
          {
            type: 'model_output',
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  templateId: 'revival-gospel',
                  themeId: 'deep-maroon',
                  designStyleId: 'festive-ribbon',
                  filterId: 'golden-hour',
                  borderFrameId: 'royal-filigree',
                  eventTitleTe: 'యూత్ ఉజ్జీవ సువార్త సభలు',
                  subtitleTe: 'నూతన తరానికి ఆత్మశక్తి ఆహ్వానం',
                  sermonPoints: [
                    '1. క్రీస్తులో నూతన జీవితం',
                    '2. పరిశుద్ధాత్మ శక్తి',
                    '3. సాక్ష్య జీవితం',
                  ],
                  verseRef: '1 Timothy 4:12',
                  visualQuery: 'worship crowd warm lights',
                }),
              },
            ],
          },
        ],
      }),
    );
    vi.stubGlobal('fetch', mockFetch);

    const byoSecret = 'USER_BYO_GEMINI_KEY_NEVER_ECHO';
    const res = await worker.fetch(
      new Request('https://example.workers.dev/api/generate-concept', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-gemini-key': byoSecret,
        },
        body: JSON.stringify({
          conceptText: 'Youth revival night in Vijayawada',
          includeEnglishVerse: true,
        }),
      }),
      {},
    );

    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).not.toContain(byoSecret);

    const json = JSON.parse(text) as Record<string, unknown>;
    expect(json.ok).toBe(true);
    expect(json.provider).toBe('gemini-free');
    expect(json.templateId).toBe('revival-gospel');
    expect(json.designStyleId).toBe('festive-ribbon');
    expect(json.filterId).toBe('golden-hour');
    expect(json.borderFrameId).toBe('royal-filigree');
    expect(json.verseRef).toBe('1 Timothy 4:12');
    expect(json.visualQuery).toBe('worship crowd warm lights');

    // Empty conceptText -> 400
    const badRes = await worker.fetch(
      new Request('https://example.workers.dev/api/generate-concept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conceptText: '   ' }),
      }),
      {},
    );
    expect(badRes.status).toBe(400);

    // No providers configured -> clean deterministic fallback payload
    const fallbackRes = await worker.fetch(
      new Request('https://example.workers.dev/api/generate-concept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ conceptText: 'Sunday worship' }),
      }),
      {},
    );
    expect(fallbackRes.status).toBe(200);
    const fallbackJson = (await fallbackRes.json()) as Record<string, unknown>;
    expect(fallbackJson.ok).toBe(false);
    expect(fallbackJson.provider).toBe('deterministic-calendar');
  });

  it('forwards non-API routes to ASSETS binding and handles CORS OPTIONS preflight', async () => {
    const corsRes = await worker.fetch(
      new Request('https://example.workers.dev/api/daily-showcase', {
        method: 'OPTIONS',
      }),
      {},
    );
    expect(corsRes.status).toBe(204);
    expect(corsRes.headers.get('Access-Control-Allow-Origin')).toBe('*');

    const assetFetch = vi
      .fn()
      .mockResolvedValueOnce(new Response('<html>PWA</html>', { status: 200 }));
    const assetRes = await worker.fetch(
      new Request('https://example.workers.dev/index.html'),
      { ASSETS: { fetch: assetFetch } },
    );
    expect(assetFetch).toHaveBeenCalledTimes(1);
    expect(await assetRes.text()).toBe('<html>PWA</html>');

    const notFoundRes = await worker.fetch(
      new Request('https://example.workers.dev/unknown-path'),
      {},
    );
    expect(notFoundRes.status).toBe(404);
  });
});
