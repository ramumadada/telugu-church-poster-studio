import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  clearFreeBackgroundCache,
  getRecommendedBackdropsForTemplate,
  OFFLINE_SCENIC_BACKDROPS,
} from '../src/lib/backgrounds';
import { clearBibleCache } from '../src/lib/bible';
import {
  CONCEPT_INTENT_RULES,
  CONCEPT_QUICK_PRESETS,
  expandConceptKeywordsFreeApi,
  extractExplicitVerseReference,
  generatePosterFromConcept,
  matchConceptRule,
  translateConceptFreeApi,
} from '../src/lib/concepts';
import { createDefaultBrandProfile } from '../src/lib/storage/brandVault';
import { clearGenAiSettings, saveGenAiSettings } from '../src/lib/showcase';
import { containsTelugu } from '../src/lib/telugu';
import type { BibleBookData, TemplateId } from '../src/types/poster';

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

async function publicPath(relPath: string): Promise<string> {
  const nodePath = await importBuiltin<NodePath>('node:path');
  const proc = (globalThis as unknown as { process: { cwd(): string } }).process;
  return nodePath.resolve(proc.cwd(), 'public', relPath.replace(/^\/+/, ''));
}

function makeJsonResponse(data: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ 'content-type': 'application/json' }),
    json: async () => data,
  } as unknown as Response;
}

function makeBlobResponse(
  blob: Blob,
  status = 200,
  contentType = blob.type || 'image/jpeg',
): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ 'content-type': contentType }),
    blob: async () => blob,
  } as unknown as Response;
}

function stubCanvasAndImageForBackdropImport(): void {
  const originalCreateElement = document.createElement.bind(document);
  vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
    const el = originalCreateElement(tagName);
    if (tagName.toLowerCase() === 'canvas') {
      const canvas = el as HTMLCanvasElement;
      vi.spyOn(canvas, 'getContext').mockReturnValue({
        drawImage: vi.fn(),
        clearRect: vi.fn(),
        fillRect: vi.fn(),
        fillStyle: '',
      } as unknown as CanvasRenderingContext2D);
      vi.spyOn(canvas, 'toDataURL').mockReturnValue(
        'data:image/jpeg;base64,MOCK_CONCEPT_BACKDROP',
      );
    }
    return el;
  });

  class MockImage {
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    naturalWidth = 1600;
    naturalHeight = 1200;
    width = 1600;
    height = 1200;
    set src(_value: string) {
      queueMicrotask(() => this.onload?.());
    }
  }
  vi.stubGlobal('Image', MockImage);
}

async function createLocalBibleResponse(urlStr: string): Promise<Response> {
  const fs = await importBuiltin<NodeFs>('node:fs');
  const filePath = await publicPath(urlStr);
  if (!fs.existsSync(filePath)) {
    return new Response('Not Found', { status: 404 });
  }
  const body = fs.readFileSync(filePath, 'utf8');
  return new Response(body, {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

describe('conceptCatalog (curated presets & 30+ Christian intent rules)', () => {
  it('provides at least 10 NFC-normalized Telugu+English quick presets and 30+ verified Bible rules', async () => {
    const fs = await importBuiltin<NodeFs>('node:fs');

    expect(CONCEPT_QUICK_PRESETS.length).toBeGreaterThanOrEqual(10);
    for (const preset of CONCEPT_QUICK_PRESETS) {
      expect(containsTelugu(preset.labelTe)).toBe(true);
      expect(preset.labelTe).toBe(preset.labelTe.normalize('NFC'));
      expect(preset.labelEn.trim().length).toBeGreaterThan(3);
      expect(preset.conceptText.trim().length).toBeGreaterThan(3);
    }

    expect(CONCEPT_INTENT_RULES.length).toBeGreaterThanOrEqual(30);

    for (const rule of CONCEPT_INTENT_RULES) {
      expect(containsTelugu(rule.headlineTe)).toBe(true);
      expect(rule.headlineTe).toBe(rule.headlineTe.normalize('NFC'));
      expect(rule.subtitleTe).toBe(rule.subtitleTe.normalize('NFC'));
      expect(rule.visualQuery.trim().length).toBeGreaterThan(2);
      expect(rule.candidateVerses.length).toBeGreaterThanOrEqual(3);
      expect(rule.fallbackVerse.source).toBe('irv-te');
      expect(rule.fallbackVerse.textTe).toBe(rule.fallbackVerse.textTe.normalize('NFC'));

      if (rule.templateId === 'sermon-takeaway') {
        expect(rule.sermonPointsTe).toHaveLength(3);
        expect(rule.sermonApplicationTe?.length).toBeGreaterThan(10);
      }

      // Verify candidate verses actually exist in local 66-book IRV Telugu & KJV JSONs
      for (const ref of rule.candidateVerses) {
        const teFile = await publicPath(`bible/irv-te/${ref.bookCode}.json`);
        const enFile = await publicPath(`bible/en-kjv/${ref.bookCode}.json`);
        expect(fs.existsSync(teFile), `Missing IRV ${ref.bookCode}`).toBe(true);
        expect(fs.existsSync(enFile), `Missing KJV ${ref.bookCode}`).toBe(true);

        const teData = JSON.parse(fs.readFileSync(teFile, 'utf8')) as BibleBookData;
        const enData = JSON.parse(fs.readFileSync(enFile, 'utf8')) as BibleBookData;
        const end = ref.verseEnd ?? ref.verseStart;
        for (let v = ref.verseStart; v <= end; v += 1) {
          expect(
            teData.chapters[String(ref.chapter)]?.[String(v)],
            `Missing IRV ${ref.bookCode} ${ref.chapter}:${v}`,
          ).toBeTruthy();
          expect(
            enData.chapters[String(ref.chapter)]?.[String(v)],
            `Missing KJV ${ref.bookCode} ${ref.chapter}:${v}`,
          ).toBeTruthy();
        }
      }
    }
  });

  it('routes all 10 quick-preset concepts to their expected templates', () => {
    for (const preset of CONCEPT_QUICK_PRESETS) {
      const rule = matchConceptRule({
        directTexts: [preset.conceptText],
      });
      expect(
        rule.templateId,
        `Preset ${preset.id} mapped to ${rule.id} (${rule.templateId})`,
      ).toBe(preset.suggestedTemplateId);
    }
  });
});

describe('Free CORS API clients (MyMemory & Datamuse)', () => {
  beforeEach(() => {
    vi.stubGlobal('navigator', { onLine: true });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('translates en|te and te|en via MyMemory and rejects warning/rate-limit payloads cleanly', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        makeJsonResponse({
          responseStatus: 200,
          quotaFinished: false,
          responseData: {
            translatedText: 'యువజన ఉజ్జీవ అగ్ని &amp; ప్రార్థన'.normalize('NFD'),
          },
        }),
      )
      .mockResolvedValueOnce(
        makeJsonResponse({
          responseStatus: 200,
          responseData: {
            translatedText: 'Family Blessing Fasting Prayer',
          },
        }),
      )
      .mockResolvedValueOnce(
        makeJsonResponse({
          responseStatus: 200,
          quotaFinished: false,
          responseData: {
            translatedText:
              'MYMEMORY WARNING: YOU USED ALL AVAILABLE FREE TRANSLATIONS FOR TODAY.',
          },
        }),
      )
      .mockResolvedValueOnce(
        makeJsonResponse({
          responseStatus: 429,
          quotaFinished: true,
          responseData: { translatedText: 'Too many requests' },
        }),
      );

    vi.stubGlobal('fetch', fetchMock);

    const teResult = await translateConceptFreeApi('Youth Revival Fire', 'en|te');
    expect(teResult).toBe('యువజన ఉజ్జీవ అగ్ని & ప్రార్థన'.normalize('NFC'));
    expect(fetchMock.mock.calls[0]?.[0]).toContain(
      'https://api.mymemory.translated.net/get?q=Youth%20Revival%20Fire&langpair=en|te',
    );

    const enResult = await translateConceptFreeApi(
      'కుటుంబ ఆశీర్వాద ఉపవాస ప్రార్థన',
      'te|en',
    );
    expect(enResult).toBe('Family Blessing Fasting Prayer');

    const warningResult = await translateConceptFreeApi('Grace', 'en|te');
    expect(warningResult).toBeNull();

    const quotaResult = await translateConceptFreeApi('Peace', 'en|te');
    expect(quotaResult).toBeNull();
  });

  it('expands English topics via Datamuse and respects timeouts & offline mode', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(
      makeJsonResponse([
        { word: 'Awakening', score: 980 },
        { word: 'renewal', score: 910 },
        { word: 'awakening', score: 900 }, // duplicate lowercase
        { word: 'flame', score: 850 },
        { word: '123-invalid', score: 100 },
      ]),
    );
    vi.stubGlobal('fetch', fetchMock);

    const keywords = await expandConceptKeywordsFreeApi('Youth Revival Fire');
    expect(keywords).toEqual(['awakening', 'renewal', 'flame']);
    expect(fetchMock.mock.calls[0]?.[0]).toContain(
      'https://api.datamuse.com/words?ml=Youth%20Revival%20Fire&max=6',
    );

    // Timeout enforcement even if fetch never settles
    vi.stubGlobal(
      'fetch',
      vi.fn(() => new Promise(() => {})),
    );
    await expect(
      translateConceptFreeApi('Hope', 'en|te', { timeoutMs: 25 }),
    ).resolves.toBeNull();
    await expect(
      expandConceptKeywordsFreeApi('Hope', { timeoutMs: 25 }),
    ).resolves.toEqual([]);

    // Offline short-circuits without invoking fetch
    const offlineFetch = vi.fn();
    vi.stubGlobal('fetch', offlineFetch);
    vi.stubGlobal('navigator', { onLine: false });
    await expect(translateConceptFreeApi('Hope', 'en|te')).resolves.toBeNull();
    await expect(expandConceptKeywordsFreeApi('Hope')).resolves.toEqual([]);
    expect(offlineFetch).not.toHaveBeenCalled();
  });
});

describe('extractExplicitVerseReference', () => {
  it('extracts standalone and embedded Telugu & English Bible references without confusing times', () => {
    const johnTe = extractExplicitVerseReference('యోహాను 3:16');
    expect(johnTe?.parsed.book.code).toBe('43-JHN');
    expect(johnTe?.parsed.chapter).toBe(3);
    expect(johnTe?.parsed.verseStart).toBe(16);
    expect(johnTe?.remainderText).toBe('');

    const psalmTe = extractExplicitVerseReference('కీర్తనలు 23:1');
    expect(psalmTe?.parsed.book.code).toBe('19-PSA');
    expect(psalmTe?.parsed.chapter).toBe(23);
    expect(psalmTe?.parsed.verseStart).toBe(1);

    const peaceRef = extractExplicitVerseReference('Peace from John 14:27');
    expect(peaceRef?.parsed.book.code).toBe('43-JHN');
    expect(peaceRef?.parsed.chapter).toBe(14);
    expect(peaceRef?.parsed.verseStart).toBe(27);
    expect(peaceRef?.remainderText).toBe('Peace');

    const faithRef = extractExplicitVerseReference('Faith from Romans 10:17');
    expect(faithRef?.parsed.book.code).toBe('45-ROM');
    expect(faithRef?.parsed.chapter).toBe(10);
    expect(faithRef?.parsed.verseStart).toBe(17);
    expect(faithRef?.remainderText).toBe('Faith');

    const corRef = extractExplicitVerseReference('1 Corinthians 13:4 love message');
    expect(corRef?.parsed.book.code).toBe('46-1CO');
    expect(corRef?.parsed.chapter).toBe(13);
    expect(corRef?.parsed.verseStart).toBe(4);
    expect(corRef?.remainderText).toBe('love message');

    // Time expression must NOT be treated as chapter:verse
    expect(extractExplicitVerseReference('Sunday Worship at 9:30 AM')).toBeNull();
  });
});

describe('generatePosterFromConcept (end-to-end orchestration)', () => {
  beforeEach(() => {
    clearBibleCache();
    clearFreeBackgroundCache();
    vi.stubGlobal('navigator', { onLine: true });
  });

  afterEach(() => {
    clearBibleCache();
    clearFreeBackgroundCache();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('generates complete A/B posters for English concept "Youth Revival Fire" via MyMemory, Datamuse, Wikimedia, and IRV Bible', async () => {
    stubCanvasAndImageForBackdropImport();

    const fetchMock = vi.fn(async (input: RequestInfo | URL): Promise<Response> => {
      const url = String(input);
      if (url.startsWith('/bible/')) {
        return createLocalBibleResponse(url);
      }
      if (url.includes('api.mymemory.translated.net')) {
        expect(url).toContain('langpair=en|te');
        return makeJsonResponse({
          responseStatus: 200,
          responseData: { translatedText: 'యువజన ఉజ్జీవ అగ్ని' },
        });
      }
      if (url.includes('api.datamuse.com')) {
        return makeJsonResponse([
          { word: 'awakening', score: 950 },
          { word: 'renewal', score: 890 },
          { word: 'flame', score: 810 },
        ]);
      }
      if (url.includes('commons.wikimedia.org')) {
        return makeJsonResponse({
          query: {
            pages: {
              '101': {
                pageid: 101,
                index: 1,
                title: 'File:Cross_Sunrise_Glory.jpg',
                imageinfo: [
                  {
                    width: 1400,
                    height: 1800,
                    mime: 'image/jpeg',
                    url: 'https://upload.wikimedia.org/cross-sunrise.jpg',
                    thumburl: 'https://upload.wikimedia.org/cross-sunrise-1280.jpg',
                    extmetadata: {
                      Artist: { value: '<span>Grace Media</span>' },
                      LicenseShortName: { value: 'CC BY 4.0' },
                    },
                  },
                ],
              },
            },
          },
        });
      }
      if (url.includes('picsum.photos/v2/list')) {
        return makeJsonResponse([{ id: '12', author: 'Picsum Artist' }]);
      }
      if (url.includes('upload.wikimedia.org/cross-sunrise')) {
        return makeBlobResponse(new Blob(['jpeg-img'], { type: 'image/jpeg' }));
      }
      return new Response('Unhandled URL', { status: 404 });
    });

    vi.stubGlobal('fetch', fetchMock);

    const result = await generatePosterFromConcept(
      {
        conceptText: 'Youth Revival Fire',
        formatId: 'whatsapp-status',
        includeEnglishVerse: true,
        fetchOnlineBackdrop: true,
      },
      { now: new Date('2026-12-16T19:30:00') },
    );

    expect(result.matchedRuleId).toBe('youth-revival');
    expect(result.visualQuery).toBe('cross sunrise');
    expect(result.usedApis).toEqual(
      expect.arrayContaining(['mymemory', 'datamuse', 'wikimedia', 'irv-bible']),
    );

    expect(result.variantA.templateId).toBe('revival-gospel');
    expect(result.variantA.formatId).toBe('whatsapp-status');
    expect(result.variantA.fields.eventTitleTe).toBe('యువజన ఉజ్జీవ అగ్ని');
    expect(containsTelugu(result.variantA.fields.subtitleTe)).toBe(true);
    expect(result.variantA.fields.showEnglishVerse).toBe(true);
    expect(result.variantA.fields.verse.source).toBe('irv-te');
    expect(result.variantA.fields.verse.bookCode).toBe('54-1TI');
    expect(result.variantA.fields.verse.textEn.toLowerCase()).toContain('youth');
    expect(result.variantA.customBackgroundDataUrl).toBe(
      'data:image/jpeg;base64,MOCK_CONCEPT_BACKDROP',
    );
    expect(result.variantA.customBackgroundAttribution).toContain('Grace Media');

    // Variant B keeps untainted backdrop & verse while offering distinct styling
    expect(result.variantB.customBackgroundDataUrl).toBe(
      result.variantA.customBackgroundDataUrl,
    );
    expect(result.variantB.themeId).not.toBe(result.variantA.themeId);
    expect(result.variantB.fields.eventTitleTe).toBe(
      result.variantA.fields.eventTitleTe,
    );
    expect(containsTelugu(result.summaryTe)).toBe(true);
    expect(result.summaryEn).toContain('Youth Revival');
  });

  it('handles Telugu concept "కుటుంబ ఆశీర్వాద ఉపవాస ప్రార్థన" via te|en translation, picking fasting-prayer + IRV verse + brand', async () => {
    const brand = {
      ...createDefaultBrandProfile(),
      churchNameTe: 'బెతేలు ప్రార్థనా మందిరం',
      churchNameEn: 'Bethel Prayer House',
      defaultPhone: '+91 90000 11111',
      defaultAddress: 'బెంజ్ సర్కిల్, విజయవాడ',
      pastorNameTe: 'పాస్టర్ కె. సురేష్',
    };

    const fetchMock = vi.fn(async (input: RequestInfo | URL): Promise<Response> => {
      const url = String(input);
      if (url.startsWith('/bible/')) {
        return createLocalBibleResponse(url);
      }
      if (url.includes('api.mymemory.translated.net')) {
        expect(url).toContain('langpair=te|en');
        return makeJsonResponse({
          responseStatus: 200,
          responseData: { translatedText: 'Family Blessing Fasting Prayer' },
        });
      }
      if (url.includes('api.datamuse.com')) {
        expect(url).toContain('ml=Family%20Blessing%20Fasting%20Prayer');
        return makeJsonResponse([
          { word: 'intercession', score: 900 },
          { word: 'devotion', score: 850 },
        ]);
      }
      return new Response('Not Found', { status: 404 });
    });

    vi.stubGlobal('fetch', fetchMock);

    const result = await generatePosterFromConcept({
      conceptText: 'కుటుంబ ఆశీర్వాద ఉపవాస ప్రార్థన',
      formatId: 'whatsapp-status',
      includeEnglishVerse: false,
      fetchOnlineBackdrop: false,
      brand,
    });

    expect(result.matchedRuleId).toBe('fasting-prayer');
    expect(result.variantA.templateId).toBe('fasting-prayer');
    expect(result.variantA.fields.eventTitleTe).toBe(
      'కుటుంబ ఆశీర్వాద ఉపవాస ప్రార్థన',
    );
    expect(result.variantA.fields.churchNameTe).toBe('బెతేలు ప్రార్థనా మందిరం');
    expect(result.variantA.fields.contactPhone).toBe('+91 90000 11111');
    expect(result.variantA.fields.verse.bookCode).toBe('14-2CH');
    expect(result.variantA.fields.verse.chapter).toBe(7);
    expect(result.variantA.fields.verse.verseRange).toBe('14');
    expect(containsTelugu(result.variantA.fields.verse.textTe)).toBe(true);
    expect(result.usedApis).toEqual(
      expect.arrayContaining(['mymemory', 'datamuse', 'irv-bible', 'offline-scenic']),
    );
    expect(result.variantA.customBackgroundDataUrl).toBe(
      getRecommendedBackdropsForTemplate('fasting-prayer')[0].fullUrl,
    );
  });

  it('extracts explicit verses inside English & Telugu concepts ("Peace from John 14:27" and "కీర్తనలు 23:1")', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL): Promise<Response> => {
      const url = String(input);
      if (url.startsWith('/bible/')) {
        return createLocalBibleResponse(url);
      }
      if (url.includes('api.mymemory.translated.net')) {
        if (url.includes('langpair=en|te')) {
          return makeJsonResponse({
            responseStatus: 200,
            responseData: { translatedText: 'శాంతి' },
          });
        }
        return makeJsonResponse({
          responseStatus: 200,
          responseData: { translatedText: 'Psalms 23:1' },
        });
      }
      if (url.includes('api.datamuse.com')) {
        return makeJsonResponse([{ word: 'serenity', score: 880 }]);
      }
      return new Response('Not Found', { status: 404 });
    });

    vi.stubGlobal('fetch', fetchMock);

    const peacePoster = await generatePosterFromConcept({
      conceptText: 'Peace from John 14:27',
      formatId: 'whatsapp-group',
      includeEnglishVerse: true,
      fetchOnlineBackdrop: false,
    });

    expect(peacePoster.matchedRuleId).toBe('peace-rest');
    expect(peacePoster.variantA.templateId).toBe('sermon-takeaway');
    expect(peacePoster.variantA.fields.verse.referenceTe).toBe('యోహాను 14:27');
    expect(peacePoster.variantA.fields.verse.referenceEn).toBe('John 14:27');
    expect(peacePoster.variantA.fields.verse.textEn.toLowerCase()).toContain(
      'peace i leave with you',
    );
    expect(peacePoster.variantA.fields.showEnglishVerse).toBe(true);
    expect(peacePoster.variantA.fields.sermonPoints.every((p) => containsTelugu(p))).toBe(
      true,
    );

    const psalmPoster = await generatePosterFromConcept({
      conceptText: 'కీర్తనలు 23:1',
      formatId: 'square',
      includeEnglishVerse: false,
      fetchOnlineBackdrop: false,
    });

    expect(psalmPoster.matchedRuleId).toBe('shepherd-provision');
    expect(psalmPoster.variantA.templateId).toBe('sermon-takeaway');
    expect(psalmPoster.variantA.fields.verse.referenceTe).toBe('కీర్తనలు 23:1');
    expect(psalmPoster.variantA.fields.verse.textTe).toContain('కాపరి');
  });

  it('enforces condolence-memorial dignity guardrails (dignified-slate & showFooterCredit: false) on both A & B', async () => {
    const brandWithGold = {
      ...createDefaultBrandProfile(),
      churchNameTe: 'కృపా సంఘం',
      preferredTheme: 'royal-gold' as const,
    };

    const fetchMock = vi.fn(async (input: RequestInfo | URL): Promise<Response> => {
      const url = String(input);
      if (url.startsWith('/bible/')) {
        return createLocalBibleResponse(url);
      }
      if (url.includes('api.mymemory.translated.net')) {
        return makeJsonResponse({
          responseStatus: 200,
          responseData: { translatedText: 'ఓదార్పు జ్ఞాపకార్థ నివాళి' },
        });
      }
      if (url.includes('api.datamuse.com')) {
        return makeJsonResponse([
          { word: 'grief', score: 900 },
          { word: 'funeral', score: 850 },
        ]);
      }
      return new Response('Not Found', { status: 404 });
    });

    vi.stubGlobal('fetch', fetchMock);

    const memorial = await generatePosterFromConcept({
      conceptText: 'Comforting Memorial Tribute',
      formatId: 'whatsapp-group',
      includeEnglishVerse: true,
      fetchOnlineBackdrop: false,
      brand: brandWithGold,
    });

    const expectedTemplate: TemplateId = 'condolence-memorial';
    expect(memorial.matchedRuleId).toBe('memorial-comfort');
    expect(memorial.variantA.templateId).toBe(expectedTemplate);
    expect(memorial.variantB.templateId).toBe(expectedTemplate);
    expect(memorial.variantA.themeId).toBe('dignified-slate');
    expect(memorial.variantB.themeId).toBe('dignified-slate');
    expect(memorial.variantA.showFooterCredit).toBe(false);
    expect(memorial.variantB.showFooterCredit).toBe(false);
    expect(memorial.variantA.footerCreditText).toBe('');
    expect(memorial.variantB.footerCreditText).toBe('');
    expect(memorial.variantA.visualEffects?.borderFrameId).toBe('solemn-ribbon');
    expect(memorial.variantA.visualEffects?.filterId).toBe('monochrome-grace');
    expect(memorial.variantA.fields.churchNameTe).toBe('కృపా సంఘం');
    expect(memorial.variantA.customBackgroundDataUrl).toBe(
      getRecommendedBackdropsForTemplate('condolence-memorial')[0].fullUrl,
    );
  });

  it('supports Tenglish hints offline and degrades gracefully when navigator.onLine === false and fetch rejects', async () => {
    vi.stubGlobal('navigator', { onLine: false });
    const rejectingFetch = vi.fn().mockRejectedValue(new TypeError('Offline'));
    vi.stubGlobal('fetch', rejectingFetch);

    const tenglishResult = await generatePosterFromConcept({
      conceptText: 'Kutumba aasirvadam upavasa prarthana',
      formatId: 'whatsapp-status',
      includeEnglishVerse: true,
      fetchOnlineBackdrop: true,
    });

    expect(tenglishResult.matchedRuleId).toBe('fasting-prayer');
    expect(tenglishResult.variantA.templateId).toBe('fasting-prayer');
    expect(tenglishResult.variantA.fields.eventTitleTe).toBe(
      'కుటుంబ ఆశీర్వాదం ఉపవాస ప్రార్థన',
    );
    expect(tenglishResult.usedApis).toEqual(['offline-scenic']);
    expect(
      OFFLINE_SCENIC_BACKDROPS.some(
        (b) => b.fullUrl === tenglishResult.variantA.customBackgroundDataUrl,
      ),
    ).toBe(true);
    expect(tenglishResult.variantB.customBackgroundDataUrl).toBe(
      tenglishResult.variantA.customBackgroundDataUrl,
    );
    expect(containsTelugu(tenglishResult.variantA.fields.verse.textTe)).toBe(true);

    // Ensure no external translation/search API calls were attempted while offline
    const calledUrls = rejectingFetch.mock.calls.map((c) => String(c[0]));
    expect(
      calledUrls.some(
        (u) =>
          u.includes('mymemory') ||
          u.includes('datamuse') ||
          u.includes('wikimedia') ||
          u.includes('picsum'),
      ),
    ).toBe(false);
  });

  it('falls back to recommended offline scenic backdrop when online image search fails or returns no results', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL): Promise<Response> => {
      const url = String(input);
      if (url.startsWith('/bible/')) {
        return createLocalBibleResponse(url);
      }
      if (url.includes('api.mymemory.translated.net')) {
        return makeJsonResponse({
          responseStatus: 200,
          responseData: { translatedText: 'కోత పండుగ కృతజ్ఞతా ఆదివారం' },
        });
      }
      if (url.includes('api.datamuse.com')) {
        return makeJsonResponse([{ word: 'gratitude', score: 900 }]);
      }
      return makeJsonResponse({}, 503);
    });

    vi.stubGlobal('fetch', fetchMock);

    const harvest = await generatePosterFromConcept({
      conceptText: 'Harvest Thanksgiving Sunday',
      formatId: 'square',
      includeEnglishVerse: false,
      fetchOnlineBackdrop: true,
    });

    expect(harvest.matchedRuleId).toBe('harvest-thanksgiving');
    expect(harvest.visualQuery).toBe('golden wheat harvest');
    expect(harvest.usedApis).toContain('offline-scenic');
    expect(harvest.usedApis).toContain('irv-bible');
    expect(harvest.variantA.customBackgroundDataUrl).toBe(
      getRecommendedBackdropsForTemplate('sunday-worship')[0].fullUrl,
    );
    expect(harvest.variantB.customBackgroundDataUrl).toBe(
      harvest.variantA.customBackgroundDataUrl,
    );
  });

  it('uses Datamuse semantic expansion to match bereavement concepts and supports Picsum backdrop fallback', async () => {
    stubCanvasAndImageForBackdropImport();

    const fetchMock = vi.fn(async (input: RequestInfo | URL): Promise<Response> => {
      const url = String(input);
      if (url.startsWith('/bible/')) {
        return createLocalBibleResponse(url);
      }
      if (url.includes('api.mymemory.translated.net')) {
        return makeJsonResponse({
          responseStatus: 200,
          responseData: { translatedText: 'పెద్దవారి జ్ఞాపకార్థ కూడిక' },
        });
      }
      if (url.includes('api.datamuse.com')) {
        return makeJsonResponse([
          { word: 'grief', score: 940 },
          { word: 'funeral', score: 910 },
          { word: 'mourning', score: 890 },
        ]);
      }
      if (url.includes('commons.wikimedia.org')) {
        return makeJsonResponse({ query: { pages: {} } });
      }
      if (url.includes('picsum.photos/v2/list')) {
        return makeJsonResponse([{ id: '42', author: 'Sarah Lee' }]);
      }
      if (url.includes('picsum.photos/id/42/')) {
        return makeBlobResponse(new Blob(['picsum-img'], { type: 'image/jpeg' }));
      }
      return new Response('Not Found', { status: 404 });
    });

    vi.stubGlobal('fetch', fetchMock);

    const result = await generatePosterFromConcept({
      conceptText: 'Gathering for departed elder',
      formatId: 'whatsapp-group',
      includeEnglishVerse: false,
      fetchOnlineBackdrop: true,
    });

    expect(result.matchedRuleId).toBe('memorial-comfort');
    expect(result.variantA.templateId).toBe('condolence-memorial');
    expect(result.variantA.themeId).toBe('dignified-slate');
    expect(result.variantA.showFooterCredit).toBe(false);
    expect(result.variantB.themeId).toBe('dignified-slate');
    expect(result.variantB.showFooterCredit).toBe(false);
    expect(result.usedApis).toEqual(
      expect.arrayContaining(['mymemory', 'datamuse', 'picsum', 'irv-bible']),
    );
    expect(result.variantA.customBackgroundDataUrl).toBe(
      'data:image/jpeg;base64,MOCK_CONCEPT_BACKDROP',
    );
    expect(result.variantB.customBackgroundDataUrl).toBe(
      result.variantA.customBackgroundDataUrl,
    );
  });

  it('applies optional free Gemini Interactions API enrichment when BYO free key is configured while enforcing condolence guardrails', async () => {
    saveGenAiSettings({
      geminiFreeApiKey: 'AIzaTestFreeKey123',
      backendWorkerUrl: '',
    });

    const fetchMock = vi.fn(async (input: RequestInfo | URL): Promise<Response> => {
      const url = String(input);
      if (url.startsWith('/bible/')) {
        return createLocalBibleResponse(url);
      }
      if (url.includes('generativelanguage.googleapis.com/v1beta/interactions')) {
        return makeJsonResponse({
          id: 'inter_test_1',
          object: 'interaction',
          status: 'completed',
          steps: [
            {
              type: 'model_output',
              content: [
                {
                  type: 'text',
                  text: JSON.stringify({
                    templateId: 'revival-gospel',
                    themeId: 'deep-maroon',
                    designStyleId: 'festive-ribbon',
                    filterId: 'festive-sparkle',
                    borderFrameId: 'christmas-star-rays',
                    eventTitleTe: 'క్రిస్మస్ ఆరాధన సంబరం',
                    eventTitleEn: 'Christmas Praise Celebration',
                    subtitleTe: 'రక్షకుని జనన శుభవార్త కూడిక',
                    verseRef: 'Luke 2:11',
                    visualQuery: 'christmas candle light',
                    sermonPoints: [
                      'రక్షకుని రాకడ',
                      'లోకమునకు వెలుగు',
                      'ఆనంద శుభవార్త',
                    ],
                    sermonApplication: 'ఈ వారము అందరితో క్రీస్తు ప్రేమను పంచుకుందాం.',
                  }),
                },
              ],
            },
          ],
        });
      }
      if (url.includes('api.mymemory.translated.net')) {
        return makeJsonResponse({
          responseStatus: 200,
          responseData: { translatedText: 'క్రిస్మస్ ఆరాధన' },
        });
      }
      if (url.includes('api.datamuse.com')) {
        return makeJsonResponse([{ word: 'nativity', score: 900 }]);
      }
      return new Response('Not Found', { status: 404 });
    });

    vi.stubGlobal('fetch', fetchMock);

    try {
      const enriched = await generatePosterFromConcept({
        conceptText: 'Christmas Praise Night',
        formatId: 'whatsapp-status',
        includeEnglishVerse: true,
        fetchOnlineBackdrop: false,
      });

      expect(enriched.usedApis).toContain('gemini-free');
      expect(enriched.variantA.templateId).toBe('revival-gospel');
      expect(enriched.variantA.themeId).toBe('deep-maroon');
      expect(enriched.variantA.visualEffects?.designStyleId).toBe('festive-ribbon');
      expect(enriched.variantA.visualEffects?.filterId).toBe('festive-sparkle');
      expect(enriched.variantA.visualEffects?.borderFrameId).toBe('christmas-star-rays');
      expect(enriched.variantA.fields.eventTitleTe).toBe('క్రిస్మస్ ఆరాధన సంబరం');
      expect(enriched.variantA.fields.verse.referenceEn).toBe('Luke 2:11');

      // Grief input must override non-condolence GenAI template suggestion cleanly
      const griefSafe = await generatePosterFromConcept({
        conceptText: 'Condolence memorial prayer service',
        formatId: 'whatsapp-group',
        includeEnglishVerse: false,
        fetchOnlineBackdrop: false,
      });

      expect(griefSafe.variantA.templateId).toBe('condolence-memorial');
      expect(griefSafe.variantA.themeId).toBe('dignified-slate');
      expect(griefSafe.variantA.showFooterCredit).toBe(false);
      expect(griefSafe.variantB.themeId).toBe('dignified-slate');
      expect(griefSafe.variantB.showFooterCredit).toBe(false);
    } finally {
      clearGenAiSettings();
    }
  });
});
