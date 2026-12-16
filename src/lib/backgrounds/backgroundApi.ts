import type { ExportFormatId, FreeBackgroundItem } from '../../types/poster';
import { getExportFormat } from '../poster/formats';
import {
  compressImageDataUrl,
  type CompressImageOptions,
} from '../storage/imageUtils';
import { OFFLINE_SCENIC_BACKDROPS } from './offlineBackdrops';

export interface FreeBgQueryPreset {
  id: string;
  query: string;
  labelEn: string;
  labelTe: string;
  category: FreeBackgroundItem['category'];
}

export interface WikimediaSearchOptions {
  limit?: number;
  signal?: AbortSignal;
}

export interface PicsumListOptions {
  page?: number;
  limit?: number;
  formatId?: ExportFormatId;
  signal?: AbortSignal;
}

export interface SearchFreeBackgroundsOptions {
  limit?: number;
  page?: number;
  signal?: AbortSignal;
  includeOfflineFallback?: boolean;
}

export interface FreeBackgroundSearchResult {
  items: FreeBackgroundItem[];
  degradedOffline: boolean;
  error?: string;
}

export interface ImportedBackgroundResult {
  dataUrl: string;
  attribution?: string;
}

export const FREE_BACKGROUND_COMPRESSION_OPTIONS: CompressImageOptions = {
  maxDimension: 1280,
  mimeType: 'image/jpeg',
  quality: 0.84,
};

export const FREE_BG_QUERY_PRESETS: FreeBgQueryPreset[] = [
  {
    id: 'sunrise-clouds',
    query: 'Sunrise Clouds',
    labelEn: 'Sunrise Clouds',
    labelTe: 'సూర్యోదయ మేఘాలు',
    category: 'sunrise',
  },
  {
    id: 'night-sky-stars',
    query: 'Night Sky Stars',
    labelEn: 'Night Sky Stars',
    labelTe: 'నక్షత్రాల రాత్రి ఆకాశం',
    category: 'night',
  },
  {
    id: 'candlelight',
    query: 'Candlelight',
    labelEn: 'Candlelight',
    labelTe: 'దీపపు వెలుగు',
    category: 'sanctuary',
  },
  {
    id: 'mountain-mist',
    query: 'Mountain Mist',
    labelEn: 'Mountain Mist',
    labelTe: 'మంచు కొండలు',
    category: 'nature',
  },
  {
    id: 'white-lilies',
    query: 'White Lilies',
    labelEn: 'White Lilies',
    labelTe: 'తెల్లని లిల్లీ పూలు',
    category: 'memorial',
  },
  {
    id: 'church-architecture',
    query: 'Church Architecture',
    labelEn: 'Church Architecture',
    labelTe: 'చర్చి నిర్మాణం',
    category: 'sanctuary',
  },
  {
    id: 'peaceful-sky',
    query: 'Peaceful Sky',
    labelEn: 'Peaceful Sky',
    labelTe: 'శాంత ఆకాశం',
    category: 'nature',
  },
];

const ALLOWED_WIKIMEDIA_MIMES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const MIN_WIKIMEDIA_WIDTH = 600;
const API_TIMEOUT_MS = 8500;
const IMAGE_FETCH_TIMEOUT_MS = 14000;
const MAX_CACHE_ENTRIES = 24;

const CATEGORY_LABEL_TE: Record<FreeBackgroundItem['category'], string> = {
  sunrise: 'సూర్యోదయ దృశ్యం',
  night: 'రాత్రి ఆకాశ దృశ్యం',
  sanctuary: 'ప్రార్థన మందిర దృశ్యం',
  nature: 'ప్రకృతి దృశ్యం',
  celebration: 'వేడుక అలంకరణ',
  memorial: 'శాంతియుత దృశ్యం',
};

const NAMED_ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  copy: '©',
  reg: '®',
  ndash: '–',
  mdash: '—',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
};

const importedBackgroundCache = new Map<string, string>();
const inFlightImports = new Map<string, Promise<string>>();

interface WikimediaExtMetadataField {
  value?: unknown;
}

interface WikimediaImageInfo {
  url?: string;
  thumburl?: string;
  mime?: string;
  width?: number | string;
  height?: number | string;
  extmetadata?: {
    Artist?: WikimediaExtMetadataField;
    LicenseShortName?: WikimediaExtMetadataField;
    ObjectName?: WikimediaExtMetadataField;
    ImageDescription?: WikimediaExtMetadataField;
  };
}

interface WikimediaPage {
  pageid?: number;
  title?: string;
  index?: number;
  imageinfo?: WikimediaImageInfo[];
}

interface WikimediaQueryResponse {
  query?: {
    pages?: Record<string, WikimediaPage> | WikimediaPage[];
  };
}

interface PicsumListEntry {
  id?: string | number;
  author?: string;
  width?: number;
  height?: number;
}

function decodeHtmlEntities(input: string): string {
  return input.replace(
    /&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,
    (match, entity: string) => {
      const lower = entity.toLowerCase();
      if (lower.startsWith('#x')) {
        const code = Number.parseInt(lower.slice(2), 16);
        return Number.isFinite(code) && code > 0 && code <= 0x10ffff
          ? String.fromCodePoint(code)
          : match;
      }
      if (lower.startsWith('#')) {
        const code = Number.parseInt(lower.slice(1), 10);
        return Number.isFinite(code) && code > 0 && code <= 0x10ffff
          ? String.fromCodePoint(code)
          : match;
      }
      return NAMED_ENTITIES[lower] ?? match;
    },
  );
}

function removeMarkupTags(input: string): string {
  let text = input.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');
  let previous = '';
  while (text !== previous) {
    previous = text;
    text = text.replace(/<[^>]*>/g, ' ');
  }
  return text.replace(/[<>]/g, ' ');
}

/**
 * Strips HTML markup and entity-encoded tags into safe, collapsed plain text.
 */
export function stripHtmlTags(raw: unknown): string {
  if (raw == null) return '';
  const initial = typeof raw === 'string' ? raw : String(raw);
  if (!initial) return '';

  const stripped = removeMarkupTags(initial);
  const decoded = decodeHtmlEntities(stripped);
  const strippedAgain = removeMarkupTags(decoded);

  return strippedAgain.replace(/\s+/g, ' ').trim();
}

/**
 * Infers a poster background category from search terms and image metadata text.
 */
export function inferBackgroundCategory(
  text: string,
): FreeBackgroundItem['category'] {
  const lower = text.toLowerCase();

  if (
    /\b(memorial|condolence|lilies|lily|white\s+rose|funeral|remembrance|sympathy|solemn)\b/.test(
      lower,
    )
  ) {
    return 'memorial';
  }
  if (
    /\b(petal|petals|floral|bouquet|wedding|birthday|festival|celebration|garland|confetti|blossom)\b/.test(
      lower,
    )
  ) {
    return 'celebration';
  }
  if (
    /\b(church|cathedral|chapel|stained\s*glass|candle|candlelight|altar|sanctuary|cross|bible|prayer)\b/.test(
      lower,
    )
  ) {
    return 'sanctuary';
  }
  if (
    /\b(night|star|stars|starry|milky\s*way|galaxy|moon|aurora|nocturne|constellation|vigil)\b/.test(
      lower,
    )
  ) {
    return 'night';
  }
  if (
    /\b(sunrise|dawn|sunset|golden\s*hour|sunbeam|sunlight|rays|horizon)\b/.test(
      lower,
    )
  ) {
    return 'sunrise';
  }
  return 'nature';
}

function sanitizeHttpUrl(url: unknown): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

function formatWikimediaTitle(
  pageTitle: string | undefined,
  objectName: unknown,
): string {
  const cleanObjectName = stripHtmlTags(objectName);
  if (cleanObjectName) {
    return cleanObjectName.slice(0, 72);
  }

  const raw = stripHtmlTags(pageTitle ?? '');
  const withoutPrefix = raw
    .replace(/^File:/i, '')
    .replace(/\.(jpe?g|png|webp|gif|tiff?|svg)$/i, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!withoutPrefix) return 'Scenic Photo';
  return withoutPrefix.slice(0, 72);
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit & { timeoutMs?: number } = {},
): Promise<Response> {
  if (typeof fetch !== 'function') {
    throw new Error('Fetch API is unavailable in this environment.');
  }

  const { timeoutMs = API_TIMEOUT_MS, signal: externalSignal, ...restInit } = init;

  if (externalSignal?.aborted) {
    throw new DOMException('The operation was aborted.', 'AbortError');
  }

  const controller =
    typeof AbortController !== 'undefined' ? new AbortController() : null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let onExternalAbort: (() => void) | undefined;

  if (controller) {
    if (externalSignal) {
      onExternalAbort = () => controller.abort();
      externalSignal.addEventListener('abort', onExternalAbort, { once: true });
    }
    if (timeoutMs > 0) {
      timer = setTimeout(() => controller.abort(), timeoutMs);
    }
  }

  try {
    const fetchInit: RequestInit = controller
      ? { ...restInit, signal: controller.signal }
      : restInit;
    return await fetch(url, fetchInit);
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
    if (externalSignal && onExternalAbort) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

function parseWikimediaResponse(
  payload: WikimediaQueryResponse,
  safeQuery: string,
): FreeBackgroundItem[] {
  const rawPages = payload?.query?.pages;
  if (!rawPages) return [];

  const pageList = Array.isArray(rawPages) ? rawPages : Object.values(rawPages);
  pageList.sort((a, b) => (a.index ?? 0) - (b.index ?? 0));

  const items: FreeBackgroundItem[] = [];

  for (let i = 0; i < pageList.length; i += 1) {
    const page = pageList[i];
    const info = page?.imageinfo?.[0];
    if (!info) continue;

    const mime = typeof info.mime === 'string' ? info.mime.toLowerCase().trim() : '';
    if (!ALLOWED_WIKIMEDIA_MIMES.has(mime)) continue;

    const width =
      typeof info.width === 'number' ? info.width : Number(info.width);
    if (!Number.isFinite(width) || width < MIN_WIKIMEDIA_WIDTH) continue;

    const resolvedUrl =
      sanitizeHttpUrl(info.thumburl) || sanitizeHttpUrl(info.url);
    if (!resolvedUrl) continue;

    const ext = info.extmetadata;
    const artist = stripHtmlTags(ext?.Artist?.value);
    const license = stripHtmlTags(ext?.LicenseShortName?.value);
    const attribution = artist
      ? license
        ? `${artist} (${license})`
        : artist
      : license
        ? `Wikimedia Commons (${license})`
        : 'Wikimedia Commons';

    const titleEn = formatWikimediaTitle(page.title, ext?.ObjectName?.value);
    const description = stripHtmlTags(ext?.ImageDescription?.value);
    const category = inferBackgroundCategory(
      `${safeQuery} ${titleEn} ${description}`,
    );

    items.push({
      id: `wikimedia-${page.pageid ?? i}`,
      provider: 'wikimedia',
      titleTe: CATEGORY_LABEL_TE[category],
      titleEn,
      category,
      previewUrl: resolvedUrl,
      fullUrl: resolvedUrl,
      attribution,
      license: license || 'Wikimedia Commons Free',
    });
  }

  return items;
}

async function fetchWikimediaRaw(
  query: string,
  options: WikimediaSearchOptions = {},
): Promise<FreeBackgroundItem[]> {
  const safeQuery = query.trim().replace(/\s+/g, ' ').slice(0, 120);
  if (!safeQuery) return [];

  const limit = Math.min(
    50,
    Math.max(1, Math.floor(options.limit ?? 12)),
  );

  const url =
    'https://commons.wikimedia.org/w/api.php' +
    '?action=query' +
    '&generator=search' +
    `&gsrsearch=filetype:bitmap+${encodeURIComponent(safeQuery)}` +
    '&gsrnamespace=6' +
    `&gsrlimit=${limit}` +
    '&prop=imageinfo' +
    '&iiprop=url|mime|size|extmetadata' +
    '&iiurlwidth=1280' +
    '&format=json' +
    '&origin=*';

  const response = await fetchWithTimeout(url, {
    signal: options.signal,
    timeoutMs: API_TIMEOUT_MS,
  });

  if (!response.ok) {
    throw new Error(`Wikimedia Commons returned HTTP ${response.status}`);
  }

  const data = (await response.json()) as WikimediaQueryResponse;
  return parseWikimediaResponse(data, safeQuery);
}

/**
 * Searches Wikimedia Commons for CORS-safe JPEG/PNG/WebP backgrounds >= 600px wide.
 * Returns an empty array gracefully on network failures or timeouts.
 */
export async function searchWikimediaBackgrounds(
  query: string,
  options: WikimediaSearchOptions = {},
): Promise<FreeBackgroundItem[]> {
  try {
    return await fetchWikimediaRaw(query, options);
  } catch {
    return [];
  }
}

function getPicsumFormatDimensions(formatId: ExportFormatId): {
  width: number;
  height: number;
} {
  const format = getExportFormat(formatId);
  return {
    width: format.width,
    height: format.height,
  };
}

async function fetchPicsumRaw(
  options: PicsumListOptions = {},
): Promise<FreeBackgroundItem[]> {
  const page = Math.max(1, Math.floor(options.page ?? 1));
  const limit = Math.min(30, Math.max(1, Math.floor(options.limit ?? 12)));
  const formatId: ExportFormatId = options.formatId ?? 'whatsapp-status';
  const { width, height } = getPicsumFormatDimensions(formatId);

  const url = `https://picsum.photos/v2/list?page=${page}&limit=${limit}`;
  const response = await fetchWithTimeout(url, {
    signal: options.signal,
    timeoutMs: API_TIMEOUT_MS,
  });

  if (!response.ok) {
    throw new Error(`Lorem Picsum returned HTTP ${response.status}`);
  }

  const rawList = (await response.json()) as unknown;
  if (!Array.isArray(rawList)) return [];

  const items: FreeBackgroundItem[] = [];

  for (const entry of rawList as PicsumListEntry[]) {
    if (!entry || (typeof entry.id !== 'string' && typeof entry.id !== 'number')) {
      continue;
    }
    const rawId = String(entry.id).trim();
    if (!rawId) continue;

    const encodedId = encodeURIComponent(rawId);
    const author = stripHtmlTags(entry.author) || 'Unknown Photographer';

    items.push({
      id: `picsum-${rawId}`,
      provider: 'picsum',
      titleTe: 'ప్రకృతి దృశ్య చిత్రం',
      titleEn: `Scenic Photo by ${author}`,
      category: 'nature',
      previewUrl: `https://picsum.photos/id/${encodedId}/360/480`,
      fullUrl: `https://picsum.photos/id/${encodedId}/${width}/${height}`,
      attribution: `Photo by ${author} (Lorem Picsum)`,
      license: 'Unsplash / Picsum Free',
    });
  }

  return items;
}

/**
 * Fetches curated scenic photos from Lorem Picsum sized to match the active poster format.
 * Returns an empty array gracefully on network failures or timeouts.
 */
export async function fetchPicsumScenicList(
  options: PicsumListOptions = {},
): Promise<FreeBackgroundItem[]> {
  try {
    return await fetchPicsumRaw(options);
  } catch {
    return [];
  }
}

function getOfflineFallbackForQuery(query: string): FreeBackgroundItem[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) {
    return [...OFFLINE_SCENIC_BACKDROPS];
  }

  const preferredCategory = inferBackgroundCategory(trimmed);
  return [...OFFLINE_SCENIC_BACKDROPS].sort((a, b) => {
    const scoreA =
      (a.category === preferredCategory ? 2 : 0) +
      (a.titleEn.toLowerCase().includes(trimmed) ? 3 : 0);
    const scoreB =
      (b.category === preferredCategory ? 2 : 0) +
      (b.titleEn.toLowerCase().includes(trimmed) ? 3 : 0);
    return scoreB - scoreA;
  });
}

function mergeProviderResults(
  wikimediaItems: FreeBackgroundItem[],
  picsumItems: FreeBackgroundItem[],
  limit: number,
): FreeBackgroundItem[] {
  const merged: FreeBackgroundItem[] = [];
  const seenUrls = new Set<string>();

  const pushUnique = (item: FreeBackgroundItem | undefined): boolean => {
    if (!item || seenUrls.has(item.fullUrl)) return false;
    seenUrls.add(item.fullUrl);
    merged.push(item);
    return true;
  };

  let wi = 0;
  let pi = 0;

  while (merged.length < limit && (wi < wikimediaItems.length || pi < picsumItems.length)) {
    for (let step = 0; step < 2 && wi < wikimediaItems.length && merged.length < limit; step += 1) {
      pushUnique(wikimediaItems[wi]);
      wi += 1;
    }
    if (pi < picsumItems.length && merged.length < limit) {
      pushUnique(picsumItems[pi]);
      pi += 1;
    }
  }

  return merged;
}

function formatErrorMessage(err: unknown): string {
  if (
    err instanceof Error ||
    (typeof err === 'object' &&
      err !== null &&
      'message' in err &&
      typeof (err as { message: unknown }).message === 'string')
  ) {
    const msg = (err as { message: string }).message;
    if (msg) return msg;
  }
  return 'Unable to reach online background providers.';
}

/**
 * Searches Wikimedia Commons and Lorem Picsum together with graceful offline fallback.
 */
export async function searchFreeBackgrounds(
  query: string,
  formatId: ExportFormatId = 'whatsapp-status',
  options: SearchFreeBackgroundsOptions = {},
): Promise<FreeBackgroundSearchResult> {
  const includeOfflineFallback = options.includeOfflineFallback ?? true;
  const fallbackItems = includeOfflineFallback
    ? getOfflineFallbackForQuery(query)
    : [];

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      items: fallbackItems,
      degradedOffline: true,
      error: 'Device is offline. Showing built-in scenic backdrops.',
    };
  }

  const limit = Math.min(30, Math.max(2, Math.floor(options.limit ?? 12)));
  const trimmedQuery = query.trim();
  const hasQuery = trimmedQuery.length > 0;

  const [wikimediaResult, picsumResult] = await Promise.allSettled([
    hasQuery
      ? fetchWikimediaRaw(trimmedQuery, {
          limit,
          signal: options.signal,
        })
      : Promise.resolve([] as FreeBackgroundItem[]),
    fetchPicsumRaw({
      page: options.page,
      limit: hasQuery ? Math.max(4, Math.ceil(limit / 2)) : limit,
      formatId,
      signal: options.signal,
    }),
  ]);

  const wikimediaItems =
    wikimediaResult.status === 'fulfilled' ? wikimediaResult.value : [];
  const picsumItems =
    picsumResult.status === 'fulfilled' ? picsumResult.value : [];

  const wikimediaFailed = hasQuery && wikimediaResult.status === 'rejected';
  const picsumFailed = picsumResult.status === 'rejected';

  const combined = mergeProviderResults(wikimediaItems, picsumItems, limit);

  if (combined.length > 0) {
    return {
      items: combined,
      degradedOffline: false,
    };
  }

  if ((wikimediaFailed && picsumFailed) || (!hasQuery && picsumFailed) || wikimediaFailed || picsumFailed) {
    const firstError =
      wikimediaResult.status === 'rejected'
        ? wikimediaResult.reason
        : picsumResult.status === 'rejected'
          ? picsumResult.reason
          : undefined;

    return {
      items: fallbackItems,
      degradedOffline: true,
      error: formatErrorMessage(firstError),
    };
  }

  return {
    items: [],
    degradedOffline: false,
  };
}

function blobToDataUrlViaFileReader(blob: Blob): Promise<string> {
  return new Promise<string>((resolve, reject) => {
    if (typeof FileReader === 'undefined') {
      reject(new Error('FileReader is unavailable to decode background image.'));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to read background image data URL.'));
      }
    };
    reader.onerror = () => {
      reject(new Error('Failed to read fetched background blob.'));
    };
    reader.readAsDataURL(blob);
  });
}

function isCanvasOrDecodeApiUnavailable(err: unknown): boolean {
  if (!(err instanceof Error)) return false;
  return /Canvas.*unavailable|Image decoding APIs are not available/i.test(
    err.message,
  );
}

async function convertBlobToSafeDataUrl(blob: Blob): Promise<string> {
  if (blob.type && !blob.type.toLowerCase().startsWith('image/')) {
    throw new Error(`Unsupported background MIME type "${blob.type}".`);
  }

  try {
    return await compressImageDataUrl(blob, FREE_BACKGROUND_COMPRESSION_OPTIONS);
  } catch (err) {
    if (isCanvasOrDecodeApiUnavailable(err)) {
      return await blobToDataUrlViaFileReader(blob);
    }
    throw err;
  }
}

function setCachedBackground(key: string, dataUrl: string): void {
  if (importedBackgroundCache.has(key)) {
    importedBackgroundCache.delete(key);
  } else if (importedBackgroundCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = importedBackgroundCache.keys().next().value;
    if (oldestKey !== undefined) {
      importedBackgroundCache.delete(oldestKey);
    }
  }
  importedBackgroundCache.set(key, dataUrl);
}

/**
 * Resolves a FreeBackgroundItem into an untainted Data URL (max 1280px JPEG 0.84 for remote images),
 * using an in-memory cache for instant re-selection and returning data: URLs immediately.
 */
export async function importFreeBackgroundAsDataUrl(
  item: FreeBackgroundItem,
  options: { signal?: AbortSignal } = {},
): Promise<ImportedBackgroundResult> {
  if (item.fullUrl.startsWith('data:')) {
    return {
      dataUrl: item.fullUrl,
      attribution: item.attribution,
    };
  }

  const cacheKey = item.fullUrl;
  const cached = importedBackgroundCache.get(cacheKey);
  if (cached) {
    return {
      dataUrl: cached,
      attribution: item.attribution,
    };
  }

  const existingInFlight = inFlightImports.get(cacheKey);
  if (existingInFlight) {
    const dataUrl = await existingInFlight;
    return {
      dataUrl,
      attribution: item.attribution,
    };
  }

  const importPromise = (async (): Promise<string> => {
    const response = await fetchWithTimeout(item.fullUrl, {
      mode: 'cors',
      signal: options.signal,
      timeoutMs: IMAGE_FETCH_TIMEOUT_MS,
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch background image (${response.status}).`);
    }

    const headerType = response.headers?.get?.('content-type') ?? '';
    if (
      headerType &&
      !headerType.toLowerCase().startsWith('image/') &&
      !headerType.toLowerCase().startsWith('application/octet-stream')
    ) {
      throw new Error(`Unexpected background content-type "${headerType}".`);
    }

    const blob = await response.blob();
    if (!blob || blob.size <= 0) {
      throw new Error('Fetched background image is empty.');
    }

    const dataUrl = await convertBlobToSafeDataUrl(blob);
    setCachedBackground(cacheKey, dataUrl);
    return dataUrl;
  })();

  inFlightImports.set(cacheKey, importPromise);
  try {
    const dataUrl = await importPromise;
    return {
      dataUrl,
      attribution: item.attribution,
    };
  } finally {
    inFlightImports.delete(cacheKey);
  }
}

/**
 * Clears the in-memory imported background Data URL cache.
 */
export function clearFreeBackgroundCache(): void {
  importedBackgroundCache.clear();
  inFlightImports.clear();
}

/**
 * Returns the number of remote backgrounds currently cached in memory.
 */
export function getFreeBackgroundCacheSize(): number {
  return importedBackgroundCache.size;
}
