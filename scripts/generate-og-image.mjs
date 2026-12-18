import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');
const PUBLIC_DIR = path.join(ROOT_DIR, 'public');
const OUTPUT_PNG = path.join(PUBLIC_DIR, 'og-poster-studio.png');

const TARGET_WIDTH = 1200;
const TARGET_HEIGHT = 630;
const MIN_BYTES = 15_000;
const MAX_BYTES = 500_000;

/**
 * Resolves an installed Chromium or Microsoft Edge executable for crisp Telugu text shaping.
 */
function findHeadlessBrowser() {
  const envPath = process.env.OG_BROWSER_PATH;
  if (envPath && fs.existsSync(envPath)) {
    return envPath;
  }

  const staticCandidates = [
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  ];

  for (const candidate of staticCandidates) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  const localAppData = process.env.LOCALAPPDATA || '';
  const playwrightRoot = path.join(localAppData, 'ms-playwright');
  if (localAppData && fs.existsSync(playwrightRoot)) {
    const entries = fs.readdirSync(playwrightRoot, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory() || !entry.name.startsWith('chromium')) continue;
      const win64 = path.join(playwrightRoot, entry.name, 'chrome-win64', 'chrome.exe');
      const win = path.join(playwrightRoot, entry.name, 'chrome-win', 'chrome.exe');
      if (fs.existsSync(win64)) return win64;
      if (fs.existsSync(win)) return win;
    }
  }

  throw new Error(
    'No Chromium or Edge binary found. Set OG_BROWSER_PATH to a Chrome/Edge executable.',
  );
}

function fileToBase64DataUri(filePath, mimeType) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Required asset not found: ${filePath}`);
  }
  const bytes = fs.readFileSync(filePath);
  return `data:${mimeType};base64,${bytes.toString('base64')}`;
}

function buildOgHtml() {
  const ramabhadraUri = fileToBase64DataUri(
    path.join(PUBLIC_DIR, 'fonts', 'Ramabhadra-Regular.woff2'),
    'font/woff2',
  );
  const anekBoldUri = fileToBase64DataUri(
    path.join(PUBLIC_DIR, 'fonts', 'AnekTelugu-Bold.woff2'),
    'font/woff2',
  );
  const anekRegularUri = fileToBase64DataUri(
    path.join(PUBLIC_DIR, 'fonts', 'AnekTelugu-Regular.woff2'),
    'font/woff2',
  );
  const iconUri = fileToBase64DataUri(
    path.join(PUBLIC_DIR, 'icons', 'icon.svg'),
    'image/svg+xml',
  );

  return `<!doctype html>
<html lang="te">
<head>
  <meta charset="UTF-8" />
  <style>
    @font-face {
      font-family: "Ramabhadra";
      src: url("${ramabhadraUri}") format("woff2");
      font-weight: 400 700;
      font-style: normal;
    }
    @font-face {
      font-family: "Anek Telugu";
      src: url("${anekRegularUri}") format("woff2");
      font-weight: 400;
      font-style: normal;
    }
    @font-face {
      font-family: "Anek Telugu";
      src: url("${anekBoldUri}") format("woff2");
      font-weight: 700;
      font-style: normal;
    }

    * {
      box-sizing: border-box;
      margin: 0;
      padding: 0;
    }

    html, body {
      width: 1200px;
      height: 630px;
      overflow: hidden;
      background: #081326;
      font-family: "Anek Telugu", system-ui, -apple-system, sans-serif;
      color: #ffffff;
      -webkit-font-smoothing: antialiased;
    }

    .canvas {
      position: relative;
      width: 1200px;
      height: 630px;
      background: linear-gradient(160deg, #102447 0%, #0b1933 55%, #081326 100%);
      padding: 46px 58px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 36px;
    }

    .frame-outer {
      position: absolute;
      inset: 14px;
      border: 2px solid rgba(234, 179, 8, 0.58);
      border-radius: 22px;
      pointer-events: none;
    }

    .frame-inner {
      position: absolute;
      inset: 22px;
      border: 1px solid rgba(253, 224, 71, 0.24);
      border-radius: 16px;
      pointer-events: none;
    }

    .left-col {
      position: relative;
      z-index: 2;
      width: 668px;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    .brand-row {
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .emblem {
      width: 68px;
      height: 68px;
      border-radius: 16px;
      border: 2px solid rgba(234, 179, 8, 0.8);
      box-shadow: 0 6px 18px rgba(0, 0, 0, 0.45);
      background: #102447;
    }

    .eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 7px 16px;
      border-radius: 999px;
      background: rgba(234, 179, 8, 0.14);
      border: 1px solid rgba(234, 179, 8, 0.58);
      color: #FDE047;
      font-size: 14px;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }

    .headline-te {
      font-family: "Ramabhadra", "Anek Telugu", sans-serif;
      font-size: 52px;
      line-height: 1.22;
      font-weight: 400;
      color: #FFFFFF;
      text-shadow: 0 3px 12px rgba(0, 0, 0, 0.45);
    }

    .subtitle-en {
      font-family: "Anek Telugu", sans-serif;
      font-size: 28px;
      line-height: 1.2;
      font-weight: 700;
      color: #FDE047;
      margin-top: -6px;
    }

    .desc-te {
      font-family: "Anek Telugu", sans-serif;
      font-size: 20px;
      line-height: 1.45;
      color: #E2E8F0;
      max-width: 625px;
    }

    .badges {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      margin-top: 4px;
    }

    .badge {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 10px 16px;
      border-radius: 12px;
      background: rgba(255, 255, 255, 0.08);
      border: 1.5px solid rgba(234, 179, 8, 0.62);
      font-size: 16px;
      font-weight: 700;
      color: #FFFDF7;
    }

    .badge-dot {
      width: 9px;
      height: 9px;
      border-radius: 999px;
      background: #EAB308;
      flex-shrink: 0;
    }

    .badge-emerald {
      border-color: rgba(52, 211, 153, 0.68);
      background: rgba(16, 185, 129, 0.16);
    }

    .badge-emerald .badge-dot {
      background: #34D399;
    }

    .trust-footer {
      font-size: 14px;
      font-weight: 400;
      color: #CBD5E1;
      letter-spacing: 0.02em;
      padding-top: 4px;
    }

    .right-col {
      position: relative;
      z-index: 2;
      width: 390px;
      height: 556px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: 10px;
    }

    .whatsapp-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      background: #047857;
      border: 1.5px solid #6EE7B7;
      color: #FFFFFF;
      font-size: 13px;
      font-weight: 700;
      padding: 5px 14px;
      border-radius: 999px;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.35);
    }

    .poster-card {
      position: relative;
      width: 288px;
      height: 512px;
      border-radius: 22px;
      background: linear-gradient(180deg, #17376E 0%, #102447 55%, #09152B 100%);
      border: 2.5px solid #EAB308;
      box-shadow: 0 18px 36px rgba(0, 0, 0, 0.55);
      padding: 20px 18px 18px;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: space-between;
      text-align: center;
      overflow: hidden;
    }

    .poster-arch {
      position: absolute;
      inset: 10px;
      border: 1.5px solid rgba(234, 179, 8, 0.5);
      border-radius: 135px 135px 14px 14px;
      pointer-events: none;
    }

    .poster-top {
      position: relative;
      z-index: 2;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 5px;
      margin-top: 6px;
    }

    .cross-mark {
      width: 34px;
      height: 44px;
    }

    .church-name {
      font-size: 14px;
      font-weight: 700;
      color: #FDE68A;
      letter-spacing: 0.02em;
    }

    .church-sub {
      font-size: 10.5px;
      font-weight: 400;
      color: #CBD5E1;
      text-transform: uppercase;
      letter-spacing: 0.08em;
    }

    .poster-title-block {
      position: relative;
      z-index: 2;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
    }

    .poster-title-te {
      font-family: "Ramabhadra", "Anek Telugu", sans-serif;
      font-size: 35px;
      line-height: 1.24;
      color: #FDE047;
    }

    .poster-title-en {
      font-size: 13px;
      font-weight: 700;
      color: #F8FAFC;
      letter-spacing: 0.06em;
      text-transform: uppercase;
    }

    .gold-rule {
      width: 120px;
      height: 2px;
      background: #EAB308;
      margin-top: 4px;
      opacity: 0.75;
    }

    .verse-box {
      position: relative;
      z-index: 2;
      width: 100%;
      border-radius: 14px;
      background: rgba(255, 255, 255, 0.09);
      border: 1px solid rgba(234, 179, 8, 0.48);
      padding: 13px 12px;
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .verse-ref {
      font-size: 15px;
      font-weight: 700;
      color: #FDE047;
    }

    .verse-text {
      font-size: 13.5px;
      line-height: 1.5;
      color: #FFFDF7;
    }

    .poster-bottom {
      position: relative;
      z-index: 2;
      width: 100%;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 8px;
      margin-bottom: 2px;
    }

    .timing-pill {
      width: 100%;
      border-radius: 10px;
      background: #EAB308;
      color: #081326;
      font-size: 13px;
      font-weight: 700;
      padding: 8px 10px;
    }

    .speaker-line {
      font-size: 12px;
      color: #E2E8F0;
      font-weight: 700;
    }
  </style>
</head>
<body>
  <div class="canvas">
    <div class="frame-outer"></div>
    <div class="frame-inner"></div>

    <div class="left-col">
      <div class="brand-row">
        <img class="emblem" src="${iconUri}" alt="Telugu Church Poster Studio" />
        <div class="eyebrow">Telugu Church Media • Free PWA</div>
      </div>

      <h1 class="headline-te">తెలుగు చర్చి పోస్టర్ స్టూడియో</h1>
      <div class="subtitle-en">Telugu Church Poster Studio</div>

      <p class="desc-te">
        10 సెకన్లలో వాట్సాప్ ఆరాధన పోస్టర్లు &amp; బైబిల్ వాక్య కార్డులు — స్వచ్ఛమైన తెలుగు యూనికోడ్ ఫాంట్లతో ఉచితంగా తయారు చేయండి.
      </p>

      <div class="badges">
        <div class="badge"><span class="badge-dot"></span><span>₹0 • 100% Free Forever</span></div>
        <div class="badge badge-emerald"><span class="badge-dot"></span><span>Zero Watermarks • Offline PWA</span></div>
        <div class="badge"><span class="badge-dot"></span><span>66-Book IRV Bible • 9 Templates</span></div>
      </div>

      <div class="trust-footer">
        Phonetic &amp; Voice Telugu Typing • Saved Church Brand Vault • Local-Only Privacy
      </div>
    </div>

    <div class="right-col">
      <div class="whatsapp-pill">WhatsApp Ready 1080×1920</div>

      <div class="poster-card">
        <div class="poster-arch"></div>

        <div class="poster-top">
          <svg class="cross-mark" viewBox="0 0 36 46" fill="none" xmlns="http://www.w3.org/2000/svg">
            <rect x="14.5" y="2" width="7" height="42" rx="3.5" fill="#FDE047"/>
            <rect x="5" y="12" width="26" height="7" rx="3.5" fill="#EAB308"/>
          </svg>
          <div class="church-name">కృపా ప్రార్థనా మందిరం</div>
          <div class="church-sub">Grace Prayer Fellowship</div>
        </div>

        <div class="poster-title-block">
          <div class="poster-title-te">ఆదివారం ఆరాధన</div>
          <div class="poster-title-en">Sunday Worship Service</div>
          <div class="gold-rule"></div>
        </div>

        <div class="verse-box">
          <div class="verse-ref">కీర్తనలు 122:1</div>
          <div class="verse-text">
            “యెహోవా మందిరమునకు వెళ్లుదమని వారు నాతో చెప్పినప్పుడు నేను సంతోషించితిని.”
          </div>
        </div>

        <div class="poster-bottom">
          <div class="timing-pill">ప్రతి ఆదివారం • ఉదయం 9:30 గం||లకు</div>
          <div class="speaker-line">దైవజనులు పాస్టర్ పి. జాన్ పాల్ గారు</div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
}

function makeCrc32Table() {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
}

const CRC_TABLE = makeCrc32Table();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makePngChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function paethPredictor(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) return a;
  if (pb <= pc) return b;
  return c;
}

/**
 * Losslessly re-encodes an opaque Chromium 8-bit PNG into RGB (colorType 2) with
 * Paeth filtering and level-9 zlib compression for fast Indian mobile WhatsApp previews.
 */
function optimizeOpaquePng(pngBuf) {
  let offset = 8;
  let width = 0;
  let height = 0;
  let bitDepth = 0;
  let colorType = 0;
  const idatChunks = [];

  while (offset < pngBuf.length) {
    const length = pngBuf.readUInt32BE(offset);
    const type = pngBuf.subarray(offset + 4, offset + 8).toString('ascii');
    const data = pngBuf.subarray(offset + 8, offset + 8 + length);
    offset += 12 + length;

    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
    } else if (type === 'IDAT') {
      idatChunks.push(data);
    } else if (type === 'IEND') {
      break;
    }
  }

  if (bitDepth !== 8 || (colorType !== 6 && colorType !== 2)) {
    return pngBuf;
  }

  const channels = colorType === 6 ? 4 : 3;
  const raw = zlib.inflateSync(Buffer.concat(idatChunks));
  const inStride = width * channels;
  const outStride = width * 3;
  const pixels = Buffer.alloc(height * outStride);
  const prevScanline = Buffer.alloc(inStride);
  const currScanline = Buffer.alloc(inStride);

  let inPos = 0;
  for (let y = 0; y < height; y += 1) {
    const filter = raw[inPos++];
    for (let x = 0; x < inStride; x += 1) {
      const byte = raw[inPos++];
      const a = x >= channels ? currScanline[x - channels] : 0;
      const b = prevScanline[x];
      const c = x >= channels ? prevScanline[x - channels] : 0;
      let val = byte;
      if (filter === 1) val = (byte + a) & 0xff;
      else if (filter === 2) val = (byte + b) & 0xff;
      else if (filter === 3) val = (byte + ((a + b) >> 1)) & 0xff;
      else if (filter === 4) val = (byte + paethPredictor(a, b, c)) & 0xff;
      currScanline[x] = val;
    }
    currScanline.copy(prevScanline);

    const outRowOffset = y * outStride;
    for (let px = 0; px < width; px += 1) {
      const srcIdx = px * channels;
      const dstIdx = outRowOffset + px * 3;
      pixels[dstIdx] = currScanline[srcIdx];
      pixels[dstIdx + 1] = currScanline[srcIdx + 1];
      pixels[dstIdx + 2] = currScanline[srcIdx + 2];
    }
  }

  // Re-filter using Paeth (type 4) for smooth gradients & crisp text
  const filteredOut = Buffer.alloc(height * (1 + outStride));
  const prevRgb = Buffer.alloc(outStride);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * (1 + outStride);
    filteredOut[rowStart] = 4;
    const srcStart = y * outStride;
    for (let x = 0; x < outStride; x += 1) {
      const curr = pixels[srcStart + x];
      const a = x >= 3 ? pixels[srcStart + x - 3] : 0;
      const b = prevRgb[x];
      const c = x >= 3 ? prevRgb[x - 3] : 0;
      filteredOut[rowStart + 1 + x] = (curr - paethPredictor(a, b, c)) & 0xff;
    }
    pixels.subarray(srcStart, srcStart + outStride).copy(prevRgb);
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // RGB color type
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressedIdat = zlib.deflateSync(filteredOut, { level: 9 });
  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  return Buffer.concat([
    signature,
    makePngChunk('IHDR', ihdr),
    makePngChunk('IDAT', compressedIdat),
    makePngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function validatePngFile(filePath) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Expected PNG output was not created: ${filePath}`);
  }
  const buf = fs.readFileSync(filePath);
  const pngSig = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  for (let i = 0; i < pngSig.length; i += 1) {
    if (buf[i] !== pngSig[i]) {
      throw new Error('Generated file does not have a valid PNG signature.');
    }
  }
  const chunkType = buf.subarray(12, 16).toString('ascii');
  if (chunkType !== 'IHDR') {
    throw new Error(`Expected IHDR chunk at byte 12, got "${chunkType}".`);
  }
  const width = buf.readUInt32BE(16);
  const height = buf.readUInt32BE(20);

  if (width !== TARGET_WIDTH || height !== TARGET_HEIGHT) {
    throw new Error(
      `Invalid PNG dimensions ${width}x${height}; expected ${TARGET_WIDTH}x${TARGET_HEIGHT}.`,
    );
  }
  if (buf.byteLength <= MIN_BYTES || buf.byteLength >= MAX_BYTES) {
    throw new Error(
      `PNG byte size ${buf.byteLength} outside expected range (${MIN_BYTES}..${MAX_BYTES}).`,
    );
  }

  return { width, height, byteLength: buf.byteLength };
}

function main() {
  const browserPath = findHeadlessBrowser();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tcps-og-'));
  const tmpHtml = path.join(tmpDir, 'og-poster-studio.html');
  const tmpProfile = path.join(tmpDir, 'browser-profile');
  fs.mkdirSync(tmpProfile, { recursive: true });

  try {
    const html = buildOgHtml();
    fs.writeFileSync(tmpHtml, html, 'utf8');

    const fileUrl = pathToFileURL(tmpHtml).href;
    const args = [
      '--headless=new',
      '--disable-gpu',
      '--no-sandbox',
      '--hide-scrollbars',
      '--disable-dev-shm-usage',
      `--user-data-dir=${tmpProfile}`,
      `--window-size=${TARGET_WIDTH},${TARGET_HEIGHT}`,
      '--force-device-scale-factor=1',
      `--screenshot=${OUTPUT_PNG}`,
      fileUrl,
    ];

    execFileSync(browserPath, args, {
      stdio: 'pipe',
      timeout: 30_000,
    });

    const rawPng = fs.readFileSync(OUTPUT_PNG);
    const optimizedPng = optimizeOpaquePng(rawPng);
    if (optimizedPng.byteLength < rawPng.byteLength) {
      fs.writeFileSync(OUTPUT_PNG, optimizedPng);
    }

    const stats = validatePngFile(OUTPUT_PNG);
    console.log(
      `Generated ${OUTPUT_PNG} (${stats.width}x${stats.height}, ${stats.byteLength} bytes, raw=${rawPng.byteLength} bytes) using ${browserPath}`,
    );
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main();
