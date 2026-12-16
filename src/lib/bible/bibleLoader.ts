import type {
  BibleBookData,
  BibleVerseSelection,
  TemplateId,
} from '../../types/poster';
import {
  findBookByCode,
  formatReferenceEn,
  formatReferenceTe,
  parseVerseReference,
  type ParsedVerseReference,
} from './booksMeta';

export type BibleTranslationKey = 'irv-te' | 'en-kjv';

export interface ChapterVerseEntry {
  bookCode: string;
  chapter: number;
  verse: number;
  textTe: string;
  textEn: string;
  referenceTe: string;
  referenceEn: string;
}

export interface CuratedVersePreset {
  id: string;
  templateId: TemplateId;
  labelTe: string;
  labelEn: string;
  selection: BibleVerseSelection;
}

const MAX_CACHED_BOOKS = 16;
const bookCache = new Map<string, BibleBookData>();
const inflightRequests = new Map<string, Promise<BibleBookData>>();
let curatedCache: CuratedVersePreset[] | null = null;
let curatedInflight: Promise<CuratedVersePreset[]> | null = null;

function setLruCache(key: string, data: BibleBookData): void {
  if (bookCache.has(key)) {
    bookCache.delete(key);
  }
  bookCache.set(key, data);
  while (bookCache.size > MAX_CACHED_BOOKS) {
    const oldestKey = bookCache.keys().next().value;
    if (oldestKey === undefined) break;
    bookCache.delete(oldestKey);
  }
}

export function clearBibleCache(): void {
  bookCache.clear();
  inflightRequests.clear();
  curatedCache = null;
  curatedInflight = null;
}

export function getBibleCacheSize(): number {
  return bookCache.size;
}

export async function loadBookData(
  bookCode: string,
  translation: BibleTranslationKey = 'irv-te'
): Promise<BibleBookData> {
  const meta = findBookByCode(bookCode);
  if (!meta) {
    throw new Error(`Unknown Bible book code: ${bookCode}`);
  }

  const cacheKey = `${translation}:${meta.code}`;
  const cached = bookCache.get(cacheKey);
  if (cached) {
    // Refresh LRU order
    setLruCache(cacheKey, cached);
    return cached;
  }

  const inflight = inflightRequests.get(cacheKey);
  if (inflight) {
    return inflight;
  }

  const url = `/bible/${translation}/${meta.code}.json`;
  const promise = (async (): Promise<BibleBookData> => {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch ${url} (${response.status})`);
    }
    const parsed = (await response.json()) as BibleBookData;
    setLruCache(cacheKey, parsed);
    return parsed;
  })();

  inflightRequests.set(cacheKey, promise);
  try {
    return await promise;
  } finally {
    inflightRequests.delete(cacheKey);
  }
}

export async function loadBookChapterVerses(
  bookCode: string,
  chapter: number,
  includeEnglish = true
): Promise<ChapterVerseEntry[]> {
  const meta = findBookByCode(bookCode);
  if (!meta) {
    throw new Error(`Unknown Bible book code: ${bookCode}`);
  }
  if (!Number.isInteger(chapter) || chapter < 1 || chapter > meta.chapters) {
    throw new Error(`Invalid chapter ${chapter} for ${meta.nameEn} (1-${meta.chapters})`);
  }

  const tePromise = loadBookData(meta.code, 'irv-te');
  const enPromise = includeEnglish
    ? loadBookData(meta.code, 'en-kjv').catch(() => null)
    : Promise.resolve(null);

  const [teData, enData] = await Promise.all([tePromise, enPromise]);
  const chapterKey = String(chapter);
  const teChapter = teData.chapters[chapterKey] ?? {};
  const enChapter = enData?.chapters[chapterKey] ?? {};

  const verseNums = Object.keys(teChapter)
    .map((v) => Number.parseInt(v, 10))
    .filter((v) => Number.isFinite(v))
    .sort((a, b) => a - b);

  return verseNums.map((verseNum) => {
    const vKey = String(verseNum);
    const textTe = (teChapter[vKey] ?? '').normalize('NFC');
    const textEn = (enChapter[vKey] ?? '').normalize('NFC');
    return {
      bookCode: meta.code,
      chapter,
      verse: verseNum,
      textTe,
      textEn,
      referenceTe: formatReferenceTe(meta, chapter, vKey),
      referenceEn: formatReferenceEn(meta, chapter, vKey),
    };
  });
}

export async function loadVerseSelection(
  bookCode: string,
  chapter: number,
  verseStart: number,
  verseEnd?: number,
  includeEnglish = true
): Promise<BibleVerseSelection | null> {
  const meta = findBookByCode(bookCode);
  if (!meta) return null;

  const verses = await loadBookChapterVerses(meta.code, chapter, includeEnglish);
  const end = verseEnd && verseEnd >= verseStart ? verseEnd : verseStart;
  const selected = verses.filter((v) => v.verse >= verseStart && v.verse <= end);
  if (selected.length === 0) return null;

  const actualStart = selected[0].verse;
  const actualEnd = selected[selected.length - 1].verse;
  const verseRange = actualEnd > actualStart ? `${actualStart}-${actualEnd}` : `${actualStart}`;

  return {
    referenceTe: formatReferenceTe(meta, chapter, verseRange),
    referenceEn: formatReferenceEn(meta, chapter, verseRange),
    textTe: selected
      .map((v) => v.textTe)
      .filter(Boolean)
      .join(' ')
      .normalize('NFC'),
    textEn: selected
      .map((v) => v.textEn)
      .filter(Boolean)
      .join(' ')
      .normalize('NFC'),
    source: 'irv-te',
    bookCode: meta.code,
    chapter,
    verseRange,
  };
}

export async function resolveVerseReference(
  input: string | ParsedVerseReference,
  includeEnglish = true
): Promise<BibleVerseSelection | null> {
  const parsed = typeof input === 'string' ? parseVerseReference(input) : input;
  if (!parsed) return null;

  const verseStart = parsed.verseStart ?? 1;
  const verseEnd = parsed.verseEnd ?? verseStart;
  return loadVerseSelection(parsed.book.code, parsed.chapter, verseStart, verseEnd, includeEnglish);
}

export async function loadCuratedVerses(): Promise<CuratedVersePreset[]> {
  if (curatedCache) return curatedCache;
  if (curatedInflight) return curatedInflight;

  curatedInflight = (async (): Promise<CuratedVersePreset[]> => {
    const response = await fetch('/bible/curated-verses.json');
    if (!response.ok) {
      throw new Error(`Failed to fetch /bible/curated-verses.json (${response.status})`);
    }
    const items = (await response.json()) as CuratedVersePreset[];
    curatedCache = items.map((item) => ({
      ...item,
      labelTe: item.labelTe.normalize('NFC'),
      selection: {
        ...item.selection,
        referenceTe: item.selection.referenceTe.normalize('NFC'),
        textTe: item.selection.textTe.normalize('NFC'),
      },
    }));
    return curatedCache;
  })();

  try {
    return await curatedInflight;
  } finally {
    curatedInflight = null;
  }
}

export async function getCuratedVersesForTemplate(
  templateId: TemplateId
): Promise<CuratedVersePreset[]> {
  const all = await loadCuratedVerses();
  return all.filter((item) => item.templateId === templateId);
}
