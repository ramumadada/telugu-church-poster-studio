import {
  CONCEPT_ENRICHMENT_JSON_SCHEMA,
  DAILY_ENRICHMENT_JSON_SCHEMA,
  SEASONAL_CALENDAR_SPECS,
  buildConceptEnrichmentPrompt,
  buildDailyEnrichmentPrompt,
  buildDailyShowcasePack,
  resolveSeasonForDate,
  sanitizeConceptEnrichment,
  toIsoDateString,
  type AiDailyCardSuggestion,
} from '../src/lib/showcase/dailyCalendar';
import type {
  DailyShowcasePack,
  SeasonalEventId,
} from '../src/types/poster';
import {
  getConfiguredProvidersSummary,
  runFreeGenAiJsonCascade,
  type WorkerEnv,
  type WorkerExecutionContext,
  type WorkerScheduledEvent,
} from './genaiCascade';

export const DAILY_KV_TTL_SECONDS = 172_800; // 48 hours
export const DAILY_SHOWCASE_CACHE_CONTROL = 'public, max-age=1800';

const CORS_HEADERS: Record<string, string> = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, x-user-gemini-key',
};

interface DailyAiEnrichmentResponse {
  suggestions?: AiDailyCardSuggestion[];
}

interface GenerateConceptRequestBody {
  conceptText?: unknown;
  includeEnglishVerse?: unknown;
}

function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders: Record<string, string> = {},
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Robots-Tag': 'noindex, nofollow',
      ...CORS_HEADERS,
      ...extraHeaders,
    },
  });
}

function logStructured(
  level: 'info' | 'error',
  event: string,
  fields: Record<string, unknown> = {},
): void {
  const payload = JSON.stringify({
    level,
    event,
    timestamp: new Date().toISOString(),
    ...fields,
  });
  if (level === 'error') {
    console.error(payload);
    return;
  }
  console.log(payload);
}

function parseValidSeasonOverride(
  raw: string | null,
): SeasonalEventId | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim() as SeasonalEventId;
  return trimmed in SEASONAL_CALENDAR_SPECS ? trimmed : undefined;
}

function isDailyShowcasePack(value: unknown): value is DailyShowcasePack {
  if (!value || typeof value !== 'object') return false;
  const candidate = value as Partial<DailyShowcasePack>;
  return (
    typeof candidate.dateIso === 'string' &&
    typeof candidate.activeSeasonId === 'string' &&
    Array.isArray(candidate.cards) &&
    candidate.cards.length > 0
  );
}

async function readPackFromKv(
  env: WorkerEnv,
  cacheKey: string,
): Promise<DailyShowcasePack | null> {
  if (!env.DAILY_SHOWCASE_KV) return null;
  try {
    const raw = await env.DAILY_SHOWCASE_KV.get(cacheKey, 'json');
    if (typeof raw === 'string') {
      const parsed = JSON.parse(raw) as unknown;
      return isDailyShowcasePack(parsed) ? parsed : null;
    }
    return isDailyShowcasePack(raw) ? raw : null;
  } catch (err) {
    logStructured('error', 'kv_read_failed', {
      cacheKey,
      error: err instanceof Error ? err.message : 'unknown',
    });
    return null;
  }
}

async function writePackToKv(
  env: WorkerEnv,
  cacheKey: string,
  pack: DailyShowcasePack,
): Promise<void> {
  if (!env.DAILY_SHOWCASE_KV) return;
  try {
    await env.DAILY_SHOWCASE_KV.put(cacheKey, JSON.stringify(pack), {
      expirationTtl: DAILY_KV_TTL_SECONDS,
    });
  } catch (err) {
    // Non-fatal if KV write fails in degraded mode.
    logStructured('error', 'kv_write_failed', {
      cacheKey,
      error: err instanceof Error ? err.message : 'unknown',
    });
  }
}

export async function generateAndCacheDailyShowcase(
  dateIso: string,
  env: WorkerEnv,
  options: { seasonOverride?: SeasonalEventId; writeKv?: boolean } = {},
): Promise<DailyShowcasePack> {
  const aiResult = await runFreeGenAiJsonCascade<DailyAiEnrichmentResponse>({
    prompt: buildDailyEnrichmentPrompt(dateIso, options.seasonOverride),
    schema: DAILY_ENRICHMENT_JSON_SCHEMA as unknown as Record<string, unknown>,
    env,
    timeoutMs: 18_000,
  });

  const aiSuggestions = Array.isArray(aiResult?.data?.suggestions)
    ? aiResult.data.suggestions
    : undefined;

  const pack = buildDailyShowcasePack(dateIso, {
    seasonOverride: options.seasonOverride,
    aiEnrichments: aiSuggestions,
    generatedBy: aiResult?.provider ?? 'deterministic-calendar',
    updatedAtIso: new Date().toISOString(),
  });

  if (options.writeKv !== false && !options.seasonOverride) {
    await writePackToKv(env, `daily:${dateIso}`, pack);
  }

  return pack;
}

async function handleHealthRequest(env: WorkerEnv): Promise<Response> {
  const dateIso = toIsoDateString(new Date());
  const season = resolveSeasonForDate(dateIso);
  return jsonResponse(
    {
      ok: true,
      service: 'telugu-church-poster-studio-worker',
      dateIso,
      activeSeasonId: season.id,
      kvConfigured: Boolean(env.DAILY_SHOWCASE_KV),
      providers: getConfiguredProvidersSummary(env),
    },
    200,
    { 'Cache-Control': 'no-store' },
  );
}

async function handleDailyShowcaseRequest(
  url: URL,
  env: WorkerEnv,
): Promise<Response> {
  const rawDate = url.searchParams.get('date');
  const dateIso =
    rawDate && /^\d{4}-\d{2}-\d{2}$/.test(rawDate.trim())
      ? toIsoDateString(rawDate.trim())
      : toIsoDateString(new Date());
  const seasonOverride = parseValidSeasonOverride(url.searchParams.get('season'));
  const forceRefresh =
    url.searchParams.get('refresh') === '1' ||
    url.searchParams.get('refresh') === 'true';

  const cacheKey = `daily:${dateIso}`;
  if (!seasonOverride && !forceRefresh) {
    const cached = await readPackFromKv(env, cacheKey);
    if (cached) {
      logStructured('info', 'daily_showcase_served', {
        dateIso,
        activeSeasonId: cached.activeSeasonId,
        source: 'kv-cache',
        generatedBy: cached.generatedBy,
      });
      return jsonResponse(cached, 200, {
        'Cache-Control': DAILY_SHOWCASE_CACHE_CONTROL,
        'X-Showcase-Source': 'kv-cache',
      });
    }
  }

  const pack = await generateAndCacheDailyShowcase(dateIso, env, {
    seasonOverride,
    writeKv: !seasonOverride,
  });

  const source =
    pack.generatedBy === 'deterministic-calendar' ? 'calendar' : 'genai-live';
  logStructured('info', 'daily_showcase_served', {
    dateIso,
    activeSeasonId: pack.activeSeasonId,
    source,
    generatedBy: pack.generatedBy,
    seasonOverride: seasonOverride ?? null,
  });

  return jsonResponse(pack, 200, {
    'Cache-Control': seasonOverride ? 'no-store' : DAILY_SHOWCASE_CACHE_CONTROL,
    'X-Showcase-Source': source,
  });
}

async function handleGenerateConceptRequest(
  request: Request,
  env: WorkerEnv,
): Promise<Response> {
  let body: GenerateConceptRequestBody;
  try {
    body = (await request.json()) as GenerateConceptRequestBody;
  } catch {
    return jsonResponse(
      { ok: false, error: 'Invalid JSON request body.' },
      400,
      { 'Cache-Control': 'no-store' },
    );
  }

  const conceptText =
    typeof body.conceptText === 'string' ? body.conceptText.trim() : '';
  if (!conceptText) {
    return jsonResponse(
      { ok: false, error: 'conceptText is required.' },
      400,
      { 'Cache-Control': 'no-store' },
    );
  }

  const includeEnglishVerse = Boolean(body.includeEnglishVerse);
  // Ephemeral BYO key passed per-request only; never stored, logged, or echoed.
  const userGeminiApiKey =
    request.headers.get('x-user-gemini-key')?.trim() || undefined;
  const hasByoKey = Boolean(userGeminiApiKey);

  const cascadeResult = await runFreeGenAiJsonCascade<Record<string, unknown>>({
    prompt: buildConceptEnrichmentPrompt(conceptText, includeEnglishVerse),
    schema: CONCEPT_ENRICHMENT_JSON_SCHEMA as unknown as Record<string, unknown>,
    env,
    userGeminiApiKey,
  });

  if (!cascadeResult) {
    logStructured('info', 'concept_enrichment_completed', {
      outcome: 'fallback',
      provider: 'deterministic-calendar',
      hasByoKey,
      includeEnglishVerse,
    });
    return jsonResponse(
      {
        ok: false,
        provider: 'deterministic-calendar',
        fallback: true,
        message: 'No free GenAI provider available; use local concept engine.',
      },
      200,
      { 'Cache-Control': 'no-store' },
    );
  }

  const sanitized = sanitizeConceptEnrichment(cascadeResult.data);
  if (!sanitized) {
    logStructured('info', 'concept_enrichment_completed', {
      outcome: 'invalid-provider-payload',
      provider: 'deterministic-calendar',
      hasByoKey,
      includeEnglishVerse,
    });
    return jsonResponse(
      {
        ok: false,
        provider: 'deterministic-calendar',
        fallback: true,
        message: 'Provider returned invalid metadata; use local concept engine.',
      },
      200,
      { 'Cache-Control': 'no-store' },
    );
  }

  logStructured('info', 'concept_enrichment_completed', {
    outcome: 'enriched',
    provider: cascadeResult.provider,
    hasByoKey,
    includeEnglishVerse,
  });

  return jsonResponse(
    {
      ok: true,
      provider: cascadeResult.provider,
      ...sanitized,
    },
    200,
    { 'Cache-Control': 'no-store' },
  );
}

const worker = {
  async scheduled(
    event: WorkerScheduledEvent,
    env: WorkerEnv,
    ctx?: WorkerExecutionContext,
  ): Promise<DailyShowcasePack> {
    const scheduledDate =
      typeof event?.scheduledTime === 'number' &&
      Number.isFinite(event.scheduledTime)
        ? new Date(event.scheduledTime)
        : new Date();
    const dateIso = toIsoDateString(scheduledDate);
    const work = generateAndCacheDailyShowcase(dateIso, env, { writeKv: true });
    ctx?.waitUntil?.(work);
    const pack = await work;
    logStructured('info', 'scheduled_daily_showcase', {
      dateIso,
      activeSeasonId: pack.activeSeasonId,
      generatedBy: pack.generatedBy,
    });
    return pack;
  },

  async fetch(
    request: Request,
    env: WorkerEnv,
    _ctx?: WorkerExecutionContext,
  ): Promise<Response> {
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: CORS_HEADERS,
      });
    }

    const url = new URL(request.url);

    if (request.method === 'GET' && url.pathname === '/api/health') {
      return handleHealthRequest(env);
    }

    if (request.method === 'GET' && url.pathname === '/api/daily-showcase') {
      return handleDailyShowcaseRequest(url, env);
    }

    if (request.method === 'POST' && url.pathname === '/api/generate-concept') {
      return handleGenerateConceptRequest(request, env);
    }

    if (env.ASSETS && typeof env.ASSETS.fetch === 'function') {
      return env.ASSETS.fetch(request);
    }

    return jsonResponse({ ok: false, error: 'Not Found' }, 404, {
      'Cache-Control': 'no-store',
    });
  },
};

export default worker;
export type {
  WorkerEnv,
  WorkerExecutionContext,
  WorkerScheduledEvent,
} from './genaiCascade';
