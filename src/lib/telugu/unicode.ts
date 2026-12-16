/**
 * Telugu Unicode utilities: NFC normalization, script detection, and akshara-safe
 * grapheme segmentation.
 */

export const TELUGU_UNICODE_RANGE = /[\u0C00-\u0C7F]/;

/**
 * Matches invalid/stray control and invisible format characters while explicitly
 * preserving `\n` (\u000A), `\r` (\u000D), `\t` (\u0009), ZWNJ (\u200C), and ZWJ (\u200D).
 */
const STRAY_CONTROL_CHARS_RE =
  /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F-\u009F\u200B\u200E\u200F\u202A-\u202E\u2060-\u206F\uFEFF\uFFF9-\uFFFB]/g;

/**
 * Fallback regex matching Telugu aksharas (orthographic syllables) and non-Telugu
 * grapheme clusters when `Intl.Segmenter` is unavailable.
 */
const FALLBACK_GRAPHEME_RE =
  /\r\n|(?:[\u0C15-\u0C39\u0C58-\u0C5A]\u0C4D\u200D?)*[\u0C15-\u0C39\u0C58-\u0C5A](?:\u0C4D[\u200C\u200D]?|[\u0C3C\u0C3E-\u0C4C\u0C55\u0C56\u0C62\u0C63]+)?[\u0C00-\u0C04]*|[\u0C05-\u0C14\u0C60\u0C61][\u0C00-\u0C04\u0C3E-\u0C4C\u0C55\u0C56]*|[\u0C00-\u0C7F]|[^\u0C00-\u0C7F](?:[\u0300-\u036F\u1AB0-\u1AFF\u1DC0-\u1DFF\u20D0-\u20FF\uFE00-\uFE0F\u{1F3FB}-\u{1F3FF}]|\u200D[^\u0C00-\u0C7F])*/gu;

const ENDS_WITH_TELUGU_VIRAMA_LINKER_RE = /\u0C4D\u200D?$/;
const STARTS_WITH_TELUGU_CONSONANT_RE = /^[\u0C15-\u0C39\u0C58-\u0C5A]/;

let cachedSegmenterCtor: typeof Intl.Segmenter | undefined;
let cachedSegmenter: Intl.Segmenter | undefined;

function getGraphemeSegmenter(): Intl.Segmenter | null {
  if (typeof Intl === 'undefined' || typeof Intl.Segmenter !== 'function') {
    return null;
  }
  if (cachedSegmenterCtor !== Intl.Segmenter || !cachedSegmenter) {
    cachedSegmenterCtor = Intl.Segmenter;
    cachedSegmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
  }
  return cachedSegmenter;
}

/**
 * Ensures older ICU `Intl.Segmenter` implementations (< Unicode 15.1) never split
 * Telugu conjunct aksharas mid-syllable while respecting explicit ZWNJ (`\u200C`).
 */
function mergeSplitTeluguConjuncts(segments: string[]): string[] {
  if (segments.length <= 1) return segments;

  const merged: string[] = [];
  for (const segment of segments) {
    const prev = merged[merged.length - 1];
    if (
      prev !== undefined &&
      ENDS_WITH_TELUGU_VIRAMA_LINKER_RE.test(prev) &&
      STARTS_WITH_TELUGU_CONSONANT_RE.test(segment)
    ) {
      merged[merged.length - 1] = prev + segment;
    } else {
      merged.push(segment);
    }
  }
  return merged;
}

/**
 * Strips invalid stray control characters (preserving `\n`, `\r`, `\t`, ZWJ `\u200D`,
 * and ZWNJ `\u200C`) and normalizes text to canonical Unicode NFC.
 */
export function normalizeTeluguNFC(text: string): string {
  if (!text) return '';
  const cleaned = text.replace(STRAY_CONTROL_CHARS_RE, '');
  return cleaned.normalize('NFC');
}

/**
 * Returns `true` if `text` contains at least one Telugu Unicode code point (`U+0C00`–`U+0C7F`).
 */
export function containsTelugu(text: string): boolean {
  if (!text) return false;
  return TELUGU_UNICODE_RANGE.test(text);
}

/**
 * Segments text into user-perceived grapheme clusters / Telugu aksharas so conjuncts
 * (`క్ష`, `శ్రీ`, `త్ర`, `జ్ఞ`, `ప్ర`, `స్త్రీ`, `ర్క`, `ప్రార్థన`) are never split mid-syllable.
 */
export function segmentGraphemes(text: string): string[] {
  if (!text) return [];

  const segmenter = getGraphemeSegmenter();
  if (segmenter) {
    const rawSegments = Array.from(segmenter.segment(text), (part) => part.segment);
    return mergeSplitTeluguConjuncts(rawSegments);
  }

  return text.match(FALLBACK_GRAPHEME_RE) ?? [];
}

/**
 * Counts user-perceived graphemes / Telugu aksharas in `text`.
 */
export function countGraphemes(text: string): number {
  return segmentGraphemes(text).length;
}
