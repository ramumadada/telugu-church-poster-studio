import {
  getRecommendedBackdropsForTemplate,
  importFreeBackgroundAsDataUrl,
  searchFreeBackgrounds,
  stripHtmlTags,
} from '../backgrounds';
import {
  findBookByCode,
  normalizeBookSearchInput,
  parseVerseReference,
  resolveVerseReference,
  type ParsedVerseReference,
} from '../bible';
import {
  createDefaultPosterConfig,
  createOptimalABVariant,
  getOptimalEffectsForTemplate,
  getPosterTemplate,
} from '../poster';
import * as dailyShowcaseClient from '../showcase/dailyShowcaseClient';
import type { GenAiConceptEnrichment } from '../showcase/dailyShowcaseClient';
import {
  CURATED_CHURCH_DICTIONARY,
  containsTelugu,
  countGraphemes,
  normalizeTeluguNFC,
  transliteratePhraseOffline,
} from '../telugu';
import type {
  BibleBookMeta,
  BibleVerseSelection,
  ChurchBrandProfile,
  ExportFormatId,
  GenAiProviderId,
  PosterConfig,
  PosterDesignStyleId,
  PosterVisualEffects,
  TemplateId,
  ThemeId,
} from '../../types/poster';
import {
  CONCEPT_INTENT_RULES,
  TENGLISH_CONCEPT_HINTS,
  getConceptRuleForTemplate,
  type ConceptIntentRule,
} from './conceptCatalog';

export type ConceptApiSource =
  | GenAiProviderId
  | 'mymemory'
  | 'datamuse'
  | 'wikimedia'
  | 'picsum'
  | 'irv-bible'
  | 'offline-scenic';

export interface FreeConceptApiOptions {
  timeoutMs?: number;
  signal?: AbortSignal;
}

export interface ConceptGenerationRequest {
  conceptText: string;
  formatId: ExportFormatId;
  includeEnglishVerse: boolean;
  fetchOnlineBackdrop: boolean;
  brand?: ChurchBrandProfile | null;
}

export interface ConceptGenerationOptions {
  now?: Date;
  signal?: AbortSignal;
}

export interface ConceptGenerationResult {
  variantA: PosterConfig;
  variantB: PosterConfig;
  summaryTe: string;
  summaryEn: string;
  usedApis: ConceptApiSource[];
  visualQuery: string;
  matchedRuleId: string;
}

export interface ExtractedVerseReference {
  parsed: ParsedVerseReference;
  matchedText: string;
  remainderText: string;
}

interface MyMemoryApiResponse {
  responseData?: {
    translatedText?: unknown;
  };
  quotaFinished?: unknown;
  responseStatus?: unknown;
}

interface DatamuseWordEntry {
  word?: unknown;
  score?: unknown;
}

interface AnalyzedConceptInput {
  cleanInput: string;
  cleanTopic: string;
  hasTelugu: boolean;
  hasEnglish: boolean;
  hasTenglish: boolean;
  tenglishTeluguText: string;
  tenglishEnglishText: string;
  extractedVerse: ExtractedVerseReference | null;
}

const MYMEMORY_API_URL = 'https://api.mymemory.translated.net/get';
const DATAMUSE_API_URL = 'https://api.datamuse.com/words';
const DEFAULT_MYMEMORY_TIMEOUT_MS = 2500;
const DEFAULT_DATAMUSE_TIMEOUT_MS = 2000;
const MAX_TRANSLATION_QUERY_CHARS = 300;
const MAX_DATAMUSE_WORDS = 6;
const MAX_HEADLINE_GRAPHEMES = 46;

const MYMEMORY_ERROR_PATTERN =
  /MYMEMORY WARNING|QUERY LENGTH LIMIT|INVALID LANGUAGE|PLEASE SELECT TWO DISTINCT|NO QUERY SPECIFIED|YOU USED ALL AVAILABLE FREE TRANSLATIONS|TOO MANY REQUESTS/i;

const STANDARD_ENGLISH_WORDS_IN_CHURCH_DICT = new Set([
  'pastor',
  'church',
  'bible',
  'brother',
  'sister',
  'bishop',
  'reverend',
  'hallelujah',
  'amen',
  'christmas',
  'easter',
  'baptist',
  'lutheran',
  'pentecost',
  'methodist',
  'catholic',
  'zion',
  'gospel',
  'grace',
  'revival',
  'fellowship',
  'ministries',
]);

const VERSE_TIME_SUFFIX_RE = /^\s*(?:a\.?\s*m\.?|p\.?\s*m\.?|hrs?\b|hours?\b|గం)/i;
const VERSE_PREPOSITION_LEAD_RE =
  /\b(?:from|on|in|at|of|about|verse|scripture|reading|text)\s*$/i;
const TELUGU_VERSE_POSTPOSITION_RE = /^(?:నుండి|లో|పై|ఆధారంగా)\b/;

const SPECIFICITY_TIER_BOOST: Record<string, number> = {
  'memorial-comfort': 12,
  'good-friday-cross': 6,
  'easter-resurrection': 6,
  'christmas-nativity': 6,
  'watchnight-newyear': 6,
  'all-night-vigil': 6,
  'fasting-prayer': 6,
  'house-dedication': 6,
  'kids-vbs': 6,
  'birthday-blessing': 6,
  'wedding-anniversary': 6,
  'youth-revival': 6,
  'healing-deliverance': 6,
  'harvest-thanksgiving': 6,
  'baptism-discipleship': 6,
  'communion-remembrance': 6,
  'faith-sermon': 2,
  'peace-rest': 2,
  'hope-encouragement': 2,
  'love-compassion': 2,
  'grace-mercy': 2,
  'wisdom-guidance': 2,
  'protection-refuge': 2,
  'shepherd-provision': 2,
  'missions-gospel': 2,
  'holy-spirit-pentecost': 2,
  'womens-fellowship': 2,
  'humility-repentance': 2,
  'joy-praise': 2,
  'family-blessing': 2,
  'prayer-intercession': 2,
  'sunday-worship-general': 0,
};

function isDeviceOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

async function fetchWithTimeout(
  url: string,
  timeoutMs: number,
  externalSignal?: AbortSignal,
): Promise<Response> {
  if (typeof fetch !== 'function') {
    throw new Error('Fetch API is unavailable in this environment.');
  }

  if (externalSignal?.aborted) {
    throw new DOMException('The operation was aborted.', 'AbortError');
  }

  const controller =
    typeof AbortController !== 'undefined' ? new AbortController() : null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let onExternalAbort: (() => void) | undefined;
  let onControllerAbort: (() => void) | undefined;

  try {
    return await new Promise<Response>((resolve, reject) => {
      if (controller) {
        onControllerAbort = () => {
          reject(new DOMException('The operation was aborted.', 'AbortError'));
        };
        controller.signal.addEventListener('abort', onControllerAbort, {
          once: true,
        });

        if (externalSignal) {
          onExternalAbort = () => controller.abort();
          externalSignal.addEventListener('abort', onExternalAbort, {
            once: true,
          });
        }
        if (timeoutMs > 0) {
          timer = setTimeout(() => controller.abort(), timeoutMs);
        }
      }

      fetch(url, {
        method: 'GET',
        ...(controller ? { signal: controller.signal } : {}),
      }).then(resolve, reject);
    });
  } finally {
    if (timer !== undefined) {
      clearTimeout(timer);
    }
    if (externalSignal && onExternalAbort) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
    if (controller && onControllerAbort) {
      controller.signal.removeEventListener('abort', onControllerAbort);
    }
  }
}

/**
 * Translates concept text between English and Telugu via MyMemory Free API (no API key).
 * Enforces a strict default 2500ms timeout and degrades silently to `null` offline or on errors.
 */
export async function translateConceptFreeApi(
  text: string,
  direction: 'en|te' | 'te|en',
  options?: FreeConceptApiOptions,
): Promise<string | null> {
  const cleanText = normalizeTeluguNFC(text).replace(/\s+/g, ' ').trim();
  if (!cleanText) return null;
  if (isDeviceOffline()) return null;
  if (typeof fetch !== 'function' || options?.signal?.aborted) return null;

  const queryText = cleanText.slice(0, MAX_TRANSLATION_QUERY_CHARS);
  const timeoutMs =
    typeof options?.timeoutMs === 'number' && options.timeoutMs > 0
      ? options.timeoutMs
      : DEFAULT_MYMEMORY_TIMEOUT_MS;

  try {
    const url = `${MYMEMORY_API_URL}?q=${encodeURIComponent(queryText)}&langpair=${direction}`;
    const response = await fetchWithTimeout(url, timeoutMs, options?.signal);
    if (!response || !response.ok) {
      return null;
    }

    const payload = (await response.json()) as MyMemoryApiResponse;
    if (!payload || payload.quotaFinished === true) {
      return null;
    }

    if (
      payload.responseStatus !== undefined &&
      payload.responseStatus !== null &&
      Number(payload.responseStatus) !== 200
    ) {
      return null;
    }

    const rawTranslated = payload.responseData?.translatedText;
    if (typeof rawTranslated !== 'string') {
      return null;
    }

    const cleaned = normalizeTeluguNFC(stripHtmlTags(rawTranslated)).trim();
    if (!cleaned || MYMEMORY_ERROR_PATTERN.test(cleaned)) {
      return null;
    }

    if (cleaned.toLowerCase() === queryText.toLowerCase()) {
      return null;
    }

    if (direction === 'en|te' && !containsTelugu(cleaned)) {
      return null;
    }
    if (direction === 'te|en' && !/[A-Za-z]/.test(cleaned)) {
      return null;
    }

    return cleaned;
  } catch {
    return null;
  }
}

/**
 * Expands an English concept topic into related lowercase semantic words via Datamuse Free API.
 * Enforces a strict default 2000ms timeout and returns `[]` cleanly when offline or on errors.
 */
export async function expandConceptKeywordsFreeApi(
  englishTopic: string,
  options?: FreeConceptApiOptions,
): Promise<string[]> {
  const cleanTopic = englishTopic.replace(/\s+/g, ' ').trim();
  if (!cleanTopic) return [];
  if (isDeviceOffline()) return [];
  if (typeof fetch !== 'function' || options?.signal?.aborted) return [];

  const timeoutMs =
    typeof options?.timeoutMs === 'number' && options.timeoutMs > 0
      ? options.timeoutMs
      : DEFAULT_DATAMUSE_TIMEOUT_MS;

  try {
    const url = `${DATAMUSE_API_URL}?ml=${encodeURIComponent(cleanTopic.slice(0, 120))}&max=${MAX_DATAMUSE_WORDS}`;
    const response = await fetchWithTimeout(url, timeoutMs, options?.signal);
    if (!response || !response.ok) {
      return [];
    }

    const payload: unknown = await response.json();
    if (!Array.isArray(payload)) {
      return [];
    }

    const seen = new Set<string>();
    const results: string[] = [];

    for (const entry of payload as DatamuseWordEntry[]) {
      if (typeof entry?.word !== 'string') continue;
      const word = entry.word.toLowerCase().trim();
      if (!word || !/^[a-z][a-z\s-]{1,30}$/.test(word)) continue;
      if (seen.has(word)) continue;
      seen.add(word);
      results.push(word);
      if (results.length >= MAX_DATAMUSE_WORDS) break;
    }

    return results;
  } catch {
    return [];
  }
}

function isStrongBookPrefixMatch(bookQuery: string, book: BibleBookMeta): boolean {
  const needle = normalizeBookSearchInput(bookQuery);
  if (!needle) return false;
  const compactNeedle = needle.replace(/\s+/g, '');
  const shortCode = book.code.replace(/^\d{2}-/, '').toLowerCase();

  const targets = [
    book.nameTe.normalize('NFC').toLowerCase(),
    book.nameEn.toLowerCase(),
    shortCode,
    ...book.phoneticAliases.map((alias) => alias.normalize('NFC').toLowerCase()),
  ];

  for (const target of targets) {
    const compactTarget = target.replace(/\s+/g, '');
    if (target === needle || compactTarget === compactNeedle) {
      return true;
    }
    if (
      compactNeedle.length >= 3 &&
      (target.startsWith(needle) || compactTarget.startsWith(compactNeedle))
    ) {
      return true;
    }
  }
  return false;
}

function cleanRemainderAfterReference(beforeRaw: string, afterRaw: string): string {
  const beforeClean = beforeRaw
    .replace(VERSE_PREPOSITION_LEAD_RE, '')
    .replace(/[,:\-–—]+$/g, '')
    .trim();
  const afterClean = afterRaw
    .replace(/^[,:\-–—]+/g, '')
    .trim()
    .replace(TELUGU_VERSE_POSTPOSITION_RE, '')
    .trim();

  return [beforeClean, afterClean].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
}

/**
 * Extracts an explicit Bible verse reference whether it is the entire prompt
 * (`"యోహాను 3:16"`, `"కీర్తనలు 23:1"`) or embedded inside a concept phrase
 * (`"Peace from John 14:27"`, `"Faith from Romans 10:17"`).
 */
export function extractExplicitVerseReference(
  conceptText: string,
): ExtractedVerseReference | null {
  const normalized = normalizeTeluguNFC(conceptText).replace(/\s+/g, ' ').trim();
  if (!normalized) return null;

  const directParsed = parseVerseReference(normalized);
  if (directParsed && directParsed.verseStart !== undefined) {
    const bookPart = normalized.replace(/\s+\d+(?:\s*[:.\s]\s*\d+(?:\s*-\s*\d+)?)?$/, '');
    if (isStrongBookPrefixMatch(bookPart, directParsed.book)) {
      return {
        parsed: directParsed,
        matchedText: normalized,
        remainderText: '',
      };
    }
  }

  const chapterVerseRe = /(\d{1,3})\s*[:.]\s*(\d{1,3})(?:\s*-\s*(\d{1,3}))?/g;
  let match: RegExpExecArray | null;

  while ((match = chapterVerseRe.exec(normalized)) !== null) {
    const matchIndex = match.index;
    const matchEnd = matchIndex + match[0].length;
    const trailing = normalized.slice(matchEnd);
    if (VERSE_TIME_SUFFIX_RE.test(trailing)) {
      continue;
    }

    const prefix = normalized.slice(0, matchIndex);
    const tokenMatches = Array.from(prefix.matchAll(/\S+/g));
    if (tokenMatches.length === 0) continue;

    const maxTokens = Math.min(4, tokenMatches.length);
    for (let count = maxTokens; count >= 1; count -= 1) {
      const startToken = tokenMatches[tokenMatches.length - count];
      if (!startToken || startToken.index === undefined) continue;

      const rawBookSlice = normalized
        .slice(startToken.index, matchIndex)
        .replace(/^[,(\["']+/, '')
        .trim();
      if (!rawBookSlice) continue;

      const candidateString = `${rawBookSlice} ${match[0]}`;
      const parsed = parseVerseReference(candidateString);
      if (!parsed || parsed.verseStart === undefined) continue;

      if (!isStrongBookPrefixMatch(rawBookSlice, parsed.book)) {
        continue;
      }

      const matchedStart = startToken.index;
      const matchedText = normalized.slice(matchedStart, matchEnd).trim();
      const before = normalized.slice(0, matchedStart);
      const after = normalized.slice(matchEnd);

      return {
        parsed,
        matchedText,
        remainderText: cleanRemainderAfterReference(before, after),
      };
    }
  }

  return null;
}

function analyzeConceptInput(conceptText: string): AnalyzedConceptInput {
  const cleanInput = normalizeTeluguNFC(conceptText).replace(/\s+/g, ' ').trim();
  const extractedVerse = extractExplicitVerseReference(cleanInput);
  const cleanTopic = extractedVerse ? extractedVerse.remainderText : cleanInput;

  const hasTelugu = containsTelugu(cleanTopic || cleanInput);
  const latinTokens = (cleanTopic || cleanInput).match(/[A-Za-z]+/g) ?? [];

  let tenglishTokenCount = 0;
  const tenglishEnglishParts: string[] = [];
  const tenglishTeluguParts: string[] = [];

  for (const rawToken of latinTokens) {
    const lower = rawToken.toLowerCase();
    const hint = TENGLISH_CONCEPT_HINTS[lower];
    if (hint) {
      tenglishTokenCount += 1;
      tenglishEnglishParts.push(hint.en);
      tenglishTeluguParts.push(hint.te);
      continue;
    }
    if (
      !STANDARD_ENGLISH_WORDS_IN_CHURCH_DICT.has(lower) &&
      CURATED_CHURCH_DICTIONARY[lower]
    ) {
      tenglishTokenCount += 1;
      tenglishTeluguParts.push(CURATED_CHURCH_DICTIONARY[lower][0]);
    }
  }

  const hasTenglish = tenglishTokenCount > 0;
  const nonTenglishEnglishTokens = latinTokens.filter((token) => {
    const lower = token.toLowerCase();
    if (TENGLISH_CONCEPT_HINTS[lower]) return false;
    if (
      !STANDARD_ENGLISH_WORDS_IN_CHURCH_DICT.has(lower) &&
      CURATED_CHURCH_DICTIONARY[lower]
    ) {
      return false;
    }
    return true;
  });

  const hasEnglish = nonTenglishEnglishTokens.length > 0;
  const tenglishTeluguText = hasTenglish
    ? normalizeTeluguNFC(
        (cleanTopic || cleanInput).replace(/[A-Za-z]+/g, (token) => {
          const lower = token.toLowerCase();
          const hint = TENGLISH_CONCEPT_HINTS[lower];
          if (hint) return hint.te;
          return transliteratePhraseOffline(token);
        }),
      )
    : '';

  return {
    cleanInput,
    cleanTopic,
    hasTelugu,
    hasEnglish,
    hasTenglish,
    tenglishTeluguText,
    tenglishEnglishText: tenglishEnglishParts.join(' ').trim(),
    extractedVerse,
  };
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesKeyword(haystackLower: string, keyword: string): boolean {
  const normalizedKw = normalizeTeluguNFC(keyword).trim().toLowerCase();
  if (!normalizedKw) return false;

  if (containsTelugu(normalizedKw)) {
    return haystackLower.includes(normalizedKw);
  }

  const pattern = new RegExp(`(^|[^a-z0-9])${escapeRegExp(normalizedKw)}(?=$|[^a-z0-9])`, 'i');
  return pattern.test(haystackLower);
}

function countRuleMatches(
  haystackLower: string,
  keywords: readonly string[],
  alreadyMatched: readonly string[] = [],
): { singleHits: number; phraseHits: number; matched: string[] } {
  const matchedKeywords: string[] = [];

  // Longest-first avoids double-counting a shorter keyword inside an already matched phrase.
  const sorted = [...keywords].sort((a, b) => b.length - a.length);
  for (const kw of sorted) {
    const normKw = normalizeTeluguNFC(kw).trim().toLowerCase();
    if (!normKw) continue;
    if (
      matchedKeywords.some((existing) => existing.includes(normKw)) ||
      alreadyMatched.some((existing) => existing.includes(normKw))
    ) {
      continue;
    }
    if (matchesKeyword(haystackLower, normKw)) {
      matchedKeywords.push(normKw);
    }
  }

  let singleHits = 0;
  let phraseHits = 0;
  for (const kw of matchedKeywords) {
    if (/\s/.test(kw)) {
      phraseHits += 1;
    } else {
      singleHits += 1;
    }
  }
  return { singleHits, phraseHits, matched: matchedKeywords };
}

function scoreRuleAgainstHaystack(
  rule: ConceptIntentRule,
  haystackLower: string,
): number {
  if (!haystackLower) return 0;

  const primary = countRuleMatches(haystackLower, rule.keywords.primary);
  const secondary = countRuleMatches(
    haystackLower,
    rule.keywords.secondary,
    primary.matched,
  );

  let score = primary.phraseHits * 18 + primary.singleHits * 10;
  score += secondary.phraseHits * 7 + secondary.singleHits * 4;

  if (primary.phraseHits + primary.singleHits > 0) {
    score += SPECIFICITY_TIER_BOOST[rule.id] ?? 0;
  }
  return score;
}

/**
 * Scores and selects the strongest matching Christian concept rule across direct
 * Telugu/English/Tenglish text, expanded Datamuse terms, and optional Bible verse affinity.
 */
export function matchConceptRule(options: {
  directTexts: readonly string[];
  expandedKeywords?: readonly string[];
  explicitVerse?: ParsedVerseReference | null;
}): ConceptIntentRule {
  const rawInputHaystack = normalizeTeluguNFC(options.directTexts[0] ?? '')
    .toLowerCase()
    .trim();
  const derivedHaystack = normalizeTeluguNFC(
    options.directTexts.slice(1).filter(Boolean).join(' '),
  )
    .toLowerCase()
    .trim();
  const expandedHaystack = (options.expandedKeywords ?? [])
    .join(' ')
    .toLowerCase()
    .trim();

  let bestRule: ConceptIntentRule = getConceptRuleForTemplate('sunday-worship');
  let bestScore = -1;

  for (const rule of CONCEPT_INTENT_RULES) {
    const rawScore = scoreRuleAgainstHaystack(rule, rawInputHaystack);
    const derivedScore = scoreRuleAgainstHaystack(rule, derivedHaystack);
    let score = Math.max(rawScore, derivedScore * 0.9);

    if (expandedHaystack) {
      const primaryExpanded = countRuleMatches(
        expandedHaystack,
        rule.keywords.primary,
      );
      const secondaryExpanded = countRuleMatches(
        expandedHaystack,
        rule.keywords.secondary,
        primaryExpanded.matched,
      );

      score += (primaryExpanded.phraseHits * 14 + primaryExpanded.singleHits * 6) * 0.5;
      score += (secondaryExpanded.phraseHits * 5 + secondaryExpanded.singleHits * 3) * 0.5;
    }

    if (options.explicitVerse) {
      const verseMatch = rule.candidateVerses.find(
        (candidate) =>
          candidate.bookCode === options.explicitVerse?.book.code &&
          candidate.chapter === options.explicitVerse?.chapter,
      );
      if (verseMatch) {
        const exactVerseMatch =
          verseMatch.verseStart === options.explicitVerse.verseStart;
        score += exactVerseMatch ? 12 : 8;
      }
    }

    if (score > bestScore) {
      bestScore = score;
      bestRule = rule;
    }
  }

  return bestRule;
}

async function resolveBestVerse(
  rule: ConceptIntentRule,
  explicitVerse: ExtractedVerseReference | null,
  aiVerseRef: ParsedVerseReference | null,
  includeEnglishVerse: boolean,
  templateFallbackVerse: BibleVerseSelection,
): Promise<{ verse: BibleVerseSelection; fromIrvBible: boolean }> {
  const priorityParsed = explicitVerse?.parsed ?? aiVerseRef;
  if (priorityParsed) {
    try {
      const resolved = await resolveVerseReference(
        priorityParsed,
        includeEnglishVerse,
      );
      if (resolved) {
        return { verse: resolved, fromIrvBible: true };
      }
    } catch {
      // Fall through to candidate / built-in fallback cleanly when local JSON is unreachable.
    }
  }

  for (const candidate of rule.candidateVerses) {
    const book = findBookByCode(candidate.bookCode);
    if (!book) continue;
    try {
      const resolved = await resolveVerseReference(
        {
          book,
          chapter: candidate.chapter,
          verseStart: candidate.verseStart,
          verseEnd: candidate.verseEnd,
        },
        includeEnglishVerse,
      );
      if (resolved) {
        return { verse: resolved, fromIrvBible: true };
      }
    } catch {
      // Try next candidate or fall back cleanly without throwing.
      continue;
    }
  }

  const fallback = rule.fallbackVerse || templateFallbackVerse;
  return {
    verse: {
      ...fallback,
      referenceTe: normalizeTeluguNFC(fallback.referenceTe),
      referenceEn: normalizeTeluguNFC(fallback.referenceEn),
      textTe: normalizeTeluguNFC(fallback.textTe),
      textEn: normalizeTeluguNFC(fallback.textEn),
    },
    fromIrvBible: false,
  };
}

function isConciseText(text: string, maxGraphemes = MAX_HEADLINE_GRAPHEMES): boolean {
  const trimmed = normalizeTeluguNFC(text).trim();
  return trimmed.length > 0 && countGraphemes(trimmed) <= maxGraphemes;
}

function stripSermonPrefix(text: string): string {
  return text
    .replace(/^(?:ఆదివారం\s*(?:ప్రసంగం|వాక్య\s*సారాంశం|వాక్యం)|sunday\s*sermon|sermon)\s*[:\-–—]\s*/i, '')
    .trim();
}

function buildPosterCopy(options: {
  rule: ConceptIntentRule;
  analyzed: AnalyzedConceptInput;
  translatedTe: string | null;
  translatedEn: string | null;
  genAi: GenAiConceptEnrichment | null;
}): {
  eventTitleTe: string;
  eventTitleEn: string;
  subtitleTe: string;
} {
  const { rule, analyzed, translatedTe, translatedEn, genAi } = options;
  const cleanTopic = analyzed.cleanTopic;
  const userTeluguTopic = analyzed.hasTelugu
    ? cleanTopic
    : analyzed.hasTenglish && !/[A-Za-z]/.test(analyzed.tenglishTeluguText)
      ? analyzed.tenglishTeluguText
      : '';

  if (genAi) {
    const fallbackEn =
      (analyzed.hasEnglish && cleanTopic) || translatedEn || rule.headlineEn;
    return {
      eventTitleTe: normalizeTeluguNFC(genAi.eventTitleTe || rule.headlineTe),
      eventTitleEn: genAi.eventTitleEn || fallbackEn,
      subtitleTe: normalizeTeluguNFC(genAi.subtitleTe || rule.subtitleTe),
    };
  }

  if (rule.templateId === 'condolence-memorial') {
    const notePhrase = userTeluguTopic || translatedTe || '';
    const subtitleTe =
      notePhrase && !rule.subtitleTe.includes(notePhrase) && isConciseText(notePhrase, 64)
        ? `${notePhrase} • ${rule.subtitleTe}`
        : rule.subtitleTe;
    return {
      eventTitleTe: normalizeTeluguNFC(rule.headlineTe),
      eventTitleEn: rule.headlineEn,
      subtitleTe: normalizeTeluguNFC(subtitleTe),
    };
  }

  if (rule.templateId === 'sermon-takeaway') {
    const rawTopicTe = stripSermonPrefix(userTeluguTopic || translatedTe || '');
    const subtitleTe = rawTopicTe
      ? rawTopicTe.startsWith('అంశం:')
        ? rawTopicTe
        : `అంశం: ${rawTopicTe}`
      : rule.subtitleTe;
    const rawTopicEn = stripSermonPrefix(
      (analyzed.hasEnglish ? cleanTopic : '') || translatedEn || '',
    );
    return {
      eventTitleTe: normalizeTeluguNFC(rule.headlineTe),
      eventTitleEn: rawTopicEn ? `Sermon: ${rawTopicEn}` : rule.headlineEn,
      subtitleTe: normalizeTeluguNFC(subtitleTe),
    };
  }

  let eventTitleTe = rule.headlineTe;
  let subtitleTe = rule.subtitleTe;

  if (userTeluguTopic) {
    if (isConciseText(userTeluguTopic)) {
      eventTitleTe = userTeluguTopic;
    } else if (!rule.subtitleTe.includes(userTeluguTopic)) {
      subtitleTe = `${userTeluguTopic} • ${rule.subtitleTe}`;
    }
  } else if (translatedTe && containsTelugu(translatedTe)) {
    if (isConciseText(translatedTe)) {
      eventTitleTe = translatedTe;
    } else if (!rule.subtitleTe.includes(translatedTe)) {
      subtitleTe = `${translatedTe} • ${rule.subtitleTe}`;
    }
  }

  const cleanEnglishCandidate =
    analyzed.hasEnglish && cleanTopic
      ? cleanTopic
      : translatedEn && isConciseText(translatedEn, 56)
        ? translatedEn
        : rule.headlineEn;

  return {
    eventTitleTe: normalizeTeluguNFC(eventTitleTe),
    eventTitleEn: cleanEnglishCandidate,
    subtitleTe: normalizeTeluguNFC(subtitleTe),
  };
}

function refineVisualQuery(
  rule: ConceptIntentRule,
  expandedKeywords: readonly string[],
): string {
  if (rule.id !== 'sunday-worship-general') {
    return rule.visualQuery;
  }

  const joined = expandedKeywords.join(' ').toLowerCase();
  if (/\b(sunrise|dawn|morning|rays)\b/.test(joined)) return 'sunrise clouds';
  if (/\b(night|star|stars|vigil|evening)\b/.test(joined)) return 'starry night';
  if (/\b(candle|light|flame|lamp)\b/.test(joined)) return 'candlelight';
  if (/\b(mountain|hill|valley|mist)\b/.test(joined)) return 'mountain dawn';
  if (/\b(peace|sky|dove|calm)\b/.test(joined)) return 'peaceful sky';
  return rule.visualQuery;
}

async function resolvePosterBackdrop(options: {
  visualQuery: string;
  formatId: ExportFormatId;
  templateId: PosterConfig['templateId'];
  fetchOnlineBackdrop: boolean;
  signal?: AbortSignal;
}): Promise<{
  dataUrl: string;
  attribution?: string;
  apiSource: 'wikimedia' | 'picsum' | 'offline-scenic';
}> {
  const fallbackItem = getRecommendedBackdropsForTemplate(options.templateId)[0];

  if (options.fetchOnlineBackdrop && !isDeviceOffline()) {
    try {
      const searchResult = await searchFreeBackgrounds(
        options.visualQuery,
        options.formatId,
        {
          limit: 6,
          signal: options.signal,
          includeOfflineFallback: false,
        },
      );

      const onlineCandidates = searchResult.items.filter(
        (item) => item.provider === 'wikimedia' || item.provider === 'picsum',
      );

      for (const candidate of onlineCandidates.slice(0, 2)) {
        try {
          const imported = await importFreeBackgroundAsDataUrl(candidate, {
            signal: options.signal,
          });
          if (imported.dataUrl && imported.dataUrl.startsWith('data:image/')) {
            return {
              dataUrl: imported.dataUrl,
              attribution: imported.attribution ?? candidate.attribution,
              apiSource:
                candidate.provider === 'wikimedia' ? 'wikimedia' : 'picsum',
            };
          }
        } catch {
          // Try next candidate or fall back cleanly to built-in offline scenic backdrop.
        }
      }
    } catch {
      // Fall through to offline scenic backdrop cleanly.
    }
  }

  return {
    dataUrl: fallbackItem.fullUrl,
    attribution: fallbackItem.attribution,
    apiSource: 'offline-scenic',
  };
}

function extractOptionalSermonApplication(
  genAi: GenAiConceptEnrichment | null,
): string {
  if (!genAi) return '';
  const raw = (genAi as { sermonApplication?: unknown }).sermonApplication;
  return typeof raw === 'string' && raw.trim()
    ? normalizeTeluguNFC(raw.trim())
    : '';
}

/**
 * Generates an A/B pair of Telugu Church Poster configurations from a free-text concept
 * in English, Telugu, or Tenglish using optional free GenAI enrichment (Gemini/Workers AI),
 * zero-API-key CORS APIs (MyMemory, Datamuse, Wikimedia Commons, Lorem Picsum),
 * and the local 66-book IRV Telugu + KJV Bible.
 */
export async function generatePosterFromConcept(
  input: ConceptGenerationRequest,
  options?: ConceptGenerationOptions,
): Promise<ConceptGenerationResult> {
  const now = options?.now ?? new Date();
  const analyzed = analyzeConceptInput(input.conceptText);
  const usedApisSet = new Set<ConceptApiSource>();

  let translatedTe: string | null = null;
  let translatedEn: string | null = null;
  let expandedKeywords: string[] = [];
  let genAiResult: GenAiConceptEnrichment | null = null;

  if (!isDeviceOffline() && !options?.signal?.aborted) {
    const topicForApi = analyzed.cleanTopic || analyzed.cleanInput;
    const genAiPromise: Promise<GenAiConceptEnrichment | null> =
      analyzed.cleanInput
        ? dailyShowcaseClient
            .requestGenAiConceptEnrichment(analyzed.cleanInput, {
              formatId: input.formatId,
              includeEnglishVerse: input.includeEnglishVerse,
              signal: options?.signal,
            })
            .catch(() => null)
        : Promise.resolve(null);

    if (analyzed.hasTelugu) {
      if (topicForApi) {
        translatedEn = await translateConceptFreeApi(topicForApi, 'te|en', {
          signal: options?.signal,
        });
        if (translatedEn) {
          usedApisSet.add('mymemory');
        }
      }
      const englishTopic = translatedEn || analyzed.tenglishEnglishText;
      if (englishTopic) {
        expandedKeywords = await expandConceptKeywordsFreeApi(englishTopic, {
          signal: options?.signal,
        });
        if (expandedKeywords.length > 0) {
          usedApisSet.add('datamuse');
        }
      }
      genAiResult = await genAiPromise;
    } else if (analyzed.hasTenglish && !analyzed.hasEnglish) {
      const tenglishToTe = analyzed.tenglishTeluguText;
      if (tenglishToTe && containsTelugu(tenglishToTe)) {
        translatedEn = await translateConceptFreeApi(tenglishToTe, 'te|en', {
          signal: options?.signal,
        });
        if (translatedEn) {
          usedApisSet.add('mymemory');
        }
      }
      const englishTopic = translatedEn || analyzed.tenglishEnglishText;
      if (englishTopic) {
        expandedKeywords = await expandConceptKeywordsFreeApi(englishTopic, {
          signal: options?.signal,
        });
        if (expandedKeywords.length > 0) {
          usedApisSet.add('datamuse');
        }
      }
      genAiResult = await genAiPromise;
    } else if (topicForApi) {
      const englishTopicForDatamuse = analyzed.hasTenglish
        ? [analyzed.tenglishEnglishText, topicForApi].filter(Boolean).join(' ')
        : topicForApi;
      const [mmTe, dmWords, aiEnrichment] = await Promise.all([
        translateConceptFreeApi(topicForApi, 'en|te', {
          signal: options?.signal,
        }),
        expandConceptKeywordsFreeApi(englishTopicForDatamuse, {
          signal: options?.signal,
        }),
        genAiPromise,
      ]);
      translatedTe = mmTe;
      expandedKeywords = dmWords;
      genAiResult = aiEnrichment;
      if (translatedTe) {
        usedApisSet.add('mymemory');
      }
      if (expandedKeywords.length > 0) {
        usedApisSet.add('datamuse');
      }
    } else {
      genAiResult = await genAiPromise;
    }
  }

  const matchedRule = matchConceptRule({
    directTexts: [
      analyzed.cleanTopic || analyzed.cleanInput,
      analyzed.tenglishTeluguText,
      analyzed.tenglishEnglishText,
      translatedEn ?? '',
      translatedTe ?? '',
    ],
    expandedKeywords,
    explicitVerse: analyzed.extractedVerse?.parsed ?? null,
  });

  const griefDetectedByRule = matchedRule.templateId === 'condolence-memorial';
  const effectiveTemplateId: TemplateId = griefDetectedByRule
    ? 'condolence-memorial'
    : (genAiResult?.templateId ?? matchedRule.templateId);
  const isCondolence = effectiveTemplateId === 'condolence-memorial';

  const griefOverrodeGenAi =
    Boolean(genAiResult) &&
    griefDetectedByRule &&
    genAiResult?.templateId !== 'condolence-memorial';
  const activeGenAi = genAiResult && !griefOverrodeGenAi ? genAiResult : null;

  if (genAiResult) {
    usedApisSet.add(genAiResult.provider);
  }

  const effectiveRule =
    activeGenAi &&
    matchedRule.id === 'sunday-worship-general' &&
    effectiveTemplateId !== 'sunday-worship'
      ? getConceptRuleForTemplate(effectiveTemplateId)
      : matchedRule;

  const templateSpec = getPosterTemplate(effectiveTemplateId);
  const baseConfig = createDefaultPosterConfig(effectiveTemplateId, input.brand);

  const aiParsedVerseRef: ParsedVerseReference | null =
    !analyzed.extractedVerse && activeGenAi?.verseRef
      ? (extractExplicitVerseReference(activeGenAi.verseRef)?.parsed ??
         parseVerseReference(activeGenAi.verseRef))
      : null;

  const { verse, fromIrvBible } = await resolveBestVerse(
    effectiveRule,
    analyzed.extractedVerse,
    aiParsedVerseRef,
    input.includeEnglishVerse,
    templateSpec.defaultFields.verse,
  );
  if (fromIrvBible) {
    usedApisSet.add('irv-bible');
  }

  const copy = buildPosterCopy({
    rule: effectiveRule,
    analyzed,
    translatedTe,
    translatedEn,
    genAi: activeGenAi,
  });

  const baseEffects = getOptimalEffectsForTemplate(effectiveTemplateId, now);
  const resolvedDesignStyle: PosterDesignStyleId | undefined = isCondolence
    ? activeGenAi?.designStyleId === 'editorial-glass'
      ? 'editorial-glass'
      : 'classic-sanctuary'
    : (activeGenAi?.designStyleId ?? baseEffects.designStyleId);

  const visualEffects: PosterVisualEffects = {
    ...baseEffects,
    filterId: isCondolence
      ? 'monochrome-grace'
      : (activeGenAi?.filterId ?? effectiveRule.filterId),
    timeOfDayMode: isCondolence ? 'auto' : effectiveRule.timeOfDayMode,
    borderFrameId: isCondolence
      ? 'solemn-ribbon'
      : (activeGenAi?.borderFrameId ?? effectiveRule.borderFrameId),
    ...(resolvedDesignStyle ? { designStyleId: resolvedDesignStyle } : {}),
  };

  const visualQuery = activeGenAi?.visualQuery?.trim()
    ? activeGenAi.visualQuery.trim()
    : refineVisualQuery(effectiveRule, expandedKeywords);
  const backdrop = await resolvePosterBackdrop({
    visualQuery,
    formatId: input.formatId,
    templateId: effectiveTemplateId,
    fetchOnlineBackdrop: input.fetchOnlineBackdrop,
    signal: options?.signal,
  });
  usedApisSet.add(backdrop.apiSource);

  const shouldUseRuleTimings =
    effectiveRule.id !== 'sunday-worship-general' ||
    !input.brand?.defaultTimings?.trim();

  const nextDateTimeLabel =
    shouldUseRuleTimings && effectiveRule.dateTimeLabelTe
      ? effectiveRule.dateTimeLabelTe
      : baseConfig.fields.dateTimeLabel;

  const nextSecondaryTimingLabel =
    shouldUseRuleTimings && effectiveRule.secondaryTimingLabelTe
      ? effectiveRule.secondaryTimingLabelTe
      : baseConfig.fields.secondaryTimingLabel;

  const nextSermonPoints: [string, string, string] =
    activeGenAi?.sermonPoints
      ? [
          normalizeTeluguNFC(activeGenAi.sermonPoints[0]),
          normalizeTeluguNFC(activeGenAi.sermonPoints[1]),
          normalizeTeluguNFC(activeGenAi.sermonPoints[2]),
        ]
      : effectiveTemplateId === 'sermon-takeaway' && effectiveRule.sermonPointsTe
        ? [
            normalizeTeluguNFC(effectiveRule.sermonPointsTe[0]),
            normalizeTeluguNFC(effectiveRule.sermonPointsTe[1]),
            normalizeTeluguNFC(effectiveRule.sermonPointsTe[2]),
          ]
        : baseConfig.fields.sermonPoints;

  const genAiSermonApp = extractOptionalSermonApplication(activeGenAi);
  const nextSermonApplication =
    genAiSermonApp ||
    (effectiveTemplateId === 'sermon-takeaway' && effectiveRule.sermonApplicationTe
      ? normalizeTeluguNFC(effectiveRule.sermonApplicationTe)
      : baseConfig.fields.sermonApplication);

  const resolvedThemeId: ThemeId = isCondolence
    ? 'dignified-slate'
    : (activeGenAi?.themeId ?? effectiveRule.themeId);

  const variantA: PosterConfig = {
    ...baseConfig,
    formatId: input.formatId,
    themeId: resolvedThemeId,
    showSafeZones: input.formatId === 'whatsapp-status',
    showFooterCredit: isCondolence ? false : baseConfig.showFooterCredit,
    footerCreditText: isCondolence ? '' : baseConfig.footerCreditText,
    customBackgroundDataUrl: backdrop.dataUrl,
    customBackgroundAttribution: backdrop.attribution,
    visualEffects,
    fields: {
      ...baseConfig.fields,
      eventTitleTe: copy.eventTitleTe,
      eventTitleEn: copy.eventTitleEn,
      subtitleTe: copy.subtitleTe,
      dateTimeLabel: normalizeTeluguNFC(nextDateTimeLabel),
      secondaryTimingLabel: normalizeTeluguNFC(nextSecondaryTimingLabel),
      verse,
      showEnglishVerse: Boolean(input.includeEnglishVerse),
      sermonPoints: nextSermonPoints,
      sermonApplication: nextSermonApplication,
    },
    updatedAt: now.getTime(),
  };

  const generatedB = createOptimalABVariant(variantA, now);
  const variantB: PosterConfig = {
    ...generatedB,
    customBackgroundDataUrl: variantA.customBackgroundDataUrl,
    customBackgroundAttribution: variantA.customBackgroundAttribution,
    themeId: isCondolence ? 'dignified-slate' : generatedB.themeId,
    showFooterCredit: isCondolence ? false : generatedB.showFooterCredit,
    footerCreditText: isCondolence ? '' : generatedB.footerCreditText,
  };

  const usedApis = Array.from(usedApisSet);
  const backdropLabelTe =
    backdrop.apiSource === 'offline-scenic'
      ? 'ఆఫ్‌లైన్ సీనిక్ బ్యాక్‌డ్రాప్'
      : backdrop.apiSource === 'wikimedia'
        ? 'వికీమీడియా కామన్స్ బ్యాక్‌డ్రాప్'
        : 'లోరెమ్ పిక్సమ్ బ్యాక్‌డ్రాప్';

  const summaryTe = normalizeTeluguNFC(
    `${effectiveRule.nameTe} • ${templateSpec.nameTe} • వాక్యం: ${verse.referenceTe} • ${backdropLabelTe}`,
  );
  const summaryEn = `${effectiveRule.nameEn} • ${templateSpec.nameEn} • Scripture: ${verse.referenceEn} • Visual: "${visualQuery}" (${backdrop.apiSource})`;

  return {
    variantA,
    variantB,
    summaryTe,
    summaryEn,
    usedApis,
    visualQuery,
    matchedRuleId: effectiveRule.id,
  };
}
