import { createOptimalABVariant } from '../poster/variants';
import { applyBrandToPosterConfig } from '../storage/brandVault';
import type {
  ChurchBrandProfile,
  DailyShowcaseCard,
  DailyShowcasePack,
  ExportFormatId,
  GenAiProviderId,
  PosterConfig,
  PosterDesignStyleId,
  SeasonalEventId,
} from '../../types/poster';
import {
  CONCEPT_ENRICHMENT_JSON_SCHEMA,
  SHOWCASE_SAMPLE_VENUES,
  buildConceptEnrichmentPrompt,
  buildDailyShowcasePack,
  isShowcaseSamplePortrait,
  requestGeminiInteractionsJson,
  sanitizeConceptEnrichment,
  toIsoDateString,
  type ConceptEnrichmentMetadata,
} from './dailyCalendar';

export const GENAI_SETTINGS_STORAGE_KEY = 'tcps_genai_settings_v1';
const DEFAULT_SHOWCASE_TIMEOUT_MS = 4500;
const DEFAULT_CONCEPT_TIMEOUT_MS = 4500;

export interface GenAiClientSettings {
  backendWorkerUrl: string;
  geminiFreeApiKey: string;
}

export interface FetchDailyShowcaseOptions {
  dateIso?: string;
  seasonOverride?: SeasonalEventId;
  forceRefresh?: boolean;
  timeoutMs?: number;
  signal?: AbortSignal;
  fetcher?: typeof fetch;
}

export interface GenAiConceptRequestOptions {
  formatId?: ExportFormatId;
  includeEnglishVerse?: boolean;
  timeoutMs?: number;
  signal?: AbortSignal;
  fetcher?: typeof fetch;
}

export interface GenAiConceptEnrichment extends ConceptEnrichmentMetadata {
  provider: GenAiProviderId;
}

export interface ApplyShowcaseCardOptions {
  preserveBrand: boolean;
  now?: Date;
}

export interface StudioABPair {
  variantA: PosterConfig;
  variantB: PosterConfig;
}

const VALID_PROVIDER_IDS: ReadonlySet<GenAiProviderId> = new Set<GenAiProviderId>([
  'gemini-free',
  'cloudflare-workers-ai',
  'groq-free',
  'openrouter-free',
  'deterministic-calendar',
]);

const DESIGN_STYLE_ALTERNATIVE: Record<PosterDesignStyleId, PosterDesignStyleId> = {
  'festive-ribbon': 'editorial-glass',
  'editorial-glass': 'modern-split-hero',
  'modern-split-hero': 'classic-sanctuary',
  'classic-sanctuary': 'editorial-glass',
  'minimal-bold-type': 'modern-split-hero',
};

function getSafeLocalStorage(): Storage | null {
  try {
    if (typeof globalThis.localStorage === 'undefined') {
      return null;
    }
    return globalThis.localStorage;
  } catch {
    return null;
  }
}

export function normalizeWorkerUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) return '';
  if (trimmed.startsWith('/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    const isHttpLocal =
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1');
    if (parsed.protocol === 'https:' || isHttpLocal) {
      return trimmed;
    }
  } catch {
    return '';
  }
  return '';
}

export function loadGenAiSettings(): GenAiClientSettings {
  const storage = getSafeLocalStorage();
  if (!storage) {
    return { backendWorkerUrl: '', geminiFreeApiKey: '' };
  }
  try {
    const raw = storage.getItem(GENAI_SETTINGS_STORAGE_KEY);
    if (!raw) {
      return { backendWorkerUrl: '', geminiFreeApiKey: '' };
    }
    const parsed = JSON.parse(raw) as Partial<GenAiClientSettings>;
    return {
      backendWorkerUrl:
        typeof parsed.backendWorkerUrl === 'string'
          ? normalizeWorkerUrl(parsed.backendWorkerUrl)
          : '',
      geminiFreeApiKey:
        typeof parsed.geminiFreeApiKey === 'string'
          ? parsed.geminiFreeApiKey.trim()
          : '',
    };
  } catch {
    return { backendWorkerUrl: '', geminiFreeApiKey: '' };
  }
}

export function saveGenAiSettings(
  partial: Partial<GenAiClientSettings>,
): GenAiClientSettings {
  const current = loadGenAiSettings();
  const next: GenAiClientSettings = {
    backendWorkerUrl:
      partial.backendWorkerUrl !== undefined
        ? normalizeWorkerUrl(partial.backendWorkerUrl)
        : current.backendWorkerUrl,
    geminiFreeApiKey:
      partial.geminiFreeApiKey !== undefined
        ? partial.geminiFreeApiKey.trim()
        : current.geminiFreeApiKey,
  };

  const storage = getSafeLocalStorage();
  if (storage) {
    try {
      storage.setItem(GENAI_SETTINGS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota / private-browsing errors cleanly.
    }
  }
  return next;
}

export function clearGenAiSettings(): void {
  const storage = getSafeLocalStorage();
  if (!storage) return;
  try {
    storage.removeItem(GENAI_SETTINGS_STORAGE_KEY);
  } catch {
    // Ignore storage access errors cleanly.
  }
}

function getLocalTodayIso(now: Date = new Date()): string {
  const y = String(now.getFullYear()).padStart(4, '0');
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function canProbeSameOrigin(): boolean {
  if (typeof window === 'undefined') return true;
  return window.location?.protocol !== 'file:';
}

function isValidShowcasePack(data: unknown): data is DailyShowcasePack {
  if (!data || typeof data !== 'object') return false;
  const candidate = data as Partial<DailyShowcasePack>;
  return (
    typeof candidate.dateIso === 'string' &&
    typeof candidate.activeSeasonId === 'string' &&
    Array.isArray(candidate.cards) &&
    candidate.cards.length > 0
  );
}

async function fetchJsonWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  externalSignal?: AbortSignal,
  fetcher: typeof fetch = globalThis.fetch,
): Promise<unknown | null> {
  if (typeof fetcher !== 'function' || externalSignal?.aborted) {
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const onExternalAbort = () => controller.abort();
  externalSignal?.addEventListener('abort', onExternalAbort, { once: true });

  try {
    const response = await fetcher(url, {
      ...init,
      signal: controller.signal,
    });
    if (!response.ok) return null;
    const contentType = response.headers?.get('content-type') ?? '';
    if (!contentType.toLowerCase().includes('application/json')) {
      return null;
    }
    return (await response.json()) as unknown;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

/**
 * Fetches today's Seasonal Daily Showcase Pack from the Cloudflare Worker `/api/daily-showcase`
 * (or configured external Worker URL), falling back deterministically to offline calendar previews.
 */
export async function fetchDailyShowcase(
  options: FetchDailyShowcaseOptions = {},
): Promise<DailyShowcasePack> {
  const dateIso = options.dateIso
    ? toIsoDateString(options.dateIso)
    : getLocalTodayIso();
  const settings = loadGenAiSettings();
  const fetcher = options.fetcher ?? globalThis.fetch;

  if (typeof fetcher === 'function' && (settings.backendWorkerUrl || canProbeSameOrigin())) {
    const query = new URLSearchParams({ date: dateIso });
    if (options.seasonOverride) {
      query.set('season', options.seasonOverride);
    }
    if (options.forceRefresh) {
      query.set('refresh', '1');
    }

    const base = settings.backendWorkerUrl;
    const endpoint = base
      ? `${base}/api/daily-showcase?${query.toString()}`
      : `/api/daily-showcase?${query.toString()}`;

    const payload = await fetchJsonWithTimeout(
      endpoint,
      { method: 'GET' },
      options.timeoutMs ?? DEFAULT_SHOWCASE_TIMEOUT_MS,
      options.signal,
      fetcher,
    );

    if (isValidShowcasePack(payload)) {
      return payload;
    }
  }

  return buildDailyShowcasePack(dateIso, {
    seasonOverride: options.seasonOverride,
  });
}

function parseProviderId(raw: unknown, fallback: GenAiProviderId): GenAiProviderId {
  if (typeof raw === 'string' && VALID_PROVIDER_IDS.has(raw as GenAiProviderId)) {
    return raw as GenAiProviderId;
  }
  return fallback;
}

/**
 * Requests optional free GenAI concept-to-poster metadata from the Worker `/api/generate-concept`
 * or user's BYO free Gemini key (Interactions API). Strictly returns `null` when unavailable.
 */
export async function requestGenAiConceptEnrichment(
  conceptText: string,
  options: GenAiConceptRequestOptions = {},
): Promise<GenAiConceptEnrichment | null> {
  const cleanConcept = conceptText.trim();
  if (!cleanConcept) return null;

  const settings = loadGenAiSettings();
  const fetcher = options.fetcher ?? globalThis.fetch;
  const timeoutMs = options.timeoutMs ?? DEFAULT_CONCEPT_TIMEOUT_MS;

  if (typeof fetcher !== 'function') {
    return null;
  }

  // 1. Explicit Backend Worker URL (with optional user BYO Gemini key forwarded via header)
  if (settings.backendWorkerUrl) {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (settings.geminiFreeApiKey) {
      headers['x-user-gemini-key'] = settings.geminiFreeApiKey;
    }

    const payload = await fetchJsonWithTimeout(
      `${settings.backendWorkerUrl}/api/generate-concept`,
      {
        method: 'POST',
        headers,
        body: JSON.stringify({
          conceptText: cleanConcept,
          formatId: options.formatId,
          includeEnglishVerse: Boolean(options.includeEnglishVerse),
        }),
      },
      timeoutMs,
      options.signal,
      fetcher,
    );

    if (payload && typeof payload === 'object') {
      const obj = payload as Record<string, unknown>;
      if (obj.ok !== false) {
        const sanitized = sanitizeConceptEnrichment(obj);
        if (sanitized) {
          return {
            ...sanitized,
            provider: parseProviderId(obj.provider, 'gemini-free'),
          };
        }
      }
    }
  }

  // 2. Direct User BYO Gemini Free Key via Interactions API (without Worker URL)
  if (settings.geminiFreeApiKey) {
    const result = await requestGeminiInteractionsJson<Record<string, unknown>>({
      apiKey: settings.geminiFreeApiKey,
      prompt: buildConceptEnrichmentPrompt(
        cleanConcept,
        Boolean(options.includeEnglishVerse),
      ),
      schema: CONCEPT_ENRICHMENT_JSON_SCHEMA as unknown as Record<string, unknown>,
      fetcher,
      timeoutMs,
      signal: options.signal,
    });

    if (result.ok && result.data) {
      const sanitized = sanitizeConceptEnrichment(result.data);
      if (sanitized) {
        return {
          ...sanitized,
          provider: 'gemini-free',
        };
      }
    }
  }

  // 3. Same-origin Worker endpoint probe (automatic on Cloudflare Workers + Static Assets)
  if (!settings.backendWorkerUrl && canProbeSameOrigin()) {
    const payload = await fetchJsonWithTimeout(
      '/api/generate-concept',
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          conceptText: cleanConcept,
          formatId: options.formatId,
          includeEnglishVerse: Boolean(options.includeEnglishVerse),
        }),
      },
      timeoutMs,
      options.signal,
      fetcher,
    );

    if (payload && typeof payload === 'object') {
      const obj = payload as Record<string, unknown>;
      if (obj.ok === true) {
        const sanitized = sanitizeConceptEnrichment(obj);
        if (sanitized) {
          return {
            ...sanitized,
            provider: parseProviderId(obj.provider, 'cloudflare-workers-ai'),
          };
        }
      }
    }
  }

  return null;
}

function clonePosterConfig(config: PosterConfig): PosterConfig {
  return {
    ...config,
    ...(config.visualEffects
      ? { visualEffects: { ...config.visualEffects } }
      : {}),
    fields: {
      ...config.fields,
      verse: { ...config.fields.verse },
      sermonPoints: [...config.fields.sermonPoints] as [string, string, string],
    },
  };
}

/**
 * Loads a Daily Showcase preview card into Studio A/B variants, cleanly swapping fake sample
 * church details and portraits for the user's saved ChurchBrandProfile when `preserveBrand` is true.
 */
export function applyShowcaseCardToStudio(
  card: DailyShowcaseCard,
  brand: ChurchBrandProfile | null | undefined,
  options: ApplyShowcaseCardOptions = { preserveBrand: true },
): StudioABPair {
  let variantA = clonePosterConfig(card.config);
  const isCondolence = variantA.templateId === 'condolence-memorial';
  const isHonoreeTemplate =
    variantA.templateId === 'birthday-blessing' || isCondolence;

  if (options.preserveBrand && brand) {
    const hadSamplePortrait = isShowcaseSamplePortrait(
      variantA.fields.portraitDataUrl,
    );
    const preservedSeasonalDateTime =
      card.seasonId !== 'sunday-weekly' &&
      variantA.templateId === 'sunday-worship'
        ? variantA.fields.dateTimeLabel
        : null;

    variantA = applyBrandToPosterConfig(brand, variantA, {
      defaultVenueValues: SHOWCASE_SAMPLE_VENUES,
    });

    if (preservedSeasonalDateTime) {
      variantA.fields.dateTimeLabel = preservedSeasonalDateTime;
    }

    if (hadSamplePortrait && !isHonoreeTemplate && !brand.pastorPhotoDataUrl) {
      variantA.fields.portraitDataUrl = undefined;
      variantA.fields.showPortrait = false;
    }
  }

  if (isCondolence) {
    variantA.themeId = 'dignified-slate';
    variantA.showFooterCredit = false;
    variantA.footerCreditText = '';
  }

  const variantB = createOptimalABVariant(variantA, options.now);
  const styleA = variantA.visualEffects?.designStyleId;
  if (styleA && variantB.visualEffects) {
    variantB.visualEffects.designStyleId = isCondolence
      ? styleA === 'classic-sanctuary'
        ? 'editorial-glass'
        : 'classic-sanctuary'
      : DESIGN_STYLE_ALTERNATIVE[styleA] ?? styleA;
  }

  return { variantA, variantB };
}
