import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  BIBLE_BOOKS,
  clearBibleCache,
  findBookByCode,
  getBibleCacheSize,
  getCuratedVersesForTemplate,
  loadBookChapterVerses,
  loadBookData,
  loadCuratedVerses,
  parseVerseReference,
  resolveVerseReference,
  searchBookMatches,
} from '../src/lib/bible';
import type { BibleBookData, BibleBookMeta, TemplateId } from '../src/types/poster';

interface NodeFs {
  existsSync(path: string): boolean;
  readFileSync(path: string): Uint8Array;
  readFileSync(path: string, encoding: 'utf8'): string;
  readdirSync(path: string): string[];
}

interface NodePath {
  resolve(...segments: string[]): string;
  join(...segments: string[]): string;
}

interface NodeZlib {
  brotliDecompressSync(data: Uint8Array): Uint8Array;
}

async function importBuiltin<T>(specifier: string): Promise<T> {
  return (await import(/* @vite-ignore */ specifier)) as T;
}

async function publicPath(relPath: string): Promise<string> {
  const nodePath = await importBuiltin<NodePath>('node:path');
  const proc = (globalThis as unknown as { process: { cwd(): string } }).process;
  return nodePath.resolve(proc.cwd(), 'public', relPath.replace(/^\/+/, ''));
}

const WOFF2_KNOWN_TAGS = [
  'cmap', 'head', 'hhea', 'hmtx', 'maxp', 'name', 'OS/2', 'post',
  'cvt ', 'fpgm', 'glyf', 'loca', 'prep', 'CFF ', 'VORG', 'EBDT',
  'EBLC', 'gasp', 'hdmx', 'kern', 'LTSH', 'PCLT', 'VDMX', 'vhea',
  'vmtx', 'BASE', 'GDEF', 'GPOS', 'GSUB', 'EBSC', 'JSTF', 'MATH',
  'CBDT', 'CBLC', 'COLR', 'CPAL', 'SVG ', 'sbix', 'acnt', 'avar',
  'bdat', 'bloc', 'bsln', 'cvar', 'fdsc', 'feat', 'fmtx', 'fvar',
  'gvar', 'hsty', 'just', 'lcar', 'mort', 'morx', 'opbd', 'prop',
  'trak', 'Zapf', 'Silf', 'Glat', 'Gloc', 'Feat', 'Sill',
];

function readUIntBase128(bytes: Uint8Array, offset: number): { value: number; nextOffset: number } {
  let accum = 0;
  for (let i = 0; i < 5; i += 1) {
    const byte = bytes[offset + i];
    if (byte === undefined) throw new Error('Unexpected EOF reading UIntBase128');
    if (i === 0 && byte === 0x80) throw new Error('Invalid leading zero in UIntBase128');
    accum = (accum << 7) | (byte & 0x7f);
    if ((byte & 0x80) === 0) {
      return { value: accum >>> 0, nextOffset: offset + i + 1 };
    }
  }
  throw new Error('UIntBase128 exceeded 5 bytes');
}

function readAscii(bytes: Uint8Array, start: number, len: number): string {
  return String.fromCharCode(...bytes.subarray(start, start + len));
}

function parseCmapSubtable(
  view: DataView,
  subOffset: number,
  out: Set<number>
): void {
  const format = view.getUint16(subOffset, false);
  if (format === 4) {
    const segCountX2 = view.getUint16(subOffset + 6, false);
    const segCount = segCountX2 / 2;
    const endCodeBase = subOffset + 14;
    const startCodeBase = endCodeBase + segCountX2 + 2;
    const idDeltaBase = startCodeBase + segCountX2;
    const idRangeOffsetBase = idDeltaBase + segCountX2;

    for (let i = 0; i < segCount; i += 1) {
      const endCode = view.getUint16(endCodeBase + i * 2, false);
      const startCode = view.getUint16(startCodeBase + i * 2, false);
      if (startCode === 0xffff && endCode === 0xffff) continue;
      const idDelta = view.getInt16(idDeltaBase + i * 2, false);
      const idRangeOffsetPos = idRangeOffsetBase + i * 2;
      const idRangeOffset = view.getUint16(idRangeOffsetPos, false);

      for (let cp = startCode; cp <= endCode; cp += 1) {
        let glyphId = 0;
        if (idRangeOffset === 0) {
          glyphId = (cp + idDelta) & 0xffff;
        } else {
          const glyphOffset = idRangeOffsetPos + idRangeOffset + (cp - startCode) * 2;
          if (glyphOffset + 2 <= view.byteLength) {
            glyphId = view.getUint16(glyphOffset, false);
            if (glyphId !== 0) glyphId = (glyphId + idDelta) & 0xffff;
          }
        }
        if (glyphId !== 0) out.add(cp);
      }
    }
  } else if (format === 12) {
    const numGroups = view.getUint32(subOffset + 12, false);
    let pos = subOffset + 16;
    for (let i = 0; i < numGroups; i += 1) {
      const startCode = view.getUint32(pos, false);
      const endCode = view.getUint32(pos + 4, false);
      const startGlyphId = view.getUint32(pos + 8, false);
      pos += 12;
      if (endCode - startCode > 0x20000) continue;
      for (let cp = startCode; cp <= endCode; cp += 1) {
        if (startGlyphId + (cp - startCode) !== 0) out.add(cp);
      }
    }
  }
}

async function extractWoff2Codepoints(bytes: Uint8Array): Promise<Set<number>> {
  const zlib = await importBuiltin<NodeZlib>('node:zlib');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const magic = readAscii(bytes, 0, 4);
  expect(magic).toBe('wOF2');

  const numTables = view.getUint16(12, false);
  const totalCompressedSize = view.getUint32(20, false);

  let offset = 48;
  let streamCursor = 0;
  let cmapEntry: { start: number; length: number } | null = null;

  for (let i = 0; i < numTables; i += 1) {
    const flags = bytes[offset];
    offset += 1;
    const tagIndex = flags & 0x3f;
    const transformVersion = (flags >> 6) & 0x03;

    let tag: string;
    if (tagIndex === 63) {
      tag = readAscii(bytes, offset, 4);
      offset += 4;
    } else {
      tag = WOFF2_KNOWN_TAGS[tagIndex];
    }

    const orig = readUIntBase128(bytes, offset);
    offset = orig.nextOffset;

    const isTransformed =
      tag === 'glyf' || tag === 'loca'
        ? transformVersion !== 3
        : transformVersion !== 0;

    let streamLen = orig.value;
    if (isTransformed) {
      const tx = readUIntBase128(bytes, offset);
      offset = tx.nextOffset;
      streamLen = tx.value;
    }

    if (tag === 'cmap') {
      cmapEntry = { start: streamCursor, length: streamLen };
    }
    streamCursor += streamLen;
  }

  expect(cmapEntry).not.toBeNull();
  const compressed = bytes.subarray(offset, offset + totalCompressedSize);
  const decompressed = zlib.brotliDecompressSync(compressed);
  const cmapSlice = decompressed.subarray(
    cmapEntry!.start,
    cmapEntry!.start + cmapEntry!.length
  );
  const cmapView = new DataView(
    cmapSlice.buffer,
    cmapSlice.byteOffset,
    cmapSlice.byteLength
  );

  const subtableCount = cmapView.getUint16(2, false);
  const codepoints = new Set<number>();

  for (let i = 0; i < subtableCount; i += 1) {
    const recOffset = 4 + i * 8;
    const platformID = cmapView.getUint16(recOffset, false);
    const encodingID = cmapView.getUint16(recOffset + 2, false);
    const subOffset = cmapView.getUint32(recOffset + 4, false);
    if (platformID === 0 || (platformID === 3 && (encodingID === 1 || encodingID === 10))) {
      parseCmapSubtable(cmapView, subOffset, codepoints);
    }
  }
  return codepoints;
}

describe('Telugu Church Poster Studio — Data & Font Layer', () => {
  beforeEach(() => {
    clearBibleCache();
    vi.restoreAllMocks();
  });

  describe('Book metadata, phonetic aliases & reference parser', () => {
    it('contains all 66 canonical books with NFC Telugu names', () => {
      expect(BIBLE_BOOKS).toHaveLength(66);
      expect(BIBLE_BOOKS.filter((b) => b.testament === 'OT')).toHaveLength(39);
      expect(BIBLE_BOOKS.filter((b) => b.testament === 'NT')).toHaveLength(27);
      for (const book of BIBLE_BOOKS) {
        expect(book.nameTe).toBe(book.nameTe.normalize('NFC'));
        expect(book.phoneticAliases.length).toBeGreaterThan(0);
        expect(book.chapters).toBeGreaterThanOrEqual(1);
      }
    });

    it('matches Telugu script, English names, and phonetic Tenglish aliases', () => {
      expect(searchBookMatches('yohanu 3:16')[0]?.code).toBe('43-JHN');
      expect(searchBookMatches('keerthana 23')[0]?.code).toBe('19-PSA');
      expect(searchBookMatches('matthayi 11:28')[0]?.code).toBe('40-MAT');
      expect(searchBookMatches('1 కొరింథీయులకు 13:4')[0]?.code).toBe('46-1CO');
      expect(searchBookMatches('కీర్తన 23:1')[0]?.code).toBe('19-PSA');
      expect(searchBookMatches('prakatana')[0]?.code).toBe('66-REV');
      expect(findBookByCode('JHN')?.code).toBe('43-JHN');
      expect(findBookByCode('43-JHN')?.nameTe).toBe('యోహాను');
    });

    it('parses verse references in Tenglish, English, and Telugu cleanly', () => {
      const john = parseVerseReference('yohanu 3:16');
      expect(john?.book.code).toBe('43-JHN');
      expect(john?.chapter).toBe(3);
      expect(john?.verseStart).toBe(16);
      expect(john?.verseRange).toBe('16');

      const psalm = parseVerseReference('keerthana 23');
      expect(psalm?.book.code).toBe('19-PSA');
      expect(psalm?.chapter).toBe(23);
      expect(psalm?.verseStart).toBeUndefined();

      const enJohn = parseVerseReference('John 3:16');
      expect(enJohn?.book.code).toBe('43-JHN');
      expect(enJohn?.chapter).toBe(3);
      expect(enJohn?.verseStart).toBe(16);

      const tePsalm = parseVerseReference('కీర్తన 23:1');
      expect(tePsalm?.book.code).toBe('19-PSA');
      expect(tePsalm?.chapter).toBe(23);
      expect(tePsalm?.verseStart).toBe(1);

      const teCor = parseVerseReference('1 కొరింథీయులకు 13:4');
      expect(teCor?.book.code).toBe('46-1CO');
      expect(teCor?.chapter).toBe(13);
      expect(teCor?.verseStart).toBe(4);

      const rangeRef = parseVerseReference('Numbers 6:24-26');
      expect(rangeRef?.book.code).toBe('04-NUM');
      expect(rangeRef?.verseRange).toBe('24-26');

      expect(parseVerseReference('yohanu 99:1')).toBeNull();
      expect(parseVerseReference('')).toBeNull();
    });
  });

  describe('Self-hosted WOFF2 Telugu fonts & PWA assets', () => {
    it('verifies all 7 self-hosted WOFF2 fonts contain full Telugu & Latin glyphs', async () => {
      const fs = await importBuiltin<NodeFs>('node:fs');
      const expectedFonts = [
        'AnekTelugu-Regular.woff2',
        'AnekTelugu-Bold.woff2',
        'NotoSansTelugu-Regular.woff2',
        'NotoSansTelugu-Bold.woff2',
        'Ramabhadra-Regular.woff2',
        'Mandali-Regular.woff2',
        'Peddana-Regular.woff2',
      ];
      const requiredTelugu = [0x0c05, 0x0c15, 0x0c4d, 0x0c36, 0x0c30];
      const requiredLatin = [0x0041, 0x0061, 0x0030];

      for (const file of expectedFonts) {
        const fontFile = await publicPath(`fonts/${file}`);
        expect(fs.existsSync(fontFile), `Missing font ${file}`).toBe(true);
        const bytes = fs.readFileSync(fontFile);
        expect(bytes.byteLength).toBeGreaterThan(15_000);
        const codepoints = await extractWoff2Codepoints(bytes);

        for (const cp of requiredTelugu) {
          expect(
            codepoints.has(cp),
            `${file} missing Telugu codepoint U+${cp.toString(16).toUpperCase()}`
          ).toBe(true);
        }
        for (const cp of requiredLatin) {
          expect(
            codepoints.has(cp),
            `${file} missing Latin codepoint U+${cp.toString(16).toUpperCase()}`
          ).toBe(true);
        }
      }

      expect(fs.existsSync(await publicPath('fonts/LICENSES.txt'))).toBe(true);
    });

    it('verifies PWA icons and Cloudflare Pages _headers exist', async () => {
      const fs = await importBuiltin<NodeFs>('node:fs');
      expect(fs.existsSync(await publicPath('icons/icon.svg'))).toBe(true);
      expect(fs.existsSync(await publicPath('icons/icon-192.png'))).toBe(true);
      expect(fs.existsSync(await publicPath('icons/icon-512.png'))).toBe(true);

      const headersText = fs.readFileSync(await publicPath('_headers'), 'utf8');
      expect(headersText).toContain('max-age=31536000, immutable');
      expect(headersText).toContain('max-age=86400');
      expect(headersText).toContain('no-cache');
      expect(headersText).toContain('X-Content-Type-Options: nosniff');
      expect(headersText).toContain('Referrer-Policy: strict-origin-when-cross-origin');
    });
  });

  describe('66-book IRV Telugu & English dataset integrity on disk', () => {
    it('validates books.json, 66 IRV Telugu JSONs, 66 KJV JSONs, and curated-verses.json', async () => {
      const fs = await importBuiltin<NodeFs>('node:fs');

      const booksMeta = JSON.parse(
        fs.readFileSync(await publicPath('bible/books.json'), 'utf8')
      ) as BibleBookMeta[];
      expect(booksMeta).toHaveLength(66);

      for (const meta of booksMeta) {
        const teFile = await publicPath(`bible/irv-te/${meta.code}.json`);
        const enFile = await publicPath(`bible/en-kjv/${meta.code}.json`);
        expect(fs.existsSync(teFile), `Missing IRV Telugu book ${meta.code}`).toBe(true);
        expect(fs.existsSync(enFile), `Missing English KJV book ${meta.code}`).toBe(true);

        const teData = JSON.parse(fs.readFileSync(teFile, 'utf8')) as BibleBookData;
        const enData = JSON.parse(fs.readFileSync(enFile, 'utf8')) as BibleBookData;

        expect(teData.code).toBe(meta.code);
        expect(teData.translation).toBe('IRV Telugu (2019)');
        expect(teData.license).toBe('CC BY-SA 4.0');
        expect(teData.attribution).toContain('Bridge Connectivity Solutions');

        const teChapterKeys = Object.keys(teData.chapters);
        const enChapterKeys = Object.keys(enData.chapters);
        expect(teChapterKeys.length).toBeGreaterThan(0);
        expect(enChapterKeys.length).toBeGreaterThan(0);

        const firstChTe = teData.chapters[teChapterKeys[0]];
        const firstVerseKey = Object.keys(firstChTe)[0];
        const sampleTe = firstChTe[firstVerseKey];
        expect(sampleTe.length).toBeGreaterThan(0);
        expect(sampleTe).toBe(sampleTe.normalize('NFC'));
        expect(/[\u0C00-\u0C7F]/.test(sampleTe)).toBe(true);
      }

      const curatedRaw = JSON.parse(
        fs.readFileSync(await publicPath('bible/curated-verses.json'), 'utf8')
      ) as Array<{ templateId: TemplateId; selection: { textTe: string; textEn: string; source: string } }>;
      expect(curatedRaw.length).toBeGreaterThanOrEqual(25);

      const templates: TemplateId[] = [
        'sunday-worship',
        'fasting-prayer',
        'all-night-prayer',
        'house-dedication',
        'revival-gospel',
        'vbs-announcement',
        'birthday-blessing',
        'condolence-memorial',
        'sermon-takeaway',
      ];
      for (const tpl of templates) {
        const matches = curatedRaw.filter((c) => c.templateId === tpl);
        expect(matches.length, `No curated verses for template ${tpl}`).toBeGreaterThanOrEqual(2);
        for (const m of matches) {
          expect(m.selection.source).toBe('irv-te');
          expect(m.selection.textTe).toBe(m.selection.textTe.normalize('NFC'));
          expect(/[\u0C00-\u0C7F]/.test(m.selection.textTe)).toBe(true);
          expect(m.selection.textEn.length).toBeGreaterThan(5);
        }
      }
    });
  });

  describe('bibleLoader lazy loading and in-memory caching', () => {
    it('lazy-loads per-book JSON from local files and caches repeat lookups', async () => {
      const fs = await importBuiltin<NodeFs>('node:fs');

      const fetchSpy = vi.fn(async (input: RequestInfo | URL): Promise<Response> => {
        const urlStr = typeof input === 'string' ? input : input.toString();
        const filePath = await publicPath(urlStr);
        if (!fs.existsSync(filePath)) {
          return new Response('Not Found', { status: 404 });
        }
        const body = fs.readFileSync(filePath, 'utf8');
        return new Response(body, {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      });
      vi.stubGlobal('fetch', fetchSpy);

      // First load triggers fetch for IRV Telugu John + English KJV John
      const verses = await loadBookChapterVerses('43-JHN', 3, true);
      expect(verses.length).toBeGreaterThan(20);
      const john316 = verses.find((v) => v.verse === 16);
      expect(john316).toBeDefined();
      expect(john316?.referenceTe).toBe('యోహాను 3:16');
      expect(john316?.referenceEn).toBe('John 3:16');
      expect(/[\u0C00-\u0C7F]/.test(john316!.textTe)).toBe(true);
      expect(john316!.textEn.toLowerCase()).toContain('loved the world');
      expect(fetchSpy).toHaveBeenCalledTimes(2);
      expect(getBibleCacheSize()).toBe(2);

      // Repeat call hits in-memory cache with zero new fetch calls
      const resolved = await resolveVerseReference('yohanu 3:16');
      expect(resolved?.referenceTe).toBe('యోహాను 3:16');
      expect(resolved?.source).toBe('irv-te');
      expect(fetchSpy).toHaveBeenCalledTimes(2);

      // Concurrent requests for the same uncached book share one inflight fetch
      const [a, b] = await Promise.all([
        loadBookData('19-PSA', 'irv-te'),
        loadBookData('19-PSA', 'irv-te'),
      ]);
      expect(a).toBe(b);
      expect(fetchSpy).toHaveBeenCalledTimes(3);

      // Curated presets loader filters by template
      const curated = await loadCuratedVerses();
      expect(curated.length).toBeGreaterThanOrEqual(25);
      const worshipVerses = await getCuratedVersesForTemplate('sunday-worship');
      expect(worshipVerses.length).toBeGreaterThanOrEqual(2);
      expect(worshipVerses.every((v) => v.templateId === 'sunday-worship')).toBe(true);
    });

    it('enforces LRU cache limit (16 entries), preserves ZWJ/ZWNJ, and joins verse ranges', async () => {
      const zwjSample = 'దేవుని\u200dప్రేమ దేవుని\u200cకృప'.normalize('NFC');
      const fetchSpy = vi.fn(async (input: RequestInfo | URL): Promise<Response> => {
        const urlStr = typeof input === 'string' ? input : input.toString();
        const codeMatch = urlStr.match(/\/([^/]+)\.json$/);
        const code = codeMatch?.[1] ?? '01-GEN';
        const isTe = urlStr.includes('/irv-te/');
        const payload: BibleBookData = {
          code,
          translation: isTe ? 'IRV Telugu (2019)' : 'King James Version (KJV)',
          license: isTe ? 'CC BY-SA 4.0' : 'Public Domain',
          attribution: 'Test fixture',
          chapters: {
            '1': {
              '1': isTe ? zwjSample : 'First verse.',
              '2': isTe ? 'రెండవ వచనం.' : 'Second verse.',
            },
          },
        };
        return new Response(JSON.stringify(payload), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      });
      vi.stubGlobal('fetch', fetchSpy);

      const range = await resolveVerseReference('aadikandamu 1:1-2', true);
      expect(range).not.toBeNull();
      expect(range?.referenceTe).toBe('ఆదికాండము 1:1-2');
      expect(range?.referenceEn).toBe('Genesis 1:1-2');
      expect(range?.textTe).toContain('\u200d');
      expect(range?.textTe).toContain('\u200c');
      expect(range?.textEn).toBe('First verse. Second verse.');

      // Load 18 distinct books to verify LRU eviction keeps cache bounded at 16
      for (const book of BIBLE_BOOKS.slice(0, 18)) {
        await loadBookData(book.code, 'irv-te');
      }
      expect(getBibleCacheSize()).toBe(16);
    });
  });
});
