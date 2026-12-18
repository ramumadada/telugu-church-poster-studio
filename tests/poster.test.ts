import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  containsTelugu,
  createDefaultPosterConfig,
  createOptimalABVariant,
  DEFAULT_VISUAL_EFFECTS,
  ensurePosterFontsLoaded,
  EXPORT_FORMATS,
  fitTextBlock,
  FONT_PAIRS,
  formatVerseDisplayText,
  getOptimalEffectsForTemplate,
  getPosterConfigSignature,
  getPosterDesignStyle,
  getSafeContentRect,
  getTimeOfDayBucket,
  JPEG_QUALITY_STEPS,
  MAX_WHATSAPP_JPEG_BYTES,
  normalizePosterText,
  PORTRAIT_FRAME_LIST,
  POSTER_BORDER_FRAME_LIST,
  POSTER_BORDER_FRAMES,
  POSTER_DESIGN_STYLE_LIST,
  POSTER_DESIGN_STYLES,
  POSTER_FILTER_LIST,
  POSTER_FILTERS,
  POSTER_THEMES,
  QUICK_HONORIFIC_CHIPS,
  buildQuickTimingChips,
  renderPosterArtifact,
  renderPosterToCanvas,
  resolveActiveFilter,
  resolveBorderFrame,
  resolveVisualEffects,
  segmentGraphemes,
  TELUGU_FONT_PROBE_TEXT,
  TEMPLATE_LIST,
  TIME_OF_DAY_OPTIONS,
  wrapTextByGrapheme,
} from '../src/lib/poster';
import type {
  ChurchBrandProfile,
  ExportFormatId,
  PhotoFrameStyle,
  PosterBorderFrameId,
  PosterDesignStyleId,
  PosterFilterId,
  PosterVisualEffects,
} from '../src/types/poster';

interface MockCanvasContextResult {
  ctx: CanvasRenderingContext2D;
  fillTextCalls: Array<{ text: string; x: number; y: number; font: string; filter: string }>;
  setLineDashCalls: number[][];
  drawImageCalls: unknown[][];
  filterHistory: string[];
}

function createMockCanvas2dContext(): MockCanvasContextResult {
  const fillTextCalls: Array<{ text: string; x: number; y: number; font: string; filter: string }> =
    [];
  const setLineDashCalls: number[][] = [];
  const drawImageCalls: unknown[][] = [];
  const filterHistory: string[] = [];

  let currentFont = '400 32px "Anek Telugu", sans-serif';
  let currentFilter = 'none';

  const extractFontPx = (font: string): number => {
    const match = /(\d+(?:\.\d+)?)px/.exec(font);
    return match ? Number(match[1]) : 24;
  };

  const makeGradient = () => ({
    addColorStop: vi.fn(),
  });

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
    beginPath: vi.fn(),
    closePath: vi.fn(),
    rect: vi.fn(),
    moveTo: vi.fn(),
    lineTo: vi.fn(),
    quadraticCurveTo: vi.fn(),
    arc: vi.fn(),
    ellipse: vi.fn(),
    translate: vi.fn(),
    scale: vi.fn(),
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
      const graphemes = segmentGraphemes(text);
      return { width: graphemes.length * px * 0.56 };
    }),
    fillText: vi.fn((text: string, x: number, y: number) => {
      fillTextCalls.push({ text, x, y, font: currentFont, filter: currentFilter });
    }),
  } as unknown as CanvasRenderingContext2D;

  return { ctx, fillTextCalls, setLineDashCalls, drawImageCalls, filterHistory };
}

function parseHexLuminance(hex: string): number {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) / 255;
  const g = parseInt(clean.slice(2, 4), 16) / 255;
  const b = parseInt(clean.slice(4, 6), 16) / 255;
  const linearize = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * linearize(r) + 0.7152 * linearize(g) + 0.0722 * linearize(b);
}

function contrastRatio(hexA: string, hexB: string): number {
  const lumA = parseHexLuminance(hexA);
  const lumB = parseHexLuminance(hexB);
  const bright = Math.max(lumA, lumB);
  const dark = Math.min(lumA, lumB);
  return (bright + 0.05) / (dark + 0.05);
}

function extractSolidRgbHex(color: string): string {
  if (color.startsWith('#') && color.length === 7) return color;
  const match = /rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)/.exec(color);
  if (!match) {
    throw new Error(`Expected hex or rgb color, received: ${color}`);
  }
  const toHex = (n: string) => Number(n).toString(16).padStart(2, '0');
  return `#${toHex(match[1])}${toHex(match[2])}${toHex(match[3])}`;
}

describe('Poster Formats & Safe Zones', () => {
  it('defines exact dimensions, safe zones, and bilingual labels for all 3 formats', () => {
    expect(EXPORT_FORMATS['whatsapp-status']).toMatchObject({
      width: 1080,
      height: 1920,
      aspectRatio: '9:16',
      labelEn: 'WhatsApp Status (9:16)',
      labelTe: 'వాట్సాప్ స్టేటస్',
      safeZones: { top: 180, bottom: 220, left: 72, right: 72 },
    });

    expect(EXPORT_FORMATS['whatsapp-group']).toMatchObject({
      width: 1080,
      height: 1350,
      aspectRatio: '4:5',
      labelEn: 'WhatsApp Group (4:5)',
      labelTe: 'వాట్సాప్ గ్రూప్',
      safeZones: { top: 84, bottom: 84, left: 68, right: 68 },
    });

    expect(EXPORT_FORMATS.square).toMatchObject({
      width: 1080,
      height: 1080,
      aspectRatio: '1:1',
      labelEn: 'Square (1:1)',
      labelTe: 'స్క్వేర్',
      safeZones: { top: 72, bottom: 72, left: 68, right: 68 },
    });

    const statusRect = getSafeContentRect(EXPORT_FORMATS['whatsapp-status']);
    expect(statusRect).toEqual({
      x: 72,
      y: 180,
      width: 936,
      height: 1520,
      right: 1008,
      bottom: 1700,
    });
  });
});

describe('Poster Themes & Self-Hosted Font Pairs', () => {
  it('provides all 5 high-contrast themes meeting >= 4.5:1 WCAG contrast', () => {
    const themeIds = Object.keys(POSTER_THEMES);
    expect(themeIds).toEqual([
      'royal-gold',
      'warm-sunrise',
      'deep-maroon',
      'emerald-ivory',
      'dignified-slate',
    ]);

    for (const theme of Object.values(POSTER_THEMES)) {
      expect(containsTelugu(theme.nameTe)).toBe(true);
      expect(theme.nameEn.length).toBeGreaterThan(3);

      const bgMid = theme.bgGradient[1];
      const cardBg = extractSolidRgbHex(theme.cardSurface);
      const verseBg = extractSolidRgbHex(theme.verseSurface);

      expect(contrastRatio(theme.headlineText, bgMid)).toBeGreaterThanOrEqual(7.0);
      expect(contrastRatio(theme.primaryText, cardBg)).toBeGreaterThanOrEqual(7.0);
      expect(contrastRatio(theme.secondaryText, bgMid)).toBeGreaterThanOrEqual(5.5);
      expect(contrastRatio(theme.verseText, verseBg)).toBeGreaterThanOrEqual(7.0);
      expect(contrastRatio(theme.verseReferenceText, verseBg)).toBeGreaterThanOrEqual(4.5);
      expect(contrastRatio(theme.badgeText, theme.badgeBg)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('defines all 4 self-hosted Telugu font pairs', () => {
    expect(Object.keys(FONT_PAIRS)).toEqual([
      'ramabhadra-anek',
      'anek-noto',
      'ramabhadra-mandali',
      'peddana-anek',
    ]);
    expect(FONT_PAIRS['ramabhadra-anek'].displayFont).toContain('Ramabhadra');
    expect(FONT_PAIRS['ramabhadra-anek'].bodyFont).toContain('Anek Telugu');
    expect(FONT_PAIRS['anek-noto'].bodyFont).toContain('Noto Sans Telugu');
    expect(FONT_PAIRS['ramabhadra-mandali'].bodyFont).toContain('Mandali');
    expect(FONT_PAIRS['peddana-anek'].displayFont).toContain('Peddana');
  });
});

describe('9 Cultural Poster Templates & Brand Defaults', () => {
  it('registers all 9 templates with field prompts and Telugu defaults', () => {
    expect(TEMPLATE_LIST.map((t) => t.id)).toEqual([
      'sunday-worship',
      'fasting-prayer',
      'all-night-prayer',
      'house-dedication',
      'revival-gospel',
      'vbs-announcement',
      'birthday-blessing',
      'condolence-memorial',
      'sermon-takeaway',
    ]);

    for (const spec of TEMPLATE_LIST) {
      expect(spec.primaryFields.length).toBeGreaterThanOrEqual(4);
      const config = createDefaultPosterConfig(spec.id);
      expect(config.templateId).toBe(spec.id);
      expect(containsTelugu(config.fields.eventTitleTe)).toBe(true);
      expect(containsTelugu(config.fields.verse.textTe)).toBe(true);
    }
  });

  it('enforces dignified-slate theme and showFooterCredit=false for condolence-memorial even with brand profile', () => {
    const brand: ChurchBrandProfile = {
      id: 'brand-1',
      churchNameTe: 'బేతేలు ప్రార్థనా మందిరం',
      churchNameEn: 'Bethel Prayer House',
      taglineTe: 'కృప మరియు సత్యము',
      taglineEn: 'Grace & Truth',
      pastorNameTe: 'పాస్టర్ కె. ఎలీషా గారు',
      pastorNameEn: 'Pastor K. Elisha',
      useDaivajanuluHonorific: true,
      pastorFrameStyle: 'circle',
      defaultTimings: 'ఆదివారం ఉదయం 9:00 గం||లకు',
      defaultAddress: 'బ్రాడీపేట, గుంటూరు',
      defaultPhone: '+91 99887 76655',
      preferredTheme: 'deep-maroon',
      preferredFontPair: 'peddana-anek',
      updatedAt: 1000,
    };

    const condolence = createDefaultPosterConfig('condolence-memorial', brand);
    expect(condolence.themeId).toBe('dignified-slate');
    expect(condolence.showFooterCredit).toBe(false);
    expect(condolence.footerCreditText).toBe('');
    expect(condolence.fields.churchNameTe).toBe('బేతేలు ప్రార్థనా మందిరం');

    const sunday = createDefaultPosterConfig('sunday-worship', brand);
    expect(sunday.themeId).toBe('deep-maroon');
    expect(sunday.showFooterCredit).toBe(true);
    expect(sunday.fields.speakerHonorific).toBe('దైవజనులు');
    expect(sunday.fields.speakerOrHonoreeName).toBe('పాస్టర్ కె. ఎలీషా గారు');
    expect(sunday.fields.venueOrAddress).toBe('బ్రాడీపేట, గుంటూరు');
    expect(sunday.fields.dateTimeLabel).toBe('ఆదివారం ఉదయం 9:00 గం||లకు');
  });

  it('includes 3 realistic Telugu sermon points and weekly application for sermon-takeaway', () => {
    const sermon = createDefaultPosterConfig('sermon-takeaway');
    expect(sermon.fields.sermonPoints).toHaveLength(3);
    for (const point of sermon.fields.sermonPoints) {
      expect(point.trim().length).toBeGreaterThan(10);
      expect(containsTelugu(point)).toBe(true);
    }
    expect(containsTelugu(sermon.fields.sermonApplication)).toBe(true);
  });
});

describe('Telugu Typography & Grapheme Wrapping Safety', () => {
  it('normalizes to NFC while preserving ZWJ/ZWNJ and segments conjuncts cleanly', () => {
    const sample = 'ఆదివారం\u200D క్ష శ్రీ స్త్రీ ప్రార్థన';
    const normalized = normalizePosterText(sample);
    expect(normalized).toBe(sample.normalize('NFC'));
    expect(normalized).toContain('\u200D');

    expect(segmentGraphemes('క్ష')).toEqual(['క్ష']);
    expect(segmentGraphemes('శ్రీ')).toEqual(['శ్రీ']);
    expect(segmentGraphemes('స్త్రీ')).toEqual(['స్త్రీ']);
    expect(segmentGraphemes('ప్రార్థన')).toEqual(['ప్రా', 'ర్థ', 'న']);
  });

  it('wraps on spaces first and never splits క్ష / శ్రీ / స్త్రీ / ప్రార్థన mid-akshara', () => {
    const { ctx } = createMockCanvas2dContext();
    ctx.font = '700 40px "Anek Telugu", sans-serif';

    const unbrokenToken = 'క్షశ్రీస్త్రీప్రార్థనదైవజనులు';
    const lines = wrapTextByGrapheme(ctx, unbrokenToken, 110);

    expect(lines.length).toBeGreaterThan(1);
    expect(lines.join('')).toBe(unbrokenToken);

    const atomicConjuncts = ['క్ష', 'శ్రీ', 'స్త్రీ', 'ప్రా', 'ర్థ'];
    for (const akshara of atomicConjuncts) {
      const appearsIntact = lines.some((line) => line.includes(akshara));
      expect(appearsIntact).toBe(true);
    }
  });

  it('enforces readable minimum font sizes (>=68px headline, >=32px verse/detail)', () => {
    const { ctx } = createMockCanvas2dContext();

    const headline = fitTextBlock(ctx, {
      text: 'మూడు దినముల ప్రత్యేక ఉజ్జీవ మరియు స్వస్థత మహా సువార్త సభలు',
      fontFamily: '"Ramabhadra", sans-serif',
      maxWidth: 900,
      maxLines: 2,
      startFontSize: 120,
      minFontSize: 40, // Even if caller passes 40, headline role locks >= 68px
      role: 'headline',
    });
    expect(headline.fontSize).toBeGreaterThanOrEqual(68);
    expect(headline.fontString).toContain('Noto Sans Telugu');

    const extremeHeadline = fitTextBlock(ctx, {
      text: 'అత్యంత సుదీర్ఘమైన ఆదివారం ఉజ్జీవ సువార్త ప్రార్థన మహా సభల ప్రత్యేక ఆహ్వానము క్షేమము',
      fontFamily: '"Ramabhadra", sans-serif',
      maxWidth: 420,
      maxLines: 2,
      startFontSize: 100,
      minFontSize: 30, // Must clamp to >= 68px for headline role
      role: 'headline',
    });
    expect(extremeHeadline.fontSize).toBe(68);
    expect(extremeHeadline.truncated).toBe(true);
    expect(extremeHeadline.lines).toHaveLength(2);
    expect(extremeHeadline.lines[1].endsWith('…')).toBe(true);

    const verse = fitTextBlock(ctx, {
      text: 'యెహోవా మందిరమునకు వెళ్లుదమని వారు నాతో చెప్పినప్పుడు నేను సంతోషించితిని.',
      fontFamily: '"Mandali", sans-serif',
      maxWidth: 860,
      maxLines: 2,
      startFontSize: 42,
      minFontSize: 20, // Verse role locks >= 32px
      role: 'verse',
    });
    expect(verse.fontSize).toBeGreaterThanOrEqual(32);

    const extremeVerse = fitTextBlock(ctx, {
      text: 'నా పేరు పెట్టబడిన నా జనులు తమ్మును తాము తగ్గించుకొని ప్రార్థన చేసి నా ముఖమును వెదకి వారి చెడు మార్గములను విడిచినయెడల నేను ఆకాశము నుండి విని వారి పాపమును క్షమించెదను.',
      fontFamily: '"Mandali", sans-serif',
      maxWidth: 420,
      maxLines: 2,
      startFontSize: 42,
      minFontSize: 18, // Must clamp to >= 32px for verse role
      role: 'verse',
    });
    expect(extremeVerse.fontSize).toBe(32);
    expect(extremeVerse.truncated).toBe(true);
  });

  it('formats Scripture verses cleanly without doubling internal or orphan quotes', () => {
    expect(formatVerseDisplayText('రండి సాగిలపడి ఆరాధన చేద్దాం.')).toBe(
      '“రండి సాగిలపడి ఆరాధన చేద్దాం.”',
    );
    expect(
      formatVerseDisplayText('దేవుడు ఆత్మ కాబట్టి ఆత్మతో ఆరాధించాలి.”'),
    ).toBe('“దేవుడు ఆత్మ కాబట్టి ఆత్మతో ఆరాధించాలి.”');
    expect(
      formatVerseDisplayText('యెహోవా ఇలా అంటున్నాడు, “నాదగ్గరికి తిరిగి రండి.”'),
    ).toBe('యెహోవా ఇలా అంటున్నాడు, “నాదగ్గరికి తిరిగి రండి.”');
    expect(normalizePosterText('ఆదివారం\u200B\uFEFF ఆరాధన\u200D')).toBe(
      'ఆదివారం ఆరాధన\u200D',
    );
  });

  it('calls document.fonts.load with explicit Telugu conjunct probe text and handles missing document.fonts', async () => {
    const loadMock = vi.fn<(_font: string, _text?: string) => Promise<FontFace[]>>(
      async () => [],
    );
    const originalFonts = Object.getOwnPropertyDescriptor(document, 'fonts');

    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: {
        load: loadMock,
        ready: Promise.resolve(),
      },
    });

    await ensurePosterFontsLoaded('ramabhadra-anek');
    expect(loadMock).toHaveBeenCalled();
    expect(loadMock.mock.calls.some((call) => call[1] === TELUGU_FONT_PROBE_TEXT)).toBe(true);
    expect(loadMock.mock.calls.some((call) => String(call[0]).includes('Ramabhadra'))).toBe(true);
    expect(loadMock.mock.calls.some((call) => String(call[0]).includes('Noto Sans Telugu'))).toBe(
      true,
    );

    // Missing document.fonts gracefully resolves without throwing
    Object.defineProperty(document, 'fonts', {
      configurable: true,
      value: undefined,
    });
    await expect(ensurePosterFontsLoaded('peddana-anek')).resolves.toBeUndefined();

    if (originalFonts) {
      Object.defineProperty(document, 'fonts', originalFonts);
    }
  });
});

describe('Canvas Renderer (`renderPosterToCanvas`)', () => {
  const originalImage = globalThis.Image;

  afterEach(() => {
    globalThis.Image = originalImage;
    vi.restoreAllMocks();
  });

  it('renders all 9 templates across all 3 formats using complete unsplit Telugu lines in fillText', async () => {
    const formats: ExportFormatId[] = ['whatsapp-status', 'whatsapp-group', 'square'];

    for (const spec of TEMPLATE_LIST) {
      for (const formatId of formats) {
        const config = createDefaultPosterConfig(spec.id);
        config.formatId = formatId;

        const mockCanvas = document.createElement('canvas');
        const { ctx, fillTextCalls } = createMockCanvas2dContext();
        vi.spyOn(mockCanvas, 'getContext').mockReturnValue(ctx);

        await renderPosterToCanvas(mockCanvas, config, { skipFontLoad: true, previewMode: false });

        expect(mockCanvas.width).toBe(EXPORT_FORMATS[formatId].width);
        expect(mockCanvas.height).toBe(EXPORT_FORMATS[formatId].height);

        // Critical HarfBuzz Telugu shaping rule: NEVER draw Telugu character-by-character
        const teluguCalls = fillTextCalls.filter((c) => containsTelugu(c.text));
        expect(teluguCalls.length).toBeGreaterThan(0);

        for (const call of teluguCalls) {
          expect(segmentGraphemes(call.text).length).toBeGreaterThan(1);
          expect(call.text).toBe(call.text.normalize('NFC'));
        }
      }
    }
  });

  it('renders sermon-takeaway points & application and omits footer credit for condolence-memorial', async () => {
    const sermonConfig = createDefaultPosterConfig('sermon-takeaway');
    const sermonCanvas = document.createElement('canvas');
    const sermonMock = createMockCanvas2dContext();
    vi.spyOn(sermonCanvas, 'getContext').mockReturnValue(sermonMock.ctx);

    await renderPosterToCanvas(sermonCanvas, sermonConfig, {
      skipFontLoad: true,
      previewMode: false,
    });

    const drawnSermonText = sermonMock.fillTextCalls.map((c) => c.text).join('\n');
    expect(drawnSermonText).toContain('శ్రమలలో భయపడకు');
    expect(drawnSermonText).toContain('విశ్వాసముతో వేచి ఉండు');
    expect(drawnSermonText).toContain('కృతజ్ఞతతో స్తుతించు');
    expect(drawnSermonText).toContain('ఈ వారపు అన్వయం');

    const condolenceConfig = createDefaultPosterConfig('condolence-memorial');
    const condolenceCanvas = document.createElement('canvas');
    const condolenceMock = createMockCanvas2dContext();
    vi.spyOn(condolenceCanvas, 'getContext').mockReturnValue(condolenceMock.ctx);

    await renderPosterToCanvas(condolenceCanvas, condolenceConfig, {
      skipFontLoad: true,
      previewMode: false,
    });

    const drawnCondolenceText = condolenceMock.fillTextCalls.map((c) => c.text).join('\n');
    expect(drawnCondolenceText).not.toContain('Poster Studio');
  });

  it('draws safe-zone dashed guides only in previewMode=true and never during export', async () => {
    const config = createDefaultPosterConfig('sunday-worship');
    config.formatId = 'whatsapp-status';
    config.showSafeZones = true;

    const previewCanvas = document.createElement('canvas');
    const previewMock = createMockCanvas2dContext();
    vi.spyOn(previewCanvas, 'getContext').mockReturnValue(previewMock.ctx);

    await renderPosterToCanvas(previewCanvas, config, { skipFontLoad: true, previewMode: true });
    expect(previewMock.setLineDashCalls.some((dash) => dash.length === 2)).toBe(true);

    const exportCanvas = document.createElement('canvas');
    const exportMock = createMockCanvas2dContext();
    vi.spyOn(exportCanvas, 'getContext').mockReturnValue(exportMock.ctx);

    await renderPosterToCanvas(exportCanvas, config, { skipFontLoad: true, previewMode: false });
    expect(exportMock.setLineDashCalls.some((dash) => dash.length === 2)).toBe(false);
  });

  it('crops portrait images with aspect-fill math when photo is supplied and omits box cleanly when absent', async () => {
    class MockLoadedImage {
      naturalWidth = 800;
      naturalHeight = 1200;
      width = 800;
      height = 1200;
      complete = true;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_val: string) {
        queueMicrotask(() => this.onload?.());
      }
    }

    globalThis.Image = MockLoadedImage as unknown as typeof Image;

    const withPhoto = createDefaultPosterConfig('birthday-blessing');
    withPhoto.fields.portraitDataUrl = 'data:image/png;base64,iVBORw0KGgo=';
    withPhoto.fields.portraitFrameStyle = 'arch';

    const photoCanvas = document.createElement('canvas');
    const photoMock = createMockCanvas2dContext();
    vi.spyOn(photoCanvas, 'getContext').mockReturnValue(photoMock.ctx);

    await renderPosterToCanvas(photoCanvas, withPhoto, { skipFontLoad: true });
    expect(photoMock.drawImageCalls.length).toBe(1);
    // 9-arg drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh) confirms source cropping
    expect(photoMock.drawImageCalls[0]).toHaveLength(9);

    // Without photo: drawImage not called, speaker nameplate still rendered
    const withoutPhoto = createDefaultPosterConfig('birthday-blessing');
    withoutPhoto.fields.portraitDataUrl = undefined;
    const noPhotoCanvas = document.createElement('canvas');
    const noPhotoMock = createMockCanvas2dContext();
    vi.spyOn(noPhotoCanvas, 'getContext').mockReturnValue(noPhotoMock.ctx);

    await renderPosterToCanvas(noPhotoCanvas, withoutPhoto, { skipFontLoad: true });
    expect(noPhotoMock.drawImageCalls.length).toBe(0);
    expect(noPhotoMock.fillTextCalls.map((c) => c.text).join(' ')).toContain('శామ్యూల్');
  });
});

describe('Pre-Rendered Exporter & JPEG 1 MB Guard', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('produces deterministic signatures ignoring updatedAt/showSafeZones and invalidating on visual edits', () => {
    const a = createDefaultPosterConfig('sunday-worship');
    const b = structuredClone(a);
    b.id = 'different-draft-id';
    b.updatedAt = a.updatedAt + 99999;
    b.showSafeZones = !a.showSafeZones;

    expect(getPosterConfigSignature(a)).toBe(getPosterConfigSignature(b));

    const c = structuredClone(a);
    c.themeId = 'deep-maroon';
    expect(getPosterConfigSignature(c)).not.toBe(getPosterConfigSignature(a));

    const d = structuredClone(a);
    d.fields.eventTitleTe = 'ప్రత్యేక ఆరాధన';
    expect(getPosterConfigSignature(d)).not.toBe(getPosterConfigSignature(a));
  });

  it('exports PNG artifact at exact dimensions with File & objectUrl', async () => {
    const config = createDefaultPosterConfig('sunday-worship');
    config.formatId = 'whatsapp-status';
    config.imageType = 'png';

    const mockCanvas = document.createElement('canvas');
    const { ctx } = createMockCanvas2dContext();
    vi.spyOn(mockCanvas, 'getContext').mockReturnValue(ctx);
    vi.spyOn(mockCanvas, 'toBlob').mockImplementation((callback, type) => {
      callback(new Blob([new Uint8Array(2048)], { type: type ?? 'image/png' }));
    });

    const artifact = await renderPosterArtifact(config, {
      canvas: mockCanvas,
      skipFontLoad: true,
    });

    expect(artifact.width).toBe(1080);
    expect(artifact.height).toBe(1920);
    expect(artifact.mimeType).toBe('image/png');
    expect(artifact.file.name).toBe('telugu-church-sunday-worship-whatsapp-status.png');
    expect(artifact.qualityUsed).toBeUndefined();
    expect(artifact.byteSize).toBe(2048);
    expect(artifact.objectUrl).toBeTruthy();
    expect(artifact.signature).toBe(getPosterConfigSignature(config));
  });

  it('steps JPEG quality (0.82 -> 0.75 -> 0.68) automatically until <= 1 MB', async () => {
    const config = createDefaultPosterConfig('revival-gospel');
    config.formatId = 'whatsapp-group';
    config.imageType = 'jpeg';

    const mockCanvas = document.createElement('canvas');
    const { ctx } = createMockCanvas2dContext();
    vi.spyOn(mockCanvas, 'getContext').mockReturnValue(ctx);

    const qualitiesAttempted: Array<number | undefined> = [];
    vi.spyOn(mockCanvas, 'toBlob').mockImplementation((callback, type, quality) => {
      qualitiesAttempted.push(quality);
      // Simulate first two qualities exceeding 1 MB, and 0.68 fitting under 1 MB
      const size =
        quality !== undefined && quality >= 0.75
          ? MAX_WHATSAPP_JPEG_BYTES + 250_000
          : MAX_WHATSAPP_JPEG_BYTES - 120_000;
      callback(new Blob([new Uint8Array(size)], { type: type ?? 'image/jpeg' }));
    });

    const artifact = await renderPosterArtifact(config, {
      canvas: mockCanvas,
      skipFontLoad: true,
    });

    expect(qualitiesAttempted).toEqual([...JPEG_QUALITY_STEPS]);
    expect(artifact.mimeType).toBe('image/jpeg');
    expect(artifact.qualityUsed).toBe(0.68);
    expect(artifact.byteSize).toBeLessThanOrEqual(MAX_WHATSAPP_JPEG_BYTES);
    expect(artifact.file.name).toBe('telugu-church-revival-gospel-whatsapp-group.jpg');
  });

  it('stops stepping JPEG quality early when initial 0.82 export is already <= 1 MB', async () => {
    const config = createDefaultPosterConfig('birthday-blessing');
    config.formatId = 'square';
    config.imageType = 'jpeg';

    const mockCanvas = document.createElement('canvas');
    const { ctx } = createMockCanvas2dContext();
    vi.spyOn(mockCanvas, 'getContext').mockReturnValue(ctx);

    const qualitiesAttempted: Array<number | undefined> = [];
    vi.spyOn(mockCanvas, 'toBlob').mockImplementation((callback, type, quality) => {
      qualitiesAttempted.push(quality);
      callback(new Blob([new Uint8Array(450_000)], { type: type ?? 'image/jpeg' }));
    });

    const artifact = await renderPosterArtifact(config, {
      canvas: mockCanvas,
      skipFontLoad: true,
    });

    expect(qualitiesAttempted).toEqual([0.82]);
    expect(artifact.qualityUsed).toBe(0.82);
    expect(artifact.byteSize).toBe(450_000);
  });

  it('invalidates signature when visualEffects or customBackgroundAttribution change', () => {
    const base = createDefaultPosterConfig('sunday-worship');
    const changedFilter = structuredClone(base);
    changedFilter.visualEffects = {
      ...(base.visualEffects as PosterVisualEffects),
      filterId: 'golden-hour',
    };
    expect(getPosterConfigSignature(changedFilter)).not.toBe(getPosterConfigSignature(base));

    const changedBorder = structuredClone(base);
    changedBorder.visualEffects = {
      ...(base.visualEffects as PosterVisualEffects),
      borderFrameId: 'floating-glass',
    };
    expect(getPosterConfigSignature(changedBorder)).not.toBe(getPosterConfigSignature(base));

    const changedAttr = structuredClone(base);
    changedAttr.customBackgroundAttribution = 'Photo by Wikimedia Commons';
    expect(getPosterConfigSignature(changedAttr)).not.toBe(getPosterConfigSignature(base));

    const changedDesignStyle = structuredClone(base);
    changedDesignStyle.visualEffects = {
      ...(base.visualEffects as PosterVisualEffects),
      designStyleId: 'minimal-bold-type',
    };
    expect(getPosterConfigSignature(changedDesignStyle)).not.toBe(getPosterConfigSignature(base));
  });
});

describe('Time-Aware Secular Filters & Border/Portrait Frames', () => {
  const originalImage = globalThis.Image;

  afterEach(() => {
    globalThis.Image = originalImage;
    vi.restoreAllMocks();
  });

  it('maps clock hours accurately into dawn, daylight, sunset, and night buckets', () => {
    expect(getTimeOfDayBucket(new Date(2026, 0, 1, 5, 0))).toBe('dawn');
    expect(getTimeOfDayBucket(new Date(2026, 0, 1, 9, 59))).toBe('dawn');
    expect(getTimeOfDayBucket(new Date(2026, 0, 1, 10, 0))).toBe('daylight');
    expect(getTimeOfDayBucket(new Date(2026, 0, 1, 15, 30))).toBe('daylight');
    expect(getTimeOfDayBucket(new Date(2026, 0, 1, 16, 0))).toBe('sunset');
    expect(getTimeOfDayBucket(new Date(2026, 0, 1, 18, 45))).toBe('sunset');
    expect(getTimeOfDayBucket(new Date(2026, 0, 1, 19, 0))).toBe('night');
    expect(getTimeOfDayBucket(new Date(2026, 0, 1, 2, 15))).toBe('night');
  });

  it('defines all 5 design styles, 12 filters, 5 time options, 10 border frames, and 9 portrait frames with bilingual labels', () => {
    expect(TIME_OF_DAY_OPTIONS.map((o) => o.id)).toEqual([
      'auto',
      'dawn',
      'daylight',
      'sunset',
      'night',
    ]);
    expect(POSTER_DESIGN_STYLE_LIST.map((s) => s.id)).toEqual([
      'classic-sanctuary',
      'modern-split-hero',
      'editorial-glass',
      'minimal-bold-type',
      'festive-ribbon',
    ]);
    expect(Object.keys(POSTER_DESIGN_STYLES)).toHaveLength(5);
    expect(DEFAULT_VISUAL_EFFECTS.designStyleId).toBe('classic-sanctuary');
    expect(getPosterDesignStyle(undefined).id).toBe('classic-sanctuary');

    expect(POSTER_FILTER_LIST).toHaveLength(12);
    expect(Object.keys(POSTER_FILTERS)).toHaveLength(12);
    expect(POSTER_FILTERS['festive-sparkle']).toBeDefined();
    expect(POSTER_FILTERS['royal-velvet']).toBeDefined();
    expect(POSTER_FILTERS['crisp-hdr']).toBeDefined();
    expect(POSTER_FILTERS['vintage-sepia']).toBeDefined();

    expect(POSTER_BORDER_FRAME_LIST).toHaveLength(10);
    expect(Object.keys(POSTER_BORDER_FRAMES)).toHaveLength(10);
    expect(POSTER_BORDER_FRAMES['christmas-star-rays']).toBeDefined();
    expect(POSTER_BORDER_FRAMES['easter-halo-arch']).toBeDefined();
    expect(POSTER_BORDER_FRAMES['royal-filigree']).toBeDefined();

    expect(PORTRAIT_FRAME_LIST.map((f) => f.id)).toEqual([
      'circle',
      'arch',
      'rounded',
      'oval',
      'octagon',
      'polaroid',
      'double-ring',
      'starburst-crest',
      'none',
    ]);

    for (const item of [
      ...POSTER_DESIGN_STYLE_LIST,
      ...POSTER_FILTER_LIST,
      ...POSTER_BORDER_FRAME_LIST,
      ...PORTRAIT_FRAME_LIST,
    ]) {
      expect(containsTelugu(item.nameTe)).toBe(true);
      expect(item.nameEn.length).toBeGreaterThan(2);
    }
  });

  it('resolves auto-time dynamically across Dawn, Daylight, Sunset, and Night and scales by intensity', () => {
    const baseEffects: PosterVisualEffects = {
      filterId: 'auto-time',
      timeOfDayMode: 'auto',
      filterIntensity: 80,
      backdropScrim: 45,
      backdropBlur: 2,
      borderFrameId: 'auto-optimal',
    };

    const dawn = resolveActiveFilter(baseEffects, new Date(2026, 0, 1, 6, 30));
    expect(dawn.timeBucket).toBe('dawn');
    expect(dawn.resolvedFilterId).toBe('soft-glow');
    expect(dawn.cssFilter).toContain('brightness(');

    const daylight = resolveActiveFilter(baseEffects, new Date(2026, 0, 1, 12, 0));
    expect(daylight.timeBucket).toBe('daylight');
    expect(daylight.resolvedFilterId).toBe('matte-editorial');

    const sunset = resolveActiveFilter(baseEffects, new Date(2026, 0, 1, 17, 15));
    expect(sunset.timeBucket).toBe('sunset');
    expect(sunset.resolvedFilterId).toBe('golden-hour');

    const night = resolveActiveFilter(baseEffects, new Date(2026, 0, 1, 21, 0));
    expect(night.timeBucket).toBe('night');
    expect(night.resolvedFilterId).toBe('midnight-indigo');

    // Explicit timeOfDayMode overrides clock
    const forcedSunset = resolveActiveFilter(
      { ...baseEffects, timeOfDayMode: 'sunset' },
      new Date(2026, 0, 1, 22, 0),
    );
    expect(forcedSunset.timeBucket).toBe('sunset');
    expect(forcedSunset.resolvedFilterId).toBe('golden-hour');

    // Zero intensity produces clean neutral cssFilter
    const zeroed = resolveActiveFilter(
      { ...baseEffects, filterId: 'golden-hour', filterIntensity: 0 },
    );
    expect(zeroed.cssFilter).toBe('none');
    expect(zeroed.vignetteStrength).toBe(0);
    expect(zeroed.tintRgba).toBe('rgba(0, 0, 0, 0)');
  });

  it('provides template-optimal effects and populates them in createDefaultPosterConfig', () => {
    const condolenceFx = getOptimalEffectsForTemplate('condolence-memorial');
    expect(condolenceFx.filterId).toBe('monochrome-grace');
    expect(condolenceFx.borderFrameId).toBe('solemn-ribbon');

    expect(resolveBorderFrame('auto-optimal', 'sermon-takeaway')).toBe('floating-glass');
    expect(resolveBorderFrame('auto-optimal', 'sunday-worship')).toBe('arch-sanctuary');
    expect(resolveBorderFrame('minimal-modern', 'sunday-worship')).toBe('minimal-modern');

    for (const spec of TEMPLATE_LIST) {
      const cfg = createDefaultPosterConfig(spec.id);
      expect(cfg.visualEffects).toBeDefined();
      expect(cfg.visualEffects?.designStyleId).toBeDefined();
    }

    const legacyCfg = createDefaultPosterConfig('sunday-worship');
    if (legacyCfg.visualEffects) {
      delete legacyCfg.visualEffects.designStyleId;
    }
    expect(resolveVisualEffects(legacyCfg).designStyleId).toBe('classic-sanctuary');
  });

  it('renders all 5 design styles, all 12 filters, all 10 border frames, and all 9 portrait frame shapes cleanly without blurring or splitting Telugu text', async () => {
    class MockLoadedImage {
      naturalWidth = 1000;
      naturalHeight = 1200;
      width = 1000;
      height = 1200;
      complete = true;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_val: string) {
        queueMicrotask(() => this.onload?.());
      }
    }

    globalThis.Image = MockLoadedImage as unknown as typeof Image;

    const designStyles: PosterDesignStyleId[] = POSTER_DESIGN_STYLE_LIST.map((s) => s.id);
    const filterIds: PosterFilterId[] = POSTER_FILTER_LIST.map((f) => f.id);
    const borderFrames: PosterBorderFrameId[] = POSTER_BORDER_FRAME_LIST.map((b) => b.id);
    const portraitFrames: PhotoFrameStyle[] = PORTRAIT_FRAME_LIST.map((p) => p.id);
    const formats: ExportFormatId[] = ['whatsapp-status', 'whatsapp-group', 'square'];

    const totalCases = Math.max(
      designStyles.length,
      filterIds.length,
      borderFrames.length,
      portraitFrames.length,
    );

    for (let i = 0; i < totalCases; i += 1) {
      const designStyleId = designStyles[i % designStyles.length];
      const filterId = filterIds[i % filterIds.length];
      const borderFrameId = borderFrames[i % borderFrames.length];
      const portraitFrameStyle = portraitFrames[i % portraitFrames.length];
      const formatId = formats[i % formats.length];

      const config = createDefaultPosterConfig('sunday-worship');
      config.formatId = formatId;
      config.customBackgroundDataUrl = 'data:image/png;base64,iVBORw0KGgo=';
      config.fields.portraitDataUrl = 'data:image/png;base64,iVBORw0KGgo=';
      config.fields.showPortrait = portraitFrameStyle !== 'none';
      config.fields.portraitFrameStyle = portraitFrameStyle;
      config.visualEffects = {
        filterId,
        timeOfDayMode: 'sunset',
        filterIntensity: 75,
        backdropScrim: 48,
        backdropBlur: 4,
        borderFrameId,
        designStyleId,
      };

      const canvas = document.createElement('canvas');
      const { ctx, fillTextCalls, drawImageCalls, filterHistory } = createMockCanvas2dContext();
      vi.spyOn(canvas, 'getContext').mockReturnValue(ctx);

      await renderPosterToCanvas(canvas, config, { skipFontLoad: true, previewMode: false });

      expect(drawImageCalls.length).toBe(portraitFrameStyle === 'none' ? 1 : 2);
      expect(filterHistory.some((f) => f.includes('blur(4px)'))).toBe(true);
      const teluguCalls = fillTextCalls.filter((c) => containsTelugu(c.text));
      expect(teluguCalls.length).toBeGreaterThan(0);
      for (const call of teluguCalls) {
        expect(call.filter).toBe('none');
        expect(segmentGraphemes(call.text).length).toBeGreaterThan(1);
      }
    }
  });
});

describe('A/B Variant Generator (`createOptimalABVariant`)', () => {
  it('generates genuinely distinct Option B across all 9 templates while preserving copy and condolence dignity', () => {
    const fixedTime = new Date(2026, 0, 1, 17, 30);

    for (const spec of TEMPLATE_LIST) {
      const optionA = createDefaultPosterConfig(spec.id);
      optionA.fields.portraitDataUrl = 'data:image/png;base64,iVBORw0KGgo=';
      optionA.customBackgroundDataUrl = 'data:image/png;base64,iVBORw0KGgo=';

      const optionB = createOptimalABVariant(optionA, fixedTime);

      // Copy & brand assets preserved identically
      expect(optionB.templateId).toBe(optionA.templateId);
      expect(optionB.formatId).toBe(optionA.formatId);
      expect(optionB.fields.eventTitleTe).toBe(optionA.fields.eventTitleTe);
      expect(optionB.fields.verse.textTe).toBe(optionA.fields.verse.textTe);
      expect(optionB.fields.contactPhone).toBe(optionA.fields.contactPhone);
      expect(optionB.fields.portraitDataUrl).toBe(optionA.fields.portraitDataUrl);
      expect(optionB.customBackgroundDataUrl).toBe(optionA.customBackgroundDataUrl);

      // Signature differs cleanly
      expect(getPosterConfigSignature(optionB)).not.toBe(getPosterConfigSignature(optionA));

      const effectsA = optionA.visualEffects as PosterVisualEffects;
      const effectsB = optionB.visualEffects as PosterVisualEffects;
      expect(effectsB.designStyleId).toBeDefined();
      expect(effectsB.designStyleId).not.toBe(effectsA.designStyleId);
      expect(resolveBorderFrame(effectsB.borderFrameId, optionB.templateId)).not.toBe(
        resolveBorderFrame(effectsA.borderFrameId, optionA.templateId),
      );
      expect(resolveActiveFilter(effectsB, fixedTime).resolvedFilterId).not.toBe(
        resolveActiveFilter(effectsA, fixedTime).resolvedFilterId,
      );

      if (spec.id === 'condolence-memorial') {
        expect(optionB.themeId).toBe('dignified-slate');
        expect(optionB.showFooterCredit).toBe(false);
        expect(optionB.footerCreditText).toBe('');
      } else {
        expect(optionB.themeId).not.toBe(optionA.themeId);
      }

      if (optionA.fields.portraitFrameStyle !== 'none') {
        expect(optionB.fields.portraitFrameStyle).not.toBe(optionA.fields.portraitFrameStyle);
      }
    }
  });

  it('builds NFC-safe 1-tap timing presets anchored to upcoming Sunday and Friday', () => {
    // Wednesday 2026-12-16 -> next Sunday is 20 Dec, next Friday is 18 Dec
    const wednesday = new Date(2026, 11, 16);
    const chips = buildQuickTimingChips(wednesday);
    expect(chips).toHaveLength(4);
    expect(chips[0]?.chipLabelTe).toContain('20 Dec');
    expect(chips[1]?.chipLabelTe).toContain('18 Dec');
    for (const chip of chips) {
      expect(chip.value).toBe(chip.value.normalize('NFC'));
    }
    expect(QUICK_HONORIFIC_CHIPS).toContain('దైవజనులు');
    expect(QUICK_HONORIFIC_CHIPS).toContain('పాస్టర్');
  });
});
