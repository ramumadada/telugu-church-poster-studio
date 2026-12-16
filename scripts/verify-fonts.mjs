import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FONTS_DIR = path.resolve(__dirname, '..', 'public', 'fonts');

export const EXPECTED_FONTS = [
  'AnekTelugu-Regular.woff2',
  'AnekTelugu-Bold.woff2',
  'NotoSansTelugu-Regular.woff2',
  'NotoSansTelugu-Bold.woff2',
  'Ramabhadra-Regular.woff2',
  'Mandali-Regular.woff2',
  'Peddana-Regular.woff2',
];

export const REQUIRED_TELUGU_CODEPOINTS = [
  { cp: 0x0c05, label: 'అ (U+0C05)' },
  { cp: 0x0c15, label: 'క (U+0C15)' },
  { cp: 0x0c4d, label: '్ virama (U+0C4D)' },
  { cp: 0x0c36, label: 'శ (U+0C36)' },
  { cp: 0x0c30, label: 'ర (U+0C30)' },
];

export const REQUIRED_LATIN_CODEPOINTS = [
  { cp: 0x0041, label: 'A (U+0041)' },
  { cp: 0x0061, label: 'a (U+0061)' },
  { cp: 0x0030, label: '0 (U+0030)' },
];

// W3C WOFF 2.0 Known Table Tags (Table 1 of WOFF2 spec)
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

function readUIntBase128(buf, offset) {
  let accum = 0;
  for (let i = 0; i < 5; i += 1) {
    if (offset + i >= buf.length) {
      throw new Error('Unexpected EOF reading UIntBase128');
    }
    const byte = buf[offset + i];
    if (i === 0 && byte === 0x80) {
      throw new Error('Invalid leading zero in UIntBase128');
    }
    if ((accum & 0xfe000000) !== 0) {
      throw new Error('UIntBase128 overflow');
    }
    accum = (accum << 7) | (byte & 0x7f);
    if ((byte & 0x80) === 0) {
      return { value: accum >>> 0, nextOffset: offset + i + 1 };
    }
  }
  throw new Error('UIntBase128 exceeded 5 bytes');
}

function parseCmapSubtable(buf, subOffset) {
  const format = buf.readUInt16BE(subOffset);
  const mapped = new Set();

  if (format === 4) {
    const segCountX2 = buf.readUInt16BE(subOffset + 6);
    const segCount = segCountX2 / 2;
    const endCodeBase = subOffset + 14;
    const startCodeBase = endCodeBase + segCountX2 + 2;
    const idDeltaBase = startCodeBase + segCountX2;
    const idRangeOffsetBase = idDeltaBase + segCountX2;

    for (let i = 0; i < segCount; i += 1) {
      const endCode = buf.readUInt16BE(endCodeBase + i * 2);
      const startCode = buf.readUInt16BE(startCodeBase + i * 2);
      if (startCode === 0xffff && endCode === 0xffff) continue;
      const idDelta = buf.readInt16BE(idDeltaBase + i * 2);
      const idRangeOffsetPos = idRangeOffsetBase + i * 2;
      const idRangeOffset = buf.readUInt16BE(idRangeOffsetPos);

      for (let cp = startCode; cp <= endCode; cp += 1) {
        let glyphId = 0;
        if (idRangeOffset === 0) {
          glyphId = (cp + idDelta) & 0xffff;
        } else {
          const glyphOffset = idRangeOffsetPos + idRangeOffset + (cp - startCode) * 2;
          if (glyphOffset + 2 <= buf.length) {
            glyphId = buf.readUInt16BE(glyphOffset);
            if (glyphId !== 0) {
              glyphId = (glyphId + idDelta) & 0xffff;
            }
          }
        }
        if (glyphId !== 0) {
          mapped.add(cp);
        }
      }
    }
    return mapped;
  }

  if (format === 12) {
    const numGroups = buf.readUInt32BE(subOffset + 12);
    let pos = subOffset + 16;
    for (let i = 0; i < numGroups; i += 1) {
      const startCharCode = buf.readUInt32BE(pos);
      const endCharCode = buf.readUInt32BE(pos + 4);
      const startGlyphId = buf.readUInt32BE(pos + 8);
      pos += 12;
      if (endCharCode - startCharCode > 0x20000) continue;
      for (let cp = startCharCode; cp <= endCharCode; cp += 1) {
        const glyphId = startGlyphId + (cp - startCharCode);
        if (glyphId !== 0) {
          mapped.add(cp);
        }
      }
    }
    return mapped;
  }

  return mapped;
}

export function inspectWoff2Buffer(buf) {
  if (buf.length < 48) {
    throw new Error(`File too small (${buf.length} bytes)`);
  }
  const magic = buf.subarray(0, 4).toString('ascii');
  if (magic !== 'wOF2') {
    throw new Error(`Invalid WOFF2 magic header: ${JSON.stringify(magic)}`);
  }

  const totalLength = buf.readUInt32BE(8);
  const numTables = buf.readUInt16BE(12);
  const totalCompressedSize = buf.readUInt32BE(20);

  if (totalLength !== buf.length) {
    throw new Error(`Header length ${totalLength} !== actual file length ${buf.length}`);
  }

  let offset = 48;
  let streamCursor = 0;
  let cmapStreamEntry = null;

  for (let i = 0; i < numTables; i += 1) {
    const flags = buf[offset];
    offset += 1;
    const tagIndex = flags & 0x3f;
    const transformVersion = (flags >> 6) & 0x03;

    let tag;
    if (tagIndex === 63) {
      tag = buf.subarray(offset, offset + 4).toString('ascii');
      offset += 4;
    } else {
      tag = WOFF2_KNOWN_TAGS[tagIndex];
    }

    const orig = readUIntBase128(buf, offset);
    offset = orig.nextOffset;

    const isTransformed =
      tag === 'glyf' || tag === 'loca'
        ? transformVersion !== 3
        : transformVersion !== 0;

    let streamLen = orig.value;
    if (isTransformed) {
      const tx = readUIntBase128(buf, offset);
      offset = tx.nextOffset;
      streamLen = tx.value;
    }

    if (tag === 'cmap') {
      if (isTransformed) {
        throw new Error('Unexpected transformed cmap table in WOFF2');
      }
      cmapStreamEntry = { start: streamCursor, length: streamLen };
    }
    streamCursor += streamLen;
  }

  if (!cmapStreamEntry) {
    throw new Error('No cmap table found in WOFF2 directory');
  }

  if (offset + totalCompressedSize > buf.length) {
    throw new Error('Compressed stream extends past EOF');
  }

  const compressed = buf.subarray(offset, offset + totalCompressedSize);
  const decompressed = zlib.brotliDecompressSync(compressed);
  const cmapBuf = decompressed.subarray(
    cmapStreamEntry.start,
    cmapStreamEntry.start + cmapStreamEntry.length
  );

  const cmapSubtableCount = cmapBuf.readUInt16BE(2);
  const codepoints = new Set();

  for (let i = 0; i < cmapSubtableCount; i += 1) {
    const recOffset = 4 + i * 8;
    const platformID = cmapBuf.readUInt16BE(recOffset);
    const encodingID = cmapBuf.readUInt16BE(recOffset + 2);
    const subOffset = cmapBuf.readUInt32BE(recOffset + 4);

    const isUnicode =
      platformID === 0 || (platformID === 3 && (encodingID === 1 || encodingID === 10));
    if (!isUnicode) continue;

    for (const cp of parseCmapSubtable(cmapBuf, subOffset)) {
      codepoints.add(cp);
    }
  }

  let teluguCount = 0;
  for (let cp = 0x0c00; cp <= 0x0c7f; cp += 1) {
    if (codepoints.has(cp)) teluguCount += 1;
  }

  const missingTelugu = REQUIRED_TELUGU_CODEPOINTS.filter((item) => !codepoints.has(item.cp));
  const missingLatin = REQUIRED_LATIN_CODEPOINTS.filter((item) => !codepoints.has(item.cp));

  return {
    byteSize: buf.length,
    numTables,
    totalGlyphCodepoints: codepoints.size,
    teluguCount,
    missingTelugu,
    missingLatin,
    hasRequiredTelugu: missingTelugu.length === 0,
    hasRequiredLatin: missingLatin.length === 0,
  };
}

export function verifyAllFonts(fontsDir = FONTS_DIR) {
  const results = [];
  let hasError = false;

  for (const filename of EXPECTED_FONTS) {
    const fullPath = path.join(fontsDir, filename);
    if (!fs.existsSync(fullPath)) {
      hasError = true;
      results.push({ filename, ok: false, error: 'File missing' });
      continue;
    }

    const buf = fs.readFileSync(fullPath);
    if (buf.length < 15_000) {
      hasError = true;
      results.push({
        filename,
        ok: false,
        byteSize: buf.length,
        error: `Suspiciously small WOFF2 (${buf.length} bytes) — likely subsetted`,
      });
      continue;
    }

    try {
      const info = inspectWoff2Buffer(buf);
      const ok = info.hasRequiredTelugu && info.hasRequiredLatin && info.teluguCount >= 70;
      if (!ok) hasError = true;
      results.push({ filename, ok, ...info });
    } catch (err) {
      hasError = true;
      results.push({
        filename,
        ok: false,
        byteSize: buf.length,
        error: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return { ok: !hasError, results };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { ok, results } = verifyAllFonts();
  for (const r of results) {
    if (r.ok) {
      console.log(
        `[PASS] ${r.filename} (${r.byteSize} bytes, ${r.teluguCount} Telugu codepoints, ${r.totalGlyphCodepoints} total codepoints)`
      );
    } else {
      console.error(`[FAIL] ${r.filename}: ${r.error || 'Missing required Telugu/Latin glyphs'}`);
      if (r.missingTelugu?.length) {
        console.error(`       Missing Telugu: ${r.missingTelugu.map((m) => m.label).join(', ')}`);
      }
      if (r.missingLatin?.length) {
        console.error(`       Missing Latin: ${r.missingLatin.map((m) => m.label).join(', ')}`);
      }
    }
  }
  if (!ok) process.exit(1);
}
