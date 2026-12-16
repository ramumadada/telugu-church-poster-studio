import type { FontPairId } from '../../types/poster';
import { normalizeTeluguNFC } from '../telugu/unicode';
import { getFontPair } from './themes';

const TELUGU_CODEPOINT_REGEX = /[\u0C00-\u0C7F]/;
const TELUGU_VIRAMA = '\u0C4D';
const TELUGU_CONSONANT_OR_SIGN_REGEX = /^[\u0C15-\u0C39\u0C58-\u0C5A\u200D]/;

export const TELUGU_FONT_PROBE_TEXT =
  'ఆదివారం ఆరాధన క్ష శ్రీ త్ర జ్ఞ ప్ర స్త్రీ దైవజనులు';

const TELUGU_CAPABLE_FAMILIES = [
  'Ramabhadra',
  'Anek Telugu',
  'Noto Sans Telugu',
  'Mandali',
  'Peddana',
];

export interface CanvasMeasureContext {
  font: string;
  measureText(text: string): { width: number };
}

export interface FitTextBlockOptions {
  text: string;
  fontFamily: string;
  fontWeight?: number | string;
  maxWidth: number;
  maxLines: number;
  startFontSize: number;
  minFontSize: number;
  stepPx?: number;
  lineHeightMultiplier?: number;
  role?: 'headline' | 'verse' | 'detail' | 'caption';
}

export interface FittedTextBlock {
  lines: string[];
  fontSize: number;
  lineHeight: number;
  totalHeight: number;
  fontString: string;
  truncated: boolean;
}

/**
 * Returns true if the string contains any Unicode Telugu character (U+0C00–U+0C7F).
 */
export function containsTelugu(text: string): boolean {
  return TELUGU_CODEPOINT_REGEX.test(text);
}

/**
 * Normalizes poster strings to canonical Unicode NFC while preserving ZWJ (\u200D) and ZWNJ (\u200C)
 * and stripping invisible stray control characters such as zero-width spaces or BOM.
 */
export function normalizePosterText(text: string): string {
  if (!text) return '';
  return normalizeTeluguNFC(text.replace(/\r\n?/g, '\n'));
}

/**
 * Wraps verse prose in balanced outer quotation marks only when internal typographic quotes
 * are absent, preventing doubled (““ or ””) or mismatched quotation marks on flyers.
 */
export function formatVerseDisplayText(
  text: string,
  openQuote = '“',
  closeQuote = '”',
): string {
  let cleaned = normalizePosterText(text).trim();
  if (!cleaned) return '';

  if (cleaned.endsWith('”') && !cleaned.includes('“')) {
    cleaned = cleaned.slice(0, -1).trim();
  } else if (cleaned.startsWith('“') && !cleaned.includes('”')) {
    cleaned = cleaned.slice(1).trim();
  }

  if (/[“”"]/.test(cleaned)) {
    return cleaned;
  }
  return `${openQuote}${cleaned}${closeQuote}`;
}

/**
 * Segments text into user-perceived akshara/grapheme clusters via Intl.Segmenter,
 * with a defensive Telugu Virama (U+0C4D) conjunct guard for older browser ICU engines.
 */
export function segmentGraphemes(text: string): string[] {
  const normalized = normalizePosterText(text);
  if (!normalized) return [];

  let rawSegments: string[];
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    rawSegments = Array.from(segmenter.segment(normalized), (entry) => entry.segment);
  } else {
    rawSegments = Array.from(normalized);
  }

  // Defensive conjunct merge: if an older ICU splits after Virama (్), keep akshara intact
  const merged: string[] = [];
  for (const segment of rawSegments) {
    const prev = merged[merged.length - 1];
    if (
      prev &&
      (prev.endsWith(TELUGU_VIRAMA) || prev.endsWith(`${TELUGU_VIRAMA}\u200D`)) &&
      TELUGU_CONSONANT_OR_SIGN_REGEX.test(segment)
    ) {
      merged[merged.length - 1] = prev + segment;
    } else {
      merged.push(segment);
    }
  }

  return merged;
}

/**
 * Guarantees Telugu-capable font families (including Noto Sans Telugu fallback) are present
 * in a Canvas font stack whenever Telugu codepoints appear.
 */
export function ensureTeluguFontFallback(fontFamily: string, text: string): string {
  if (!containsTelugu(text)) {
    return fontFamily;
  }

  const lower = fontFamily.toLowerCase();
  const hasAnyTeluguFace = TELUGU_CAPABLE_FAMILIES.some((face) =>
    lower.includes(face.toLowerCase()),
  );
  const hasNotoFallback = lower.includes('noto sans telugu');

  if (hasAnyTeluguFace && hasNotoFallback) {
    return fontFamily;
  }

  const additions = hasAnyTeluguFace
    ? ['"Noto Sans Telugu"']
    : ['"Noto Sans Telugu"', '"Anek Telugu"'];

  const parts = fontFamily
    .split(',')
    .map((p) => p.trim())
    .filter(Boolean);

  const genericIdx = parts.findIndex((p) =>
    ['sans-serif', 'serif', 'system-ui', 'monospace'].includes(p.toLowerCase()),
  );

  if (genericIdx >= 0) {
    parts.splice(genericIdx, 0, ...additions);
  } else {
    parts.push(...additions, 'sans-serif');
  }

  return parts.join(', ');
}

export function buildCanvasFont(
  weight: number | string,
  sizePx: number,
  fontFamily: string,
  sampleText = '',
): string {
  const safeSize = Math.max(10, Math.round(sizePx));
  const resolvedFamily = ensureTeluguFontFallback(fontFamily, sampleText);
  return `${weight} ${safeSize}px ${resolvedFamily}`;
}

/**
 * Preloads self-hosted Telugu display, body, verse, and fallback font faces using document.fonts.load
 * with a Telugu conjunct probe string so Canvas 2D shapes glyphs accurately.
 */
export async function ensurePosterFontsLoaded(fontPairId: FontPairId): Promise<void> {
  if (
    typeof document === 'undefined' ||
    !('fonts' in document) ||
    !document.fonts ||
    typeof document.fonts.load !== 'function'
  ) {
    return;
  }

  const pair = getFontPair(fontPairId);
  const faces = new Set<string>([
    ...pair.primaryFaces,
    'Anek Telugu',
    'Noto Sans Telugu',
  ]);

  const loadPromises: Promise<unknown>[] = [];
  for (const face of faces) {
    loadPromises.push(document.fonts.load(`400 48px "${face}"`, TELUGU_FONT_PROBE_TEXT));
    loadPromises.push(document.fonts.load(`700 48px "${face}"`, TELUGU_FONT_PROBE_TEXT));
  }

  try {
    await Promise.allSettled(loadPromises);
    if ('ready' in document.fonts && document.fonts.ready) {
      await document.fonts.ready;
    }
  } catch {
    // Gracefully continue with system fallback in restricted or mocked environments
  }
}

/**
 * Wraps text into lines within maxWidth using spaces first, and falling back to grapheme/akshara
 * boundaries via segmentGraphemes only when a single token exceeds maxWidth.
 */
export function wrapTextByGrapheme(
  ctx: CanvasMeasureContext,
  text: string,
  maxWidth: number,
): string[] {
  const normalized = normalizePosterText(text);
  if (!normalized.trim()) return [];

  const safeMaxWidth = Math.max(24, maxWidth);
  const paragraphs = normalized.split('\n');
  const allLines: string[] = [];

  for (const paragraph of paragraphs) {
    const trimmed = paragraph.trim();
    if (!trimmed) {
      if (allLines.length > 0 && allLines[allLines.length - 1] !== '') {
        allLines.push('');
      }
      continue;
    }

    const words = trimmed.split(/\s+/);
    let currentLine = '';

    for (const word of words) {
      const candidate = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(candidate).width <= safeMaxWidth) {
        currentLine = candidate;
        continue;
      }

      if (currentLine) {
        allLines.push(currentLine);
        currentLine = '';
      }

      if (ctx.measureText(word).width <= safeMaxWidth) {
        currentLine = word;
        continue;
      }

      // Single unbroken token exceeds maxWidth -> wrap cleanly on akshara/grapheme boundaries
      const graphemes = segmentGraphemes(word);
      let chunk = '';
      for (const grapheme of graphemes) {
        const nextChunk = chunk + grapheme;
        if (chunk && ctx.measureText(nextChunk).width > safeMaxWidth) {
          allLines.push(chunk);
          chunk = grapheme;
        } else {
          chunk = nextChunk;
        }
      }
      if (chunk) {
        currentLine = chunk;
      }
    }

    if (currentLine) {
      allLines.push(currentLine);
    }
  }

  while (allLines.length > 0 && allLines[allLines.length - 1] === '') {
    allLines.pop();
  }

  return allLines;
}

function ellipsizeLineToWidth(
  ctx: CanvasMeasureContext,
  line: string,
  maxWidth: number,
): string {
  const ellipsis = '…';
  const graphemes = segmentGraphemes(line.trimEnd());
  if (graphemes.length === 0) return ellipsis;

  while (graphemes.length > 1) {
    const candidate = `${graphemes.join('').trimEnd()}${ellipsis}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      return candidate;
    }
    graphemes.pop();
  }

  return `${graphemes[0]}${ellipsis}`;
}

function getEffectiveMinFontSize(
  role: FitTextBlockOptions['role'],
  requestedMin: number,
): number {
  switch (role) {
    case 'headline':
      return Math.max(requestedMin, 68);
    case 'verse':
    case 'detail':
      return Math.max(requestedMin, 32);
    default:
      return Math.max(requestedMin, 14);
  }
}

/**
 * Dynamically fits text within maxWidth & maxLines while enforcing readable Telugu minimums
 * (>=68px for main headlines, >=32px for verses/details on 1080px canvas).
 */
export function fitTextBlock(
  ctx: CanvasMeasureContext,
  options: FitTextBlockOptions,
): FittedTextBlock {
  const normalized = normalizePosterText(options.text).trim();
  const weight = options.fontWeight ?? 700;
  const lineHeightMultiplier = options.lineHeightMultiplier ?? 1.24;
  const stepPx = Math.max(1, options.stepPx ?? 4);
  const minFontSize = getEffectiveMinFontSize(options.role, options.minFontSize);
  const startFontSize = Math.max(options.startFontSize, minFontSize);

  if (!normalized) {
    const fontString = buildCanvasFont(weight, startFontSize, options.fontFamily, normalized);
    const lineHeight = Math.round(startFontSize * lineHeightMultiplier);
    return {
      lines: [],
      fontSize: startFontSize,
      lineHeight,
      totalHeight: 0,
      fontString,
      truncated: false,
    };
  }

  let bestLines: string[] = [];
  let bestSize = minFontSize;
  let bestFontString = buildCanvasFont(weight, minFontSize, options.fontFamily, normalized);

  for (let size = startFontSize; size >= minFontSize; size -= stepPx) {
    const fontString = buildCanvasFont(weight, size, options.fontFamily, normalized);
    ctx.font = fontString;
    const lines = wrapTextByGrapheme(ctx, normalized, options.maxWidth);
    if (lines.length <= options.maxLines) {
      const lineHeight = Math.round(size * lineHeightMultiplier);
      return {
        lines,
        fontSize: size,
        lineHeight,
        totalHeight: lines.length * lineHeight,
        fontString,
        truncated: false,
      };
    }
    bestLines = lines;
    bestSize = size;
    bestFontString = fontString;
  }

  // Ensure exact minFontSize was tested if startFontSize - minFontSize wasn't divisible by stepPx
  if (bestSize !== minFontSize) {
    bestSize = minFontSize;
    bestFontString = buildCanvasFont(weight, minFontSize, options.fontFamily, normalized);
    ctx.font = bestFontString;
    bestLines = wrapTextByGrapheme(ctx, normalized, options.maxWidth);
    if (bestLines.length <= options.maxLines) {
      const lineHeight = Math.round(bestSize * lineHeightMultiplier);
      return {
        lines: bestLines,
        fontSize: bestSize,
        lineHeight,
        totalHeight: bestLines.length * lineHeight,
        fontString: bestFontString,
        truncated: false,
      };
    }
  }

  ctx.font = bestFontString;
  const clampedLines = bestLines.slice(0, Math.max(1, options.maxLines));
  clampedLines[clampedLines.length - 1] = ellipsizeLineToWidth(
    ctx,
    clampedLines[clampedLines.length - 1],
    options.maxWidth,
  );
  const lineHeight = Math.round(bestSize * lineHeightMultiplier);

  return {
    lines: clampedLines,
    fontSize: bestSize,
    lineHeight,
    totalHeight: clampedLines.length * lineHeight,
    fontString: bestFontString,
    truncated: true,
  };
}
