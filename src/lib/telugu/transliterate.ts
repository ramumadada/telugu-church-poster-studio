/**
 * Offline & optional online Telugu phonetic transliteration engine.
 * Combines a curated Telugu Christian vocabulary dictionary, morphological suffix
 * composition, deterministic phonetic rules + orthography variants, and an
 * optional Google Input Tools client with LRU caching and strict timeout.
 */

import {
  CURATED_CHURCH_DICTIONARY,
  TELUGU_CASE_SUFFIXES,
  TELUGU_CONSONANT_RULES,
  TELUGU_PUNCTUATION,
  TELUGU_SIGNS,
  TELUGU_VOWEL_RULES,
  lookupCuratedTeluguWord,
  toTeluguDigits,
  type VowelMapping,
} from './phoneticRules';
import { containsTelugu, normalizeTeluguNFC } from './unicode';

export interface OnlineTransliterationOptions {
  readonly timeoutMs?: number;
  readonly signal?: AbortSignal;
}

const GOOGLE_INPUT_TOOLS_URL = 'https://inputtools.google.com/request';
const DEFAULT_ONLINE_TIMEOUT_MS = 1500;
const MAX_OFFLINE_CANDIDATES = 8;
const MAX_MERGED_CANDIDATES = 10;
const MAX_CACHE_SIZE = 200;

const ASCII_LETTERS_RE = /[A-Za-z]/;
const ASCII_DIGITS_ONLY_RE = /^\d+$/;
const ALL_CAPS_RE = /^[A-Z]+$/;
const TITLE_CASE_RE = /^[A-Z][a-z]+$/;
const VOWEL_START_CHAR_RE = /^[aeiouAEIOU]/;
const NASAL_CONSONANT_NEXT_RE = /^[kKgGcCjJtTdDpPbBsShHxqzfw]/;
const M_KEEP_NASAL_CONS_NEXT_RE = /^[myrlnMYRLN]/;
const N_KEEP_NASAL_CONS_NEXT_RE = /^[nmyvwrlaeiouAEIOUR]/;

const PHRASE_TOKEN_RE =
  /\b\d{1,2}(?::\d{2})?\s*(?:(?:AM|PM)\b|(?:A\.M\.|P\.M\.)(?![A-Za-z0-9]))|\d+|[A-Za-z]+|[\u0C00-\u0C7F]+|[^A-Za-z0-9\u0C00-\u0C7F]+/g;

const onlineCandidateCache = new Map<string, readonly string[]>();

function isVowelNextAt(source: string, index: number): boolean {
  if (index >= source.length) return false;
  return VOWEL_START_CHAR_RE.test(source[index]);
}

function matchVowelRule(source: string, pos: number): VowelMapping | undefined {
  for (const rule of TELUGU_VOWEL_RULES) {
    if (!source.startsWith(rule.roman, pos)) continue;
    // Prevent `ow` from stealing `o` + `w` when followed by another vowel (e.g., `power`).
    if (rule.roman === 'ow' && isVowelNextAt(source, pos + rule.roman.length)) {
      continue;
    }
    return rule;
  }
  return undefined;
}

function matchConsonantRule(source: string, pos: number) {
  for (const rule of TELUGU_CONSONANT_RULES) {
    if (!source.startsWith(rule.roman, pos)) continue;
    // Allow `s` + `ru` (`srushti` -> సృష్టి) rather than forcing `sr` (`శ్ర`).
    if (
      (rule.roman === 'sr' || rule.roman === 'pr' || rule.roman === 'tr') &&
      source.startsWith('u', pos + rule.roman.length) &&
      !source.startsWith('uu', pos + rule.roman.length)
    ) {
      continue;
    }
    return rule;
  }
  return undefined;
}

function transliterateDeterministicRaw(source: string): string {
  return transliterateDeterministic(source, false).primary;
}

/**
 * Converts a single Romanized word deterministically using Telugu phonetic rules.
 * Also captures rule-level consonant/nasal ambiguity hints to feed ranked variants.
 */
function transliterateDeterministic(
  source: string,
  collectRuleVariants = true
): {
  primary: string;
  ruleVariants: string[];
} {
  let out = '';
  let pos = 0;
  let canAttachAnusvara = false;
  const altViramaForms: string[] = [];

  while (pos < source.length) {
    const ch = source[pos];

    // Visarga `H` after an already-formed syllable
    if (ch === 'H' && canAttachAnusvara) {
      out += TELUGU_SIGNS.visarga;
      pos += 1;
      canAttachAnusvara = false;
      continue;
    }

    // Explicit ITRANS anusvara `M`
    if (ch === 'M' && canAttachAnusvara) {
      out += TELUGU_SIGNS.anusvara;
      pos += 1;
      canAttachAnusvara = false;
      continue;
    }

    // Context-sensitive anusvara (`m` / `n` -> `ం`, plus Sanskritized `N` before retroflex stops `T/D` -> `ం` with `ణ్` variant)
    if (canAttachAnusvara && (ch === 'm' || ch === 'n' || ch === 'N')) {
      const nextPos = pos + 1;
      if (ch === 'm') {
        if (nextPos >= source.length) {
          // Word-final `m`: primary `ం`, variants `మ్` and classical `ము`
          const base = out;
          altViramaForms.push(base + 'మ్');
          if (!base.endsWith('ి') && !base.endsWith('ు') && !base.endsWith('ె') && !base.endsWith('ొ')) {
            altViramaForms.push(base + 'ము');
          }
          out += TELUGU_SIGNS.anusvara;
          pos += 1;
          canAttachAnusvara = false;
          continue;
        }
        const nextChar = source[nextPos];
        if (!VOWEL_START_CHAR_RE.test(nextChar) && nextChar !== 'R' && !M_KEEP_NASAL_CONS_NEXT_RE.test(nextChar)) {
          out += TELUGU_SIGNS.anusvara;
          pos += 1;
          canAttachAnusvara = false;
          continue;
        }
      } else if (ch === 'N' && nextPos < source.length) {
        const nextChar = source[nextPos];
        if (nextChar === 'T' || nextChar === 'D') {
          if (collectRuleVariants) {
            const rest = transliterateDeterministicRaw(source.slice(nextPos));
            altViramaForms.push(out + 'ణ్' + rest);
          }
          out += TELUGU_SIGNS.anusvara;
          pos += 1;
          canAttachAnusvara = false;
          continue;
        }
      } else if (ch === 'n' && nextPos < source.length) {
        const nextChar = source[nextPos];
        if (!N_KEEP_NASAL_CONS_NEXT_RE.test(nextChar) && NASAL_CONSONANT_NEXT_RE.test(nextChar)) {
          out += TELUGU_SIGNS.anusvara;
          pos += 1;
          canAttachAnusvara = false;
          continue;
        }
      }
    }

    // Independent vowel (word start or following another vowel / sign)
    const vRule = matchVowelRule(source, pos);
    if (vRule) {
      out += vRule.independent;
      pos += vRule.roman.length;
      canAttachAnusvara = true;
      continue;
    }

    // Consonant or conjunct cluster + optional dependent vowel matra
    const cRule = matchConsonantRule(source, pos);
    if (cRule) {
      pos += cRule.roman.length;
      const followingVowel = matchVowelRule(source, pos);
      if (followingVowel) {
        out += cRule.telugu + followingVowel.matra;
        pos += followingVowel.roman.length;
        canAttachAnusvara = true;
      } else {
        out += cRule.telugu + TELUGU_SIGNS.virama;
        canAttachAnusvara = false;
      }
      continue;
    }

    // Preserve any stray non-mapped symbol safely
    out += ch;
    pos += 1;
    canAttachAnusvara = false;
  }

  return {
    primary: normalizeTeluguNFC(out),
    ruleVariants: altViramaForms.map((v) => normalizeTeluguNFC(v)),
  };
}

/**
 * Generates ranked Telugu orthography variants (dental/retroflex, aspiration,
 * sibilants, vocalic-ru, nasalization, and common Romanized short/long vowel shifts).
 */
function buildOrthographicVariants(primary: string, extraSeeds: readonly string[] = []): string[] {
  const candidates: string[] = [primary, ...extraSeeds];

  const pushIfChanged = (base: string, replacement: string) => {
    if (replacement && replacement !== base) {
      candidates.push(replacement);
    }
  };

  // 1. Vocalic-R (`్రు` <-> `ృ`, e.g., క్రుప -> కృప, గ్రుహ -> గృహ)
  if (/[\u0C15-\u0C39]\u0C4D\u0C30\u0C41/.test(primary)) {
    pushIfChanged(primary, primary.replace(/([\u0C15-\u0C39])\u0C4D\u0C30\u0C41/g, '$1\u0C43'));
  }

  // 2. Common colloquial vowel-length variants (`ె/ఎ` -> `ే/ఏ`, `ొ/ఒ` -> `ో/ఓ`, first-syllable `a` -> `ఆ`/`ా`)
  if (/[ెఎ]/.test(primary)) {
    pushIfChanged(primary, primary.replace(/ె/g, 'ే').replace(/ఎ/g, 'ఏ'));
  }
  if (/[ొఒ]/.test(primary)) {
    pushIfChanged(primary, primary.replace(/ొ/g, 'ో').replace(/ఒ/g, 'ఓ'));
  }
  if (primary.startsWith('అ')) {
    pushIfChanged(primary, 'ఆ' + primary.slice(1));
  } else {
    const lengthenedFirstSyllable = primary.replace(
      /^((?:[\u0C15-\u0C39]\u0C4D)*[\u0C15-\u0C39])(?![\u0C3E-\u0C4D\u0C55\u0C56\u0C62\u0C63])/,
      '$1\u0C3E'
    );
    pushIfChanged(primary, lengthenedFirstSyllable);
  }

  // 3. `జ్ఞ` <-> `గ్న` fallback if `gn` was meant as `గ్న` (e.g., `agni`)
  if (primary.includes('జ్ఞ')) {
    pushIfChanged(primary, primary.replace(/జ్ఞ/g, 'గ్న'));
  }

  // 4. Dental <-> Retroflex (`త్త` <-> `ట్ట`, `ద్ద` <-> `డ్డ`, `త` <-> `ట`, `ద` <-> `డ`, `థ` -> `త`, `ధ` -> `ద`)
  if (primary.includes('త')) {
    pushIfChanged(primary, primary.replace(/త్త/g, 'ట్ట').replace(/త/g, 'ట'));
  }
  if (primary.includes('ట')) {
    pushIfChanged(primary, primary.replace(/ట్ట/g, 'త్త').replace(/ట/g, 'త'));
  }
  if (primary.includes('ద')) {
    pushIfChanged(primary, primary.replace(/ద్ద/g, 'డ్డ').replace(/ద/g, 'డ'));
  }
  if (primary.includes('డ')) {
    pushIfChanged(primary, primary.replace(/డ్డ/g, 'ద్ద').replace(/డ/g, 'ద'));
  }
  if (primary.includes('థ')) {
    pushIfChanged(primary, primary.replace(/థ/g, 'త'));
  }
  if (primary.includes('ధ')) {
    pushIfChanged(primary, primary.replace(/ధ/g, 'ద'));
  }

  // 5. Sibilant & conjunct variants (`స` <-> `శ`, `శ` <-> `ష`, `స్త` <-> `స్థ`, `ష్ట` <-> `ష్ఠ`)
  if (primary.includes('స్త')) {
    pushIfChanged(primary, primary.replace(/స్త/g, 'స్థ'));
  }
  if (primary.includes('స్థ')) {
    pushIfChanged(primary, primary.replace(/స్థ/g, 'స్త'));
  }
  if (primary.includes('ష్ట')) {
    pushIfChanged(primary, primary.replace(/ష్ట/g, 'ష్ఠ'));
  }
  if (primary.includes('శ')) {
    pushIfChanged(primary, primary.replace(/శ/g, 'ష'));
  }
  if (primary.includes('స')) {
    pushIfChanged(primary, primary.replace(/స/g, 'శ'));
  }

  // 6. Nasalization (`ం` <-> `న్`/`మ్`)
  if (primary.includes('ం')) {
    // Word-medial anusvara before consonant -> explicit dental `న్`
    pushIfChanged(
      primary,
      primary.replace(/ం(?=[\u0C15-\u0C39])/g, 'న్')
    );
    // Word-final anusvara -> explicit `మ్` or classical `ము`
    if (primary.endsWith('ం')) {
      pushIfChanged(primary, primary.slice(0, -1) + 'మ్');
      pushIfChanged(primary, primary.slice(0, -1) + 'ము');
    }
  }

  return candidates;
}

/**
 * Matches inflected church words composed of `<curated-stem><telugu-case-suffix>`,
 * e.g., `yesayyaku` -> `యేసయ్యకు`, `sanghamlo` -> `సంఘంలో`.
 */
function lookupInflectedCuratedWord(wordLower: string): string[] {
  for (const suffix of TELUGU_CASE_SUFFIXES) {
    if (!wordLower.endsWith(suffix.roman)) continue;
    const stem = wordLower.slice(0, wordLower.length - suffix.roman.length);
    if (stem.length < 4) continue;
    const stemMatches = CURATED_CHURCH_DICTIONARY[stem];
    if (!stemMatches) continue;

    return stemMatches.map((stemTe) => {
      // Insert ZWNJ when a loanword stem ending in virama joins a consonant suffix (e.g. పాస్టర్‌కి)
      const joiner = stemTe.endsWith(TELUGU_SIGNS.virama) ? '\u200C' : '';
      return normalizeTeluguNFC(`${stemTe}${joiner}${suffix.telugu}`);
    });
  }
  return [];
}

function dedupeAndNormalize(items: readonly string[], limit: number): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const item of items) {
    const normalized = normalizeTeluguNFC(item).trim();
    if (!normalized || seen.has(normalized)) continue;
    seen.add(normalized);
    result.push(normalized);
    if (result.length >= limit) break;
  }

  return result;
}

function isTitleOrAllCaps(word: string): boolean {
  return ALL_CAPS_RE.test(word) || TITLE_CASE_RE.test(word);
}

function getOfflineCandidatesInternal(word: string): {
  candidates: string[];
  hasCuratedMatch: boolean;
} {
  const trimmed = word.trim();
  if (!trimmed) {
    return { candidates: [], hasCuratedMatch: false };
  }

  if (!ASCII_LETTERS_RE.test(trimmed)) {
    if (ASCII_DIGITS_ONLY_RE.test(trimmed)) {
      return {
        candidates: dedupeAndNormalize([trimmed, toTeluguDigits(trimmed)], MAX_OFFLINE_CANDIDATES),
        hasCuratedMatch: false,
      };
    }
    const punctMapped = TELUGU_PUNCTUATION[trimmed];
    return {
      candidates: punctMapped
        ? dedupeAndNormalize([punctMapped, trimmed], MAX_OFFLINE_CANDIDATES)
        : [normalizeTeluguNFC(trimmed)],
      hasCuratedMatch: false,
    };
  }

  const lower = trimmed.toLowerCase();
  const dictMatches = lookupCuratedTeluguWord(lower);
  const inflectedMatches = dictMatches ? [] : lookupInflectedCuratedWord(lower);
  const curated = dictMatches ? [...dictMatches] : inflectedMatches;

  const normalizeCase = isTitleOrAllCaps(trimmed);
  const primaryInput = normalizeCase ? lower : trimmed;
  const primaryPass = transliterateDeterministic(primaryInput);

  const rulePool: string[] = [
    ...buildOrthographicVariants(primaryPass.primary, primaryPass.ruleVariants),
  ];

  // If mixed case (e.g., `paTa` vs `pata`, `Shanti`), also add lowercase variants as fallbacks
  if (!normalizeCase && trimmed !== lower) {
    const lowerPass = transliterateDeterministic(lower);
    rulePool.push(lowerPass.primary, ...lowerPass.ruleVariants);
  }

  const combined = dedupeAndNormalize([...curated, ...rulePool], MAX_OFFLINE_CANDIDATES);
  return {
    candidates: combined,
    hasCuratedMatch: curated.length > 0,
  };
}

/**
 * Transliterates a single English phonetic word into ranked unique NFC-normalized
 * Telugu candidates completely offline. Curated Christian vocabulary ranks first,
 * followed by deterministic phonetic conversion and linguistic variants.
 */
export function transliterateWordOffline(word: string): string[] {
  return getOfflineCandidatesInternal(word).candidates;
}

/**
 * Transliterates an English/mixed phrase offline while preserving numbers,
 * clock-time meridiem markers (`9:30 AM`), punctuation, whitespace, and existing
 * Telugu Unicode text.
 */
export function transliteratePhraseOffline(input: string): string {
  if (!input) return '';

  const tokens = input.match(PHRASE_TOKEN_RE);
  if (!tokens) return normalizeTeluguNFC(input);

  const converted = tokens
    .map((token) => {
      // Preserve clock time expressions like `9:30 AM` or `6:00 P.M.`
      if (/^\d{1,2}(?::\d{2})?\s*(?:AM|PM|A\.M\.|P\.M\.)$/.test(token)) {
        return token;
      }
      // Transliterate pure English word tokens
      if (/^[A-Za-z]+$/.test(token)) {
        const candidates = transliterateWordOffline(token);
        return candidates[0] ?? token;
      }
      return token;
    })
    .join('');

  return normalizeTeluguNFC(converted);
}

function getOnlineCacheKey(word: string): string {
  const trimmed = word.trim();
  return isTitleOrAllCaps(trimmed) ? trimmed.toLowerCase() : trimmed;
}

function setCacheEntry(key: string, value: readonly string[]): void {
  if (onlineCandidateCache.has(key)) {
    onlineCandidateCache.delete(key);
  } else if (onlineCandidateCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = onlineCandidateCache.keys().next().value;
    if (oldestKey !== undefined) {
      onlineCandidateCache.delete(oldestKey);
    }
  }
  onlineCandidateCache.set(key, value);
}

/**
 * Clears the in-memory LRU cache used by `fetchOnlineTeluguCandidates`.
 */
export function clearOnlineTeluguCache(): void {
  onlineCandidateCache.clear();
}

/**
 * Queries Google Input Tools (`te-t-i0-und`) for online Telugu transliteration
 * candidates with an LRU cache, strict 1500ms AbortController timeout, and silent
 * `[]` fallback when offline or on any network/parsing error.
 */
export async function fetchOnlineTeluguCandidates(
  word: string,
  options?: OnlineTransliterationOptions
): Promise<string[]> {
  const cleanWord = word.trim();
  if (!cleanWord || containsTelugu(cleanWord) || !ASCII_LETTERS_RE.test(cleanWord)) {
    return [];
  }

  if (options?.signal?.aborted) {
    return [];
  }

  const cacheKey = getOnlineCacheKey(cleanWord);
  const cached = onlineCandidateCache.get(cacheKey);
  if (cached) {
    // Refresh LRU order
    onlineCandidateCache.delete(cacheKey);
    onlineCandidateCache.set(cacheKey, cached);
    return [...cached];
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return [];
  }

  if (typeof fetch !== 'function') {
    return [];
  }

  const timeoutMs =
    typeof options?.timeoutMs === 'number' && options.timeoutMs > 0
      ? options.timeoutMs
      : DEFAULT_ONLINE_TIMEOUT_MS;

  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => {
    controller.abort();
  };

  if (options?.signal) {
    options.signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    const url =
      `${GOOGLE_INPUT_TOOLS_URL}?text=${encodeURIComponent(cleanWord)}` +
      '&itc=te-t-i0-und&num=5&cp=0&cs=1&ie=utf-8&oe=utf-8';

    const response = await fetch(url, {
      method: 'GET',
      signal: controller.signal,
    });

    if (!response || !response.ok) {
      return [];
    }

    const payload: unknown = await response.json();
    if (!Array.isArray(payload) || payload[0] !== 'SUCCESS' || !Array.isArray(payload[1])) {
      return [];
    }

    const firstGroup: unknown = payload[1][0];
    if (!Array.isArray(firstGroup) || !Array.isArray(firstGroup[1])) {
      return [];
    }

    const rawCandidates = (firstGroup[1] as unknown[]).filter(
      (item): item is string => typeof item === 'string'
    );
    const normalized = dedupeAndNormalize(rawCandidates, 5);
    if (normalized.length > 0) {
      setCacheEntry(cacheKey, normalized);
    }
    return [...normalized];
  } catch {
    if (timedOut || options?.signal?.aborted) {
      return [];
    }
    return [];
  } finally {
    clearTimeout(timeoutId);
    if (options?.signal) {
      options.signal.removeEventListener('abort', onExternalAbort);
    }
  }
}

/**
 * Returns ranked Telugu suggestions for `word` by merging offline dictionary/phonetic
 * candidates with optional online Google Input Tools results.
 */
export async function getTransliterationSuggestions(
  word: string,
  allowOnline = false
): Promise<string[]> {
  const { candidates: offline, hasCuratedMatch } = getOfflineCandidatesInternal(word);
  if (!allowOnline) {
    return offline;
  }

  const online = await fetchOnlineTeluguCandidates(word);
  if (online.length === 0) {
    return offline;
  }

  // Curated church words keep domain-verified orthography at #1;
  // general words prioritize statistical online candidates ahead of heuristic rule variants.
  const merged = hasCuratedMatch
    ? [...offline.slice(0, 1), ...online, ...offline.slice(1)]
    : [...online, ...offline];

  return dedupeAndNormalize(merged, MAX_MERGED_CANDIDATES);
}
