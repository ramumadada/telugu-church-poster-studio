import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearFreeBackgroundCache,
  OFFLINE_SCENIC_BACKDROPS,
} from '../src/lib/backgrounds';
import {
  clearBibleCache,
  loadCuratedVerses,
  resolveVerseReference,
} from '../src/lib/bible';
import { generatePosterFromConcept } from '../src/lib/concepts';
import {
  EXPORT_FORMATS,
  MAX_WHATSAPP_JPEG_BYTES,
  TELUGU_FONT_PROBE_TEXT,
  createDefaultPosterConfig,
  createOptimalABVariant,
  getOptimalEffectsForTemplate,
  getPosterConfigSignature,
  renderPosterArtifact,
  renderPosterToCanvas,
  resolveActiveFilter,
  resolveBorderFrame,
  segmentGraphemes,
} from '../src/lib/poster';
import { sharePosterArtifact } from '../src/lib/share';
import {
  applyBrandToPosterConfig,
  clearAllDrafts,
  clearBrandProfile,
  closeVaultDb,
  compressImageDataUrl,
  createDefaultBrandProfile,
  exportVaultBackup,
  getBrandProfile,
  getSavedDraft,
  listSavedDrafts,
  restoreVaultBackup,
  saveBrandProfile,
  saveFlyerDraft,
} from '../src/lib/storage';
import {
  cleanVoiceTranscript,
  containsTelugu,
  insertTranscriptAtCaret,
  normalizeTeluguNFC,
  transliteratePhraseOffline,
} from '../src/lib/telugu';
import type { SavedFlyerDraft, TemplateId } from '../src/types/poster';

interface NodeFs {
  existsSync(path: string): boolean;
  readFileSync(path: string, encoding: 'utf8'): string;
}

interface NodePath {
  resolve(...segments: string[]): string;
}

async function importBuiltin<T>(specifier: string): Promise<T> {
  return (await import(/* @vite-ignore */ specifier)) as T;
}

function stubLocalBibleFetch() {
  return vi.fn(async (input: RequestInfo | URL): Promise<Response> => {
    const urlStr = typeof input === 'string' ? input : input.toString();
    const fs = await importBuiltin<NodeFs>('node:fs');
    const path = await importBuiltin<NodePath>('node:path');
    const proc = (globalThis as unknown as { process: { cwd(): string } }).process;
    const rel = urlStr.replace(/^\/+/, '');
    const fullPath = path.resolve(proc.cwd(), 'public', rel);

    if (!fs.existsSync(fullPath)) {
      return new Response('Not Found', { status: 404 });
    }
    return new Response(fs.readFileSync(fullPath, 'utf8'), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });
  });
}

function createSmokeCanvas2dContext() {
  const fillTextCalls: Array<{
    text: string;
    x: number;
    y: number;
    font: string;
    filter: string;
  }> = [];
  const setLineDashCalls: number[][] = [];
  const drawImageCalls: unknown[][] = [];
  const filterHistory: string[] = [];
  let currentFont = '400 32px "Anek Telugu", sans-serif';
  let currentFilter = 'none';

  const extractFontPx = (font: string): number => {
    const match = /(\d+(?:\.\d+)?)px/.exec(font);
    return match ? Number(match[1]) : 24;
  };

  const makeGradient = () => ({ addColorStop: vi.fn() });

  const ctx = {
    get font() {
      return currentFont;
    },
    set font(value: string) {
      currentFont = value;
    },
    get filter() {
      return currentFilter;
    },
    set filter(value: string) {
      currentFilter = value;
      filterHistory.push(value);
    },
    fillStyle: '#000000',
    strokeStyle: '#000000',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    globalAlpha: 1,
    shadowColor: 'transparent',
    shadowBlur: 0,
    shadowOffsetY: 0,
    textAlign: 'left',
    textBaseline: 'alphabetic',
    save: vi.fn(),
    restore: vi.fn(),
    setTransform: vi.fn(),
    translate: vi.fn(),
    scale: vi.fn(),
    beginPath: vi.fn(),
    closePath: vi.fn(),
    rect: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    clip: vi.fn(),
    fill: vi.fn(),
    stroke: vi.fn(),
    fillRect: vi.fn(),
    strokeRect: vi.fn(),
    createLinearGradient: vi.fn(makeGradient),
    createRadialGradient: vi.fn(makeGradient),
    setLineDash: vi.fn((segments: number[]) => {
      setLineDashCalls.push([...segments]);
    }),
    drawImage: vi.fn((...args: unknown[]) => {
      drawImageCalls.push(args);
    }),
    measureText: vi.fn((text: string) => {
      const px = extractFontPx(currentFont);
      return { width: segmentGraphemes(text).length * px * 0.56 };
    }),
    fillText: vi.fn((text: string, x: number, y: number) => {
      fillTextCalls.push({ text, x, y, font: currentFont, filter: currentFilter });
    }),
  } as unknown as CanvasRenderingContext2D;

  return { ctx, fillTextCalls, setLineDashCalls, drawImageCalls, filterHistory };
}

function setNavigatorUserAgent(ua: string): void {
  Object.defineProperty(window.navigator, 'userAgent', {
    value: ua,
    configurable: true,
  });
}

function setShareApis(options: {
  canShare?: (data?: ShareData) => boolean;
  share?: (data?: ShareData) => Promise<void>;
}): void {
  Object.defineProperty(window.navigator, 'canShare', {
    value: options.canShare,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(window.navigator, 'share', {
    value: options.share,
    configurable: true,
    writable: true,
  });
}

describe('End-to-End Cross-Module Smoke Integration', () => {
  const originalUa = window.navigator.userAgent;
  const originalImage = globalThis.Image;
  const originalFonts = Object.getOwnPropertyDescriptor(document, 'fonts');

  beforeEach(async () => {
    vi.restoreAllMocks();
    clearBibleCache();
    clearFreeBackgroundCache();
    await clearBrandProfile();
    await clearAllDrafts();
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    globalThis.Image = originalImage;
    if (originalFonts) {
      Object.defineProperty(document, 'fonts', originalFonts);
    }
    setNavigatorUserAgent(originalUa);
    setShareApis({ canShare: undefined, share: undefined });
    await closeVaultDb();
  });

  it('completes full Sunday Worship flow: Brand Vault -> Template -> Phonetic Telugu -> Real IRV Bible -> Canvas -> PNG/JPEG Artifact -> Chrome Web Share', async () => {
    vi.stubGlobal('fetch', stubLocalBibleFetch());

    const fontLoadSpy = vi.fn<(_font: string, _text?: string) => Promise<FontFace[]>>(
      async () => [],
    );
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: {
        load: fontLoadSpy,
        ready: Promise.resolve(),
      },
    });

    // 1. Save Church Brand in IndexedDB
    const savedBrand = await saveBrandProfile({
      ...createDefaultBrandProfile(),
      churchNameTe: 'సీయోను ప్రార్థనా మందిరం',
      churchNameEn: 'Zion Prayer Fellowship',
      pastorNameTe: 'పాస్టర్ ఎం. జోసెఫ్ గారు',
      useDaivajanuluHonorific: true,
      defaultTimings: 'ప్రతి ఆదివారం • ఉదయం 9:30 గం||లకు',
      defaultAddress: 'అరండల్‌పేట, గుంటూరు - 522002',
      defaultPhone: '+91 98480 55443',
      preferredTheme: 'deep-maroon',
      preferredFontPair: 'ramabhadra-mandali',
    });

    const loadedBrand = await getBrandProfile();
    expect(loadedBrand).toEqual(savedBrand);

    // 2. Create PosterConfig & apply Brand Vault cleanly
    const baseConfig = createDefaultPosterConfig('sunday-worship');
    let config = applyBrandToPosterConfig(loadedBrand!, baseConfig);
    expect(config.themeId).toBe('deep-maroon');
    expect(config.fontPairId).toBe('ramabhadra-mandali');
    expect(config.fields.churchNameTe).toBe('సీయోను ప్రార్థనా మందిరం');
    expect(config.fields.speakerHonorific).toBe('దైవజనులు');
    expect(config.fields.speakerOrHonoreeName).toBe('పాస్టర్ ఎం. జోసెఫ్ గారు');

    // 3. Offline phonetic Telugu transliteration + NFC/ZWJ preservation
    const phoneticTitle = transliteratePhraseOffline('Aadivaram Aaradhana');
    const phoneticSub = normalizeTeluguNFC(
      `${transliteratePhraseOffline('Upavasa Prarthana')} • క్రీస్తు\u200Dప్రేమ`,
    );
    expect(phoneticTitle).toBe('ఆదివారం ఆరాధన');
    expect(phoneticSub).toContain('ఉపవాస ప్రార్థన');
    expect(phoneticSub).toContain('\u200D');

    // 4. Resolve real IRV Telugu + KJV verse from disk
    const resolvedVerse = await resolveVerseReference('yohanu 3:16', true);
    expect(resolvedVerse).not.toBeNull();
    expect(resolvedVerse?.source).toBe('irv-te');
    expect(resolvedVerse?.referenceTe).toBe('యోహాను 3:16');
    expect(resolvedVerse?.referenceEn).toBe('John 3:16');
    expect(containsTelugu(resolvedVerse!.textTe)).toBe(true);
    expect(resolvedVerse?.textEn.toLowerCase()).toContain('loved the world');

    config = {
      ...config,
      fields: {
        ...config.fields,
        eventTitleTe: phoneticTitle,
        subtitleTe: phoneticSub,
        verse: resolvedVerse!,
        showEnglishVerse: true,
      },
    };

    // 5. Render to Canvas with real font loading probe + unsplit Telugu fillText checks
    const canvas = document.createElement('canvas');
    const { ctx, fillTextCalls, setLineDashCalls } = createSmokeCanvas2dContext();
    vi.spyOn(canvas, 'getContext').mockReturnValue(ctx);
    vi.spyOn(canvas, 'toBlob').mockImplementation((cb, mimeType) => {
      const size = mimeType === 'image/jpeg' ? 480_000 : 620_000;
      cb(new Blob([new Uint8Array(size)], { type: mimeType ?? 'image/png' }));
    });

    await renderPosterToCanvas(canvas, config, { previewMode: false });

    expect(fontLoadSpy).toHaveBeenCalled();
    expect(fontLoadSpy.mock.calls.some((call) => call[1] === TELUGU_FONT_PROBE_TEXT)).toBe(true);
    expect(canvas.width).toBe(EXPORT_FORMATS['whatsapp-status'].width);
    expect(canvas.height).toBe(EXPORT_FORMATS['whatsapp-status'].height);
    expect(setLineDashCalls).toHaveLength(0);

    const teluguFillCalls = fillTextCalls.filter((call) => containsTelugu(call.text));
    expect(teluguFillCalls.length).toBeGreaterThanOrEqual(5);
    for (const call of teluguFillCalls) {
      expect(segmentGraphemes(call.text).length).toBeGreaterThan(1);
      expect(call.text).toBe(call.text.normalize('NFC'));
    }
    const allDrawn = fillTextCalls.map((c) => c.text).join('\n');
    expect(allDrawn).toContain('సీయోను ప్రార్థనా మందిరం');
    expect(allDrawn).toContain('పాస్టర్ ఎం. జోసెఫ్ గారు');
    expect(allDrawn).toContain('యోహాను 3:16');

    // 6. Export pre-rendered PNG artifact
    const pngArtifact = await renderPosterArtifact(config, {
      canvas,
      skipFontLoad: true,
    });
    expect(pngArtifact.mimeType).toBe('image/png');
    expect(pngArtifact.file.name).toBe('telugu-church-sunday-worship-whatsapp-status.png');
    expect(pngArtifact.signature).toBe(getPosterConfigSignature(config));

    // 7. Share synchronously via Web Share Level 2 on Chrome Android
    setNavigatorUserAgent(
      'Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Mobile Safari/537.36',
    );
    const shareMock = vi.fn(async () => undefined);
    setShareApis({
      canShare: (data) => Boolean(data?.files?.length),
      share: shareMock,
    });

    const shareResult = await sharePosterArtifact(pngArtifact, config.fields.eventTitleTe);
    expect(shareResult.status).toBe('shared');
    expect(shareMock).toHaveBeenCalledTimes(1);
    expect(shareMock).toHaveBeenCalledWith({
      files: [pngArtifact.file],
      title: 'ఆదివారం ఆరాధన',
    });
  });

  it('completes Condolence & Sermon Takeaway flows, JSON backup/restore, image resize, and WhatsApp WebView fallback', async () => {
    vi.stubGlobal('fetch', stubLocalBibleFetch());
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:smoke-object-url');
    vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
    const clickSpy = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);

    // 1. Validate curated verses cover all 9 templates and load cleanly from disk
    const curated = await loadCuratedVerses();
    const templatesCovered = new Set<TemplateId>(curated.map((c) => c.templateId));
    expect(templatesCovered.size).toBe(9);

    // 2. Compress a church logo via imageUtils before saving to Brand Vault
    const originalCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      const el = originalCreateElement(tagName);
      if (tagName.toLowerCase() === 'canvas') {
        const c = el as HTMLCanvasElement;
        vi.spyOn(c, 'getContext').mockReturnValue({
          drawImage: vi.fn(),
          clearRect: vi.fn(),
          fillRect: vi.fn(),
          fillStyle: '',
        } as unknown as CanvasRenderingContext2D);
        vi.spyOn(c, 'toDataURL').mockReturnValue('data:image/png;base64,RESIZED_LOGO');
      }
      return el;
    });

    class MockImage {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      naturalWidth = 1024;
      naturalHeight = 1024;
      width = 1024;
      height = 1024;
      set src(_val: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
    vi.stubGlobal('Image', MockImage);

    const compressedLogo = await compressImageDataUrl(
      new Blob(['raw-png'], { type: 'image/png' }),
      { maxDimension: 512, mimeType: 'image/png' },
    );
    expect(compressedLogo).toBe('data:image/png;base64,RESIZED_LOGO');

    const brand = await saveBrandProfile({
      ...createDefaultBrandProfile(),
      churchNameTe: 'కృపా సత్య మందిరం',
      logoDataUrl: compressedLogo,
      preferredTheme: 'royal-gold',
    });

    // 3. Condolence template keeps dignified-slate and no footer credit even with royal-gold brand
    const condolence = applyBrandToPosterConfig(
      brand,
      createDefaultPosterConfig('condolence-memorial', brand),
    );
    expect(condolence.themeId).toBe('dignified-slate');
    expect(condolence.showFooterCredit).toBe(false);
    expect(condolence.footerCreditText).toBe('');

    // 4. Sermon Takeaway resolves real Telugu Psalm 23:1-4 range and exports JPEG <= 1 MB
    const psalmRange = await resolveVerseReference('కీర్తన 23:1-4', false);
    expect(psalmRange).not.toBeNull();
    expect(psalmRange?.referenceTe).toBe('కీర్తనలు 23:1-4');
    expect(psalmRange?.textEn).toBe('');

    const sermonConfig = createDefaultPosterConfig('sermon-takeaway', brand);
    sermonConfig.formatId = 'whatsapp-group';
    sermonConfig.imageType = 'jpeg';
    sermonConfig.fields.verse = psalmRange!;

    const draftRecord: SavedFlyerDraft = {
      id: 'draft-sermon-smoke-1',
      label: 'ఆదివారం వాక్య సారాంశం - కీర్తన 23',
      config: sermonConfig,
      createdAt: 1700000000000,
      updatedAt: 1700000005000,
    };
    await saveFlyerDraft(draftRecord);

    // 5. Export JSON backup, clear IndexedDB, restore JSON backup, and reload saved draft
    const backup = await exportVaultBackup();
    expect(backup.payload.drafts).toHaveLength(1);

    await clearBrandProfile();
    await clearAllDrafts();
    expect(await listSavedDrafts()).toEqual([]);

    const restoreOutcome = await restoreVaultBackup(backup.json);
    expect(restoreOutcome).toEqual({ brandRestored: true, draftsRestored: 1 });

    const restoredDraft = await getSavedDraft('draft-sermon-smoke-1');
    expect(restoredDraft?.config.fields.verse.referenceTe).toBe('కీర్తనలు 23:1-4');

    // 6. Render restored draft to JPEG artifact (stepping down until <= 1 MB)
    const exportCanvas = originalCreateElement('canvas');
    const { ctx } = createSmokeCanvas2dContext();
    vi.spyOn(exportCanvas, 'getContext').mockReturnValue(ctx);
    vi.spyOn(exportCanvas, 'toBlob').mockImplementation((cb, mimeType, quality) => {
      const size =
        quality !== undefined && quality >= 0.8
          ? MAX_WHATSAPP_JPEG_BYTES + 150_000
          : 540_000;
      cb(new Blob([new Uint8Array(size)], { type: mimeType ?? 'image/jpeg' }));
    });

    const jpegArtifact = await renderPosterArtifact(restoredDraft!.config, {
      canvas: exportCanvas,
      skipFontLoad: true,
    });
    expect(jpegArtifact.mimeType).toBe('image/jpeg');
    expect(jpegArtifact.qualityUsed).toBe(0.75);
    expect(jpegArtifact.byteSize).toBeLessThanOrEqual(MAX_WHATSAPP_JPEG_BYTES);
    expect(jpegArtifact.width).toBe(1080);
    expect(jpegArtifact.height).toBe(1350);

    // 7. Share inside WhatsApp Android WebView -> falls back to download cleanly
    setNavigatorUserAgent(
      'Mozilla/5.0 (Linux; Android 12; Redmi Note 11; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/120.0.0.0 Mobile Safari/537.36 WhatsApp/2.24.3.76',
    );
    const shareMock = vi.fn(async () => undefined);
    setShareApis({ canShare: () => true, share: shareMock });

    const webviewResult = await sharePosterArtifact(
      jpegArtifact,
      restoredDraft!.config.fields.eventTitleTe,
    );
    expect(webviewResult.status).toBe('downloaded-webview');
    expect(webviewResult.message).toContain('WhatsApp');
    expect(webviewResult.message).toContain('Chrome');
    expect(shareMock).not.toHaveBeenCalled();
    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it('completes Free Scenic Backdrop + Time-Aware Filters + A/B Studio + Artifact Export + Backup/Restore preserving visualEffects', async () => {
    const fixedNow = new Date(2026, 0, 1, 17, 30); // Sunset window

    class MockLoadedImage {
      naturalWidth = 1080;
      naturalHeight = 1350;
      width = 1080;
      height = 1350;
      complete = true;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_val: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
    vi.stubGlobal('Image', MockLoadedImage);

    // 1. Pick built-in offline scenic backdrop + optimal template effects
    const scenicBackdrop = OFFLINE_SCENIC_BACKDROPS[0];
    expect(scenicBackdrop).toBeDefined();
    expect(scenicBackdrop.fullUrl.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true);

    const optimalEffects = getOptimalEffectsForTemplate('sunday-worship', fixedNow);
    const optionA = createDefaultPosterConfig('sunday-worship');
    optionA.customBackgroundDataUrl = scenicBackdrop.fullUrl;
    optionA.customBackgroundAttribution = scenicBackdrop.attribution;
    optionA.fields.portraitDataUrl = 'data:image/png;base64,iVBORw0KGgo=';
    optionA.fields.showPortrait = true;
    optionA.visualEffects = {
      ...optimalEffects,
      backdropBlur: 4,
    };

    // 2. Generate Option B via createOptimalABVariant and verify Condolence dignity guard
    const optionB = createOptimalABVariant(optionA, fixedNow);
    expect(optionB.customBackgroundDataUrl).toBe(optionA.customBackgroundDataUrl);
    expect(optionB.customBackgroundAttribution).toBe(optionA.customBackgroundAttribution);
    expect(optionB.themeId).not.toBe(optionA.themeId);
    expect(optionB.visualEffects).toBeDefined();
    expect(
      resolveBorderFrame(optionB.visualEffects!.borderFrameId, optionB.templateId),
    ).not.toBe(
      resolveBorderFrame(optionA.visualEffects!.borderFrameId, optionA.templateId),
    );
    expect(
      resolveActiveFilter(optionB.visualEffects!, fixedNow).resolvedFilterId,
    ).not.toBe(
      resolveActiveFilter(optionA.visualEffects!, fixedNow).resolvedFilterId,
    );

    const condolenceA = createDefaultPosterConfig('condolence-memorial');
    const condolenceB = createOptimalABVariant(condolenceA, fixedNow);
    expect(condolenceA.themeId).toBe('dignified-slate');
    expect(condolenceA.showFooterCredit).toBe(false);
    expect(condolenceB.themeId).toBe('dignified-slate');
    expect(condolenceB.showFooterCredit).toBe(false);
    expect(condolenceB.footerCreditText).toBe('');

    // 3. Render both Option A and Option B to canvas; verify blur/filter never touches Telugu fillText
    const canvasA = document.createElement('canvas');
    const mockA = createSmokeCanvas2dContext();
    vi.spyOn(canvasA, 'getContext').mockReturnValue(mockA.ctx);

    await renderPosterToCanvas(canvasA, optionA, {
      skipFontLoad: true,
      previewMode: false,
      now: fixedNow,
    });

    expect(mockA.drawImageCalls).toHaveLength(2);
    expect(mockA.filterHistory.some((f) => f.includes('blur(4px)'))).toBe(true);
    const teluguCallsA = mockA.fillTextCalls.filter((c) => containsTelugu(c.text));
    expect(teluguCallsA.length).toBeGreaterThan(0);
    for (const call of teluguCallsA) {
      expect(call.filter).toBe('none');
      expect(segmentGraphemes(call.text).length).toBeGreaterThan(1);
    }

    const canvasB = document.createElement('canvas');
    const mockB = createSmokeCanvas2dContext();
    vi.spyOn(canvasB, 'getContext').mockReturnValue(mockB.ctx);
    vi.spyOn(canvasB, 'toBlob').mockImplementation((cb, mimeType) => {
      cb(new Blob([new Uint8Array(510_000)], { type: mimeType ?? 'image/png' }));
    });

    await renderPosterToCanvas(canvasB, optionB, {
      skipFontLoad: true,
      previewMode: false,
      now: fixedNow,
    });

    expect(mockB.drawImageCalls).toHaveLength(2);
    expect(mockB.filterHistory.some((f) => f.includes('blur(4px)'))).toBe(true);
    const teluguCallsB = mockB.fillTextCalls.filter((c) => containsTelugu(c.text));
    expect(teluguCallsB.length).toBeGreaterThan(0);
    for (const call of teluguCallsB) {
      expect(call.filter).toBe('none');
      expect(segmentGraphemes(call.text).length).toBeGreaterThan(1);
    }

    // 4. Export Option B artifact
    const artifactB = await renderPosterArtifact(optionB, {
      canvas: canvasB,
      skipFontLoad: true,
    });
    expect(artifactB.width).toBe(1080);
    expect(artifactB.height).toBe(1920);
    expect(artifactB.signature).toBe(getPosterConfigSignature(optionB));

    // 5. Save drafts & verify exportVaultBackup / restoreVaultBackup preserves visualEffects & attribution
    await saveFlyerDraft({
      id: 'draft-ab-a',
      label: 'Option A Draft',
      config: optionA,
      createdAt: 1700000100000,
      updatedAt: 1700000100000,
    });
    await saveFlyerDraft({
      id: 'draft-ab-b',
      label: 'Option B Draft',
      config: optionB,
      createdAt: 1700000101000,
      updatedAt: 1700000101000,
    });

    const backup = await exportVaultBackup();
    expect(backup.payload.drafts).toHaveLength(2);

    await clearAllDrafts();
    expect(await listSavedDrafts()).toEqual([]);

    const restoreOutcome = await restoreVaultBackup(backup.json);
    expect(restoreOutcome).toEqual({ brandRestored: false, draftsRestored: 2 });

    const restoredA = await getSavedDraft('draft-ab-a');
    const restoredB = await getSavedDraft('draft-ab-b');
    expect(restoredA?.config.visualEffects).toEqual(optionA.visualEffects);
    expect(restoredA?.config.customBackgroundAttribution).toBe(
      scenicBackdrop.attribution,
    );
    expect(restoredB?.config.visualEffects).toEqual(optionB.visualEffects);
    expect(restoredB?.config.fields.portraitFrameStyle).toBe(
      optionB.fields.portraitFrameStyle,
    );
  });

  it('completes Voice Transcript (NFC + ZWJ/ZWNJ + Caret) -> Concept-to-Poster (real IRV Bible + mocked APIs) -> Canvas A & B -> Artifact + Condolence guardrails', async () => {
    const fixedNow = new Date(2026, 0, 1, 18, 15);
    const localBibleHandler = stubLocalBibleFetch();

    const hybridFetch = vi.fn(
      async (input: RequestInfo | URL): Promise<Response> => {
        const urlStr = typeof input === 'string' ? input : input.toString();
        if (urlStr.startsWith('/bible/')) {
          return localBibleHandler(input);
        }
        if (urlStr.includes('api.mymemory.translated.net')) {
          return new Response(
            JSON.stringify({
              responseStatus: 200,
              responseData: { translatedText: 'Family Blessing Fasting Prayer' },
            }),
            {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            },
          );
        }
        if (urlStr.includes('api.datamuse.com')) {
          return new Response(
            JSON.stringify([
              { word: 'fasting', score: 940 },
              { word: 'intercession', score: 880 },
            ]),
            {
              status: 200,
              headers: { 'Content-Type': 'application/json' },
            },
          );
        }
        return new Response('Service Unavailable', { status: 503 });
      },
    );
    vi.stubGlobal('fetch', hybridFetch);

    class MockLoadedImage {
      naturalWidth = 1080;
      naturalHeight = 1350;
      width = 1080;
      height = 1350;
      complete = true;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_val: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
    vi.stubGlobal('Image', MockLoadedImage);

    const fontLoadSpy = vi.fn<(_font: string, _text?: string) => Promise<FontFace[]>>(
      async () => [],
    );
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: {
        load: fontLoadSpy,
        ready: Promise.resolve(),
      },
    });

    // 1. Voice Transcript pipeline: decomposed Telugu + STT polish + ZWJ/ZWNJ + Tenglish + Caret insertion
    const nfdSpokenTelugu = `${'ఉపవాస'.normalize('NFD')} ప్రార్ధన\u200C`;
    const cleanedTeVoice = cleanVoiceTranscript(nfdSpokenTelugu, 'te-IN');
    expect(cleanedTeVoice).toBe('ఉపవాస ప్రార్థన\u200C');
    expect(cleanedTeVoice).toBe(normalizeTeluguNFC(cleanedTeVoice));
    expect(cleanedTeVoice).toContain('\u200C');

    const cleanedTenglishVoice = cleanVoiceTranscript('prardhana sabha', 'en-IN', {
      transliterateEnToTe: true,
    });
    expect(containsTelugu(cleanedTenglishVoice)).toBe(true);

    const existingPrompt = 'కుటుంబ ఆశీర్వాద\u200D సభ';
    const caretIdx = 'కుటుంబ ఆశీర్వాద\u200D '.length;
    const caretInserted = insertTranscriptAtCaret(existingPrompt, cleanedTeVoice, caretIdx);
    expect(caretInserted.nextValue).toBe('కుటుంబ ఆశీర్వాద\u200D ఉపవాస ప్రార్థన\u200C సభ');
    expect(caretInserted.nextCaretPos).toBe('కుటుంబ ఆశీర్వాద\u200D ఉపవాస ప్రార్థన\u200C'.length);
    expect(caretInserted.nextValue).toContain('\u200C');
    expect(caretInserted.nextValue).toContain('\u200D');

    // 2. Generate A/B Concept Poster hitting real disk IRV Bible + mocked MyMemory/Datamuse + offline scenic backdrop
    const brand = await saveBrandProfile({
      ...createDefaultBrandProfile(),
      churchNameTe: 'బేతేలు ప్రార్థనా సంఘం',
      churchNameEn: 'Bethel Prayer Church',
      pastorNameTe: 'పాస్టర్ శామ్యూల్ గారు',
      defaultTimings: 'ప్రతి శుక్రవారం • ఉదయం 10:00 గం||లకు',
      defaultAddress: 'విజయవాడ - 520010',
    });

    const conceptResult = await generatePosterFromConcept(
      {
        conceptText: caretInserted.nextValue,
        formatId: 'whatsapp-status',
        includeEnglishVerse: true,
        fetchOnlineBackdrop: false,
        brand,
      },
      { now: fixedNow },
    );

    expect(conceptResult.matchedRuleId).toBe('fasting-prayer');
    expect(conceptResult.usedApis).toEqual(
      expect.arrayContaining(['mymemory', 'datamuse', 'irv-bible', 'offline-scenic']),
    );
    expect(conceptResult.variantA.templateId).toBe('fasting-prayer');
    expect(conceptResult.variantA.fields.verse.source).toBe('irv-te');
    expect(containsTelugu(conceptResult.variantA.fields.verse.textTe)).toBe(true);
    expect(conceptResult.variantA.fields.verse.textEn.length).toBeGreaterThan(10);
    expect(conceptResult.variantA.fields.eventTitleTe).toBe(normalizeTeluguNFC(caretInserted.nextValue));
    expect(conceptResult.variantA.customBackgroundDataUrl?.startsWith('data:image/svg+xml')).toBe(true);
    expect(conceptResult.variantB.themeId).not.toBe(conceptResult.variantA.themeId);
    expect(conceptResult.variantB.customBackgroundDataUrl).toBe(
      conceptResult.variantA.customBackgroundDataUrl,
    );

    // 3. Render both Option A & Option B to canvas and export PNG + WhatsApp JPEG artifacts
    const canvasA = document.createElement('canvas');
    const mockA = createSmokeCanvas2dContext();
    vi.spyOn(canvasA, 'getContext').mockReturnValue(mockA.ctx);
    vi.spyOn(canvasA, 'toBlob').mockImplementation((cb, mimeType) => {
      const size = mimeType === 'image/jpeg' ? 420_000 : 880_000;
      cb(new Blob([new Uint8Array(size)], { type: mimeType ?? 'image/png' }));
    });

    await renderPosterToCanvas(canvasA, conceptResult.variantA, {
      previewMode: false,
      now: fixedNow,
    });

    expect(fontLoadSpy).toHaveBeenCalledWith(expect.any(String), TELUGU_FONT_PROBE_TEXT);
    expect(mockA.drawImageCalls.length).toBeGreaterThanOrEqual(1);
    const teluguCallsA = mockA.fillTextCalls.filter((c) => containsTelugu(c.text));
    expect(teluguCallsA.length).toBeGreaterThan(0);
    for (const call of teluguCallsA) {
      expect(call.filter).toBe('none');
      expect(call.text).toBe(normalizeTeluguNFC(call.text));
      expect(segmentGraphemes(call.text).length).toBeGreaterThan(1);
    }
    const renderedHeadlineA = teluguCallsA.find((c) => c.text.includes('\u200C') || c.text.includes('\u200D'));
    expect(renderedHeadlineA).toBeDefined();

    const canvasB = document.createElement('canvas');
    const mockB = createSmokeCanvas2dContext();
    vi.spyOn(canvasB, 'getContext').mockReturnValue(mockB.ctx);
    await renderPosterToCanvas(canvasB, conceptResult.variantB, {
      skipFontLoad: true,
      previewMode: false,
      now: fixedNow,
    });

    expect(mockB.drawImageCalls.length).toBeGreaterThanOrEqual(1);
    const teluguCallsB = mockB.fillTextCalls.filter((c) => containsTelugu(c.text));
    expect(teluguCallsB.length).toBeGreaterThan(0);
    for (const call of teluguCallsB) {
      expect(call.filter).toBe('none');
      expect(call.text).toBe(normalizeTeluguNFC(call.text));
    }

    const artifactA = await renderPosterArtifact(conceptResult.variantA, {
      canvas: canvasA,
    });
    expect(artifactA.mimeType).toBe('image/png');
    expect(artifactA.blob.size).toBe(880_000);
    expect(artifactA.signature).toBe(getPosterConfigSignature(conceptResult.variantA));

    const whatsappGroupConfig = {
      ...conceptResult.variantA,
      formatId: 'whatsapp-group' as const,
      imageType: 'jpeg' as const,
    };
    const jpegArtifactA = await renderPosterArtifact(whatsappGroupConfig, {
      canvas: canvasA,
    });
    expect(jpegArtifactA.mimeType).toBe('image/jpeg');
    expect(jpegArtifactA.byteSize).toBeLessThanOrEqual(MAX_WHATSAPP_JPEG_BYTES);
    expect(jpegArtifactA.signature).toBe(getPosterConfigSignature(whatsappGroupConfig));

    // 4. Grief / Memorial dictated concept (offline/failing external APIs -> local IRV Bible + offline scenic)
    vi.stubGlobal('fetch', localBibleHandler);
    const condolenceVoice = cleanVoiceTranscript(
      'ప్రభువు నందు నిద్రించిన ప్రియుల జ్ఞాప కార్థం సంతాప సభ',
      'te-IN',
    );
    expect(condolenceVoice).toContain('జ్ఞాపకార్థం');
    const condolenceConcept = await generatePosterFromConcept(
      {
        conceptText: condolenceVoice,
        formatId: 'whatsapp-group',
        includeEnglishVerse: true,
        fetchOnlineBackdrop: true,
        brand,
      },
      { now: fixedNow },
    );

    expect(condolenceConcept.matchedRuleId).toBe('memorial-comfort');
    expect(condolenceConcept.usedApis).toEqual(['irv-bible', 'offline-scenic']);
    expect(condolenceConcept.variantA.templateId).toBe('condolence-memorial');
    expect(condolenceConcept.variantB.templateId).toBe('condolence-memorial');
    expect(condolenceConcept.variantA.themeId).toBe('dignified-slate');
    expect(condolenceConcept.variantB.themeId).toBe('dignified-slate');
    expect(condolenceConcept.variantA.showFooterCredit).toBe(false);
    expect(condolenceConcept.variantB.showFooterCredit).toBe(false);
    expect(condolenceConcept.variantA.footerCreditText).toBe('');
    expect(condolenceConcept.variantB.footerCreditText).toBe('');
    expect(condolenceConcept.variantA.visualEffects?.filterId).toBe('monochrome-grace');
    expect(condolenceConcept.variantA.visualEffects?.borderFrameId).toBe('solemn-ribbon');
    expect(condolenceConcept.variantB.visualEffects?.filterId).toBe('vintage-sepia');
    expect(condolenceConcept.variantB.visualEffects?.borderFrameId).toBe('minimal-modern');
  });
});
