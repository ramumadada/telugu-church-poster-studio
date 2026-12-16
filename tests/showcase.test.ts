import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  GENAI_SETTINGS_STORAGE_KEY,
  applyShowcaseCardToStudio,
  buildDailyShowcasePack,
  clearGenAiSettings,
  computeEasterSunday,
  computeEasterSundayIso,
  fetchDailyShowcase,
  isShowcaseSamplePortrait,
  loadGenAiSettings,
  requestGenAiConceptEnrichment,
  resolveSeasonForDate,
  saveGenAiSettings,
} from '../src/lib/showcase';
import { createDefaultBrandProfile } from '../src/lib/storage/brandVault';
import { containsTelugu } from '../src/lib/telugu';
import type { ChurchBrandProfile, PosterDesignStyleId } from '../src/types/poster';

function makeTestBrand(
  overrides: Partial<ChurchBrandProfile> = {},
): ChurchBrandProfile {
  return {
    ...createDefaultBrandProfile(),
    churchNameTe: 'హోసన్నా ప్రార్థనా మందిరం',
    churchNameEn: 'Hosanna Prayer House',
    pastorNameTe: 'పాస్టర్ కె. యోహాను గారు',
    pastorNameEn: 'Pastor K. Yohanu',
    useDaivajanuluHonorific: true,
    defaultAddress: 'లక్ష్మీపురం మెయిన్ రోడ్, గుంటూరు - 522007',
    defaultPhone: '+91 90001 55443',
    defaultTimings: 'ప్రతి ఆదివారం ఉదయం 9:00 గం||లకు',
    preferredTheme: 'royal-gold',
    preferredFontPair: 'ramabhadra-anek',
    ...overrides,
  };
}

function makeJsonResponse(data: unknown, status = 200): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: new Headers({ 'content-type': 'application/json; charset=utf-8' }),
    json: async () => data,
  } as unknown as Response;
}

describe('Daily Liturgical & Seasonal Event Calendar', () => {
  it('computes Gregorian Easter Sunday accurately across 2026, 2027, and 2028', () => {
    const easter2026 = computeEasterSunday(2026);
    expect(computeEasterSundayIso(2026)).toBe('2026-04-05');
    expect(easter2026.getUTCFullYear()).toBe(2026);
    expect(easter2026.getUTCMonth()).toBe(3); // April
    expect(easter2026.getUTCDate()).toBe(5);

    const easter2027 = computeEasterSunday(2027);
    expect(computeEasterSundayIso(2027)).toBe('2027-03-28');
    expect(easter2027.getUTCMonth()).toBe(2); // March
    expect(easter2027.getUTCDate()).toBe(28);

    const easter2028 = computeEasterSunday(2028);
    expect(computeEasterSundayIso(2028)).toBe('2028-04-16');
    expect(easter2028.getUTCMonth()).toBe(3);
    expect(easter2028.getUTCDate()).toBe(16);
  });

  it('resolves seasonal and liturgical dates accurately across the full year', () => {
    expect(resolveSeasonForDate('2026-12-16').id).toBe('advent-carols');
    expect(resolveSeasonForDate('2026-12-25').id).toBe('christmas-celebration');
    expect(resolveSeasonForDate('2027-01-01').id).toBe('watchnight-newyear');
    expect(resolveSeasonForDate('2026-01-26').id).toBe('republic-day-prayer');
    expect(resolveSeasonForDate('2026-02-18').id).toBe('lent-fasting');
    expect(resolveSeasonForDate('2026-04-03').id).toBe('palm-good-friday');
    expect(resolveSeasonForDate('2027-03-26').id).toBe('palm-good-friday');
    expect(resolveSeasonForDate('2026-04-05').id).toBe('easter-resurrection');
    expect(resolveSeasonForDate('2027-03-28').id).toBe('easter-resurrection');
    expect(resolveSeasonForDate('2026-05-24').id).toBe('pentecost-spirit');
    expect(resolveSeasonForDate('2026-05-15').id).toBe('vbs-summer');
    expect(resolveSeasonForDate('2026-05-17').id).toBe('pentecost-spirit');
    expect(resolveSeasonForDate('2026-05-25').id).toBe('pentecost-spirit');
    expect(resolveSeasonForDate('2026-05-26').id).toBe('vbs-summer');
    expect(resolveSeasonForDate('2026-08-15').id).toBe('independence-prayer');
    expect(resolveSeasonForDate('2026-10-25').id).toBe('harvest-thanksgiving');
    expect(resolveSeasonForDate('2026-11-27').id).toBe('advent-carols');
    expect(resolveSeasonForDate('2026-12-20').id).toBe('advent-carols');
    expect(resolveSeasonForDate('2026-12-21').id).toBe('christmas-celebration');
    expect(resolveSeasonForDate('2026-12-27').id).toBe('watchnight-newyear');
    expect(resolveSeasonForDate('2027-01-07').id).toBe('watchnight-newyear');
    expect(resolveSeasonForDate('2026-03-29').id).toBe('palm-good-friday');
    expect(resolveSeasonForDate('2026-04-12').id).toBe('easter-resurrection');
    expect(resolveSeasonForDate('2026-07-10').id).toBe('sunday-weekly');
  });

  it('builds 6-8 distinct preview cards with varied design styles, filters, borders, and authentic Telugu scripture', () => {
    const pack = buildDailyShowcasePack('2026-12-16');

    expect(pack.dateIso).toBe('2026-12-16');
    expect(pack.activeSeasonId).toBe('advent-carols');
    expect(pack.generatedBy).toBe('deterministic-calendar');
    expect(pack.cards.length).toBeGreaterThanOrEqual(6);
    expect(pack.cards.length).toBeLessThanOrEqual(8);

    const seasonalCards = pack.cards.filter((c) => c.category === 'seasonal');
    expect(seasonalCards.length).toBeGreaterThanOrEqual(2);
    expect(seasonalCards[0].titleTe).toContain('క్రిస్మస్');

    const categories = new Set(pack.cards.map((c) => c.category));
    expect(categories.has('seasonal')).toBe(true);
    expect(categories.has('worship')).toBe(true);
    expect(categories.has('youth')).toBe(true);
    expect(categories.has('editorial')).toBe(true);
    expect(categories.has('memorial')).toBe(true);

    const designStyles = new Set<PosterDesignStyleId>();
    const comboSignatures = new Set<string>();

    for (const card of pack.cards) {
      const fx = card.config.visualEffects;
      expect(fx).toBeDefined();
      expect(fx?.designStyleId).toBeDefined();
      designStyles.add(fx!.designStyleId!);

      const combo = `${fx?.designStyleId}|${fx?.filterId}|${fx?.borderFrameId}|${card.config.fields.portraitFrameStyle}`;
      comboSignatures.add(combo);

      expect(card.config.customBackgroundDataUrl).toMatch(/^data:image\/svg\+xml/);
      expect(containsTelugu(card.config.fields.eventTitleTe)).toBe(true);
      expect(card.config.fields.eventTitleTe).toBe(
        card.config.fields.eventTitleTe.normalize('NFC'),
      );
      expect(containsTelugu(card.config.fields.verse.textTe)).toBe(true);
      expect(card.config.fields.verse.textEn.length).toBeGreaterThan(5);
    }

    // All 5 design styles showcased and every card has a unique visual tuple
    expect(designStyles.size).toBe(5);
    expect(comboSignatures.size).toBe(pack.cards.length);

    // Memorial card safeguards dignified slate & zero watermark/footer credit
    const memorialCard = pack.cards.find((c) => c.category === 'memorial');
    expect(memorialCard).toBeDefined();
    expect(memorialCard?.config.templateId).toBe('condolence-memorial');
    expect(memorialCard?.config.themeId).toBe('dignified-slate');
    expect(memorialCard?.config.showFooterCredit).toBe(false);
    expect(memorialCard?.config.footerCreditText).toBe('');
  });

  it('rotates deterministic sample church details across consecutive days and merges AI enrichments safely', () => {
    const dec16A = buildDailyShowcasePack('2026-12-16');
    const dec16B = buildDailyShowcasePack('2026-12-16');
    const dec17 = buildDailyShowcasePack('2026-12-17');

    expect(dec16A.cards[0].config.fields.churchNameTe).toBe(
      dec16B.cards[0].config.fields.churchNameTe,
    );
    expect(dec16A.cards[0].config.fields.churchNameTe).not.toBe(
      dec17.cards[0].config.fields.churchNameTe,
    );

    const enriched = buildDailyShowcasePack('2026-12-16', {
      generatedBy: 'gemini-free',
      aiEnrichments: [
        {
          slot: 'seasonal-primary',
          eventTitleTe: 'బెత్లెహేము ఆనంద క్యారల్స్',
          subtitleTe: 'శాంతి రక్షకుని శుభవార్త ఆరాధన',
        },
      ],
    });

    expect(enriched.generatedBy).toBe('gemini-free');
    expect(enriched.cards[0].config.fields.eventTitleTe).toBe(
      'బెత్లెహేము ఆనంద క్యారల్స్',
    );
    expect(enriched.cards[0].config.fields.subtitleTe).toBe(
      'శాంతి రక్షకుని శుభవార్త ఆరాధన',
    );
  });
});

describe('Daily Showcase Client & Brand Studio Integration', () => {
  beforeEach(() => {
    clearGenAiSettings();
  });

  afterEach(() => {
    clearGenAiSettings();
    vi.restoreAllMocks();
  });

  it('persists and clears optional GenAI settings cleanly in localStorage', () => {
    expect(loadGenAiSettings()).toEqual({
      backendWorkerUrl: '',
      geminiFreeApiKey: '',
    });

    const saved = saveGenAiSettings({
      backendWorkerUrl: 'https://posters.mychurch.workers.dev/',
      geminiFreeApiKey: '  AIzaFakeClientOnlyKey  ',
    });

    expect(saved).toEqual({
      backendWorkerUrl: 'https://posters.mychurch.workers.dev',
      geminiFreeApiKey: 'AIzaFakeClientOnlyKey',
    });
    expect(localStorage.getItem(GENAI_SETTINGS_STORAGE_KEY)).toContain(
      'https://posters.mychurch.workers.dev',
    );

    // Rejects unsafe URL schemes
    const unsafe = saveGenAiSettings({ backendWorkerUrl: 'javascript:alert(1)' });
    expect(unsafe.backendWorkerUrl).toBe('');

    clearGenAiSettings();
    expect(loadGenAiSettings()).toEqual({
      backendWorkerUrl: '',
      geminiFreeApiKey: '',
    });
  });

  it('fetches daily showcase from configured Worker URL and falls back to offline calendar on HTML/network errors', async () => {
    saveGenAiSettings({
      backendWorkerUrl: 'https://church-showcase.workers.dev',
    });

    const serverPack = buildDailyShowcasePack('2026-04-05', {
      generatedBy: 'cloudflare-workers-ai',
    });

    const okFetch = vi.fn().mockResolvedValueOnce(makeJsonResponse(serverPack));
    const fetched = await fetchDailyShowcase({
      dateIso: '2026-04-05',
      fetcher: okFetch as unknown as typeof fetch,
    });
    expect(okFetch).toHaveBeenCalledTimes(1);
    expect(okFetch.mock.calls[0][0]).toContain(
      'https://church-showcase.workers.dev/api/daily-showcase?date=2026-04-05',
    );
    expect(fetched.generatedBy).toBe('cloudflare-workers-ai');

    // SPA HTML response fallback (e.g. plain static hosting returning index.html)
    const htmlFetch = vi.fn().mockResolvedValueOnce({
      ok: true,
      status: 200,
      headers: new Headers({ 'content-type': 'text/html' }),
      json: async () => ({}),
    } as unknown as Response);

    const fallbackFromHtml = await fetchDailyShowcase({
      dateIso: '2026-12-25',
      fetcher: htmlFetch as unknown as typeof fetch,
    });
    expect(fallbackFromHtml.activeSeasonId).toBe('christmas-celebration');
    expect(fallbackFromHtml.generatedBy).toBe('deterministic-calendar');

    // Network rejection fallback
    const failingFetch = vi.fn().mockRejectedValueOnce(new Error('Offline'));
    const fallbackOffline = await fetchDailyShowcase({
      dateIso: '2026-08-15',
      fetcher: failingFetch as unknown as typeof fetch,
    });
    expect(fallbackOffline.activeSeasonId).toBe('independence-prayer');
    expect(fallbackOffline.cards.length).toBeGreaterThanOrEqual(6);
  });

  it('supports direct BYO Gemini Interactions API enrichment with strict null fallback', async () => {
    saveGenAiSettings({ geminiFreeApiKey: 'byo-free-test-key' });

    const geminiFetch = vi.fn().mockResolvedValueOnce(
      makeJsonResponse({
        steps: [
          { type: 'thought', content: [{ type: 'text', text: 'planning...' }] },
          {
            type: 'model_output',
            content: [
              {
                type: 'text',
                text: JSON.stringify({
                  templateId: 'fasting-prayer',
                  themeId: 'deep-maroon',
                  designStyleId: 'editorial-glass',
                  filterId: 'cinema-vignette',
                  borderFrameId: 'floating-glass',
                  eventTitleTe: 'విజ్ఞాపన ఉపవాస ప్రార్థన',
                  subtitleTe: 'కుటుంబ క్షేమం కొరకు ప్రత్యేక ప్రార్థన',
                  sermonPoints: [
                    '1. దీనమనస్సుతో ప్రార్థన',
                    '2. వాక్య ధ్యానం',
                    '3. విశ్వాస స్తుతి',
                  ],
                  verseRef: '2 Chronicles 7:14',
                  visualQuery: 'mountain sunrise prayer',
                }),
              },
            ],
          },
        ],
      }),
    );

    const result = await requestGenAiConceptEnrichment('Friday fasting prayer for families', {
      fetcher: geminiFetch as unknown as typeof fetch,
    });

    expect(result).not.toBeNull();
    expect(result?.provider).toBe('gemini-free');
    expect(result?.templateId).toBe('fasting-prayer');
    expect(result?.designStyleId).toBe('editorial-glass');
    expect(result?.visualQuery).toBe('mountain sunrise prayer');

    const [url, init] = geminiFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://generativelanguage.googleapis.com/v1beta/interactions');
    expect((init.headers as Record<string, string>)['x-goog-api-key']).toBe(
      'byo-free-test-key',
    );
    const parsedReqBody = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(parsedReqBody.model).toBe('gemini-3.5-flash-lite');
    expect(parsedReqBody.store).toBe(false);

    // Falls back to null cleanly on 401/error
    const failFetch = vi.fn().mockResolvedValue(makeJsonResponse({}, 401));
    const nullResult = await requestGenAiConceptEnrichment('Sunday worship', {
      fetcher: failFetch as unknown as typeof fetch,
    });
    expect(nullResult).toBeNull();

    // Calls Worker /api/generate-concept with optional x-user-gemini-key when backendWorkerUrl is configured
    saveGenAiSettings({
      backendWorkerUrl: 'https://worker.churchposters.dev',
      geminiFreeApiKey: 'user-byo-gemini-key',
    });
    const workerFetch = vi.fn().mockResolvedValueOnce(
      makeJsonResponse({
        ok: true,
        provider: 'cloudflare-workers-ai',
        templateId: 'sunday-worship',
        themeId: 'royal-gold',
        designStyleId: 'classic-sanctuary',
        filterId: 'golden-hour',
        borderFrameId: 'arch-sanctuary',
        eventTitleTe: 'ఆదివారం ఆరాధన కూడిక',
        subtitleTe: 'కుటుంబ సమేతంగా పాల్గొనండి',
        verseRef: 'Psalm 122:1',
        visualQuery: 'sanctuary morning light',
      }),
    );
    const workerEnrichment = await requestGenAiConceptEnrichment(
      'Sunday worship service',
      { fetcher: workerFetch as unknown as typeof fetch },
    );
    expect(workerEnrichment?.provider).toBe('cloudflare-workers-ai');
    expect(workerEnrichment?.templateId).toBe('sunday-worship');
    const [workerUrl, workerInit] = workerFetch.mock.calls[0] as [
      string,
      RequestInit,
    ];
    expect(workerUrl).toBe('https://worker.churchposters.dev/api/generate-concept');
    expect((workerInit.headers as Record<string, string>)['x-user-gemini-key']).toBe(
      'user-byo-gemini-key',
    );
  });

  it('applies a showcase card into Studio A/B variants, swapping brand details cleanly and protecting condolence rules', () => {
    const pack = buildDailyShowcasePack('2026-12-16');
    const heroCard = pack.cards[0];
    const memorialCard = pack.cards.find((c) => c.category === 'memorial')!;

    expect(isShowcaseSamplePortrait(heroCard.config.fields.portraitDataUrl)).toBe(
      true,
    );

    // 1. With saved brand (without pastor photo): swaps church details, removes fake sample portrait
    const brandWithoutPhoto = makeTestBrand({ pastorPhotoDataUrl: undefined });
    const studioPair = applyShowcaseCardToStudio(heroCard, brandWithoutPhoto, {
      preserveBrand: true,
      now: new Date('2026-12-16T09:00:00Z'),
    });

    expect(studioPair.variantA.fields.churchNameTe).toBe(
      'హోసన్నా ప్రార్థనా మందిరం',
    );
    expect(studioPair.variantA.fields.churchNameEn).toBe('Hosanna Prayer House');
    expect(studioPair.variantA.fields.contactPhone).toBe('+91 90001 55443');
    expect(studioPair.variantA.fields.venueOrAddress).toBe(
      'లక్ష్మీపురం మెయిన్ రోడ్, గుంటూరు - 522007',
    );
    expect(studioPair.variantA.fields.speakerOrHonoreeName).toBe(
      'పాస్టర్ కె. యోహాను గారు',
    );
    expect(studioPair.variantA.fields.portraitDataUrl).toBeUndefined();
    expect(studioPair.variantA.fields.showPortrait).toBe(false);
    // Preserves showcase design style, filter, border, and scenic backdrop
    expect(studioPair.variantA.visualEffects?.designStyleId).toBe(
      heroCard.config.visualEffects?.designStyleId,
    );
    expect(studioPair.variantA.visualEffects?.filterId).toBe(
      heroCard.config.visualEffects?.filterId,
    );
    expect(studioPair.variantA.customBackgroundDataUrl).toBe(
      heroCard.config.customBackgroundDataUrl,
    );
    // Variant B differs meaningfully
    expect(studioPair.variantB.themeId).not.toBe(studioPair.variantA.themeId);
    expect(studioPair.variantB.visualEffects?.designStyleId).toBeDefined();
    expect(studioPair.variantB.visualEffects?.designStyleId).not.toBe(
      studioPair.variantA.visualEffects?.designStyleId,
    );

    // 2. With saved pastor photo: attaches pastorPhotoDataUrl cleanly
    const brandWithPhoto = makeTestBrand({
      pastorPhotoDataUrl: 'data:image/png;base64,REALPASTOR',
      pastorFrameStyle: 'double-ring',
    });
    const studioWithPhoto = applyShowcaseCardToStudio(heroCard, brandWithPhoto, {
      preserveBrand: true,
    });
    expect(studioWithPhoto.variantA.fields.portraitDataUrl).toBe(
      'data:image/png;base64,REALPASTOR',
    );
    expect(studioWithPhoto.variantA.fields.showPortrait).toBe(true);
    expect(studioWithPhoto.variantA.fields.portraitFrameStyle).toBe('double-ring');

    // 3. Condolence card strictly keeps dignified-slate, no footer credit, and honoree name/portrait
    const condolencePair = applyShowcaseCardToStudio(memorialCard, brandWithPhoto, {
      preserveBrand: true,
    });
    expect(condolencePair.variantA.themeId).toBe('dignified-slate');
    expect(condolencePair.variantA.showFooterCredit).toBe(false);
    expect(condolencePair.variantA.footerCreditText).toBe('');
    expect(condolencePair.variantA.fields.speakerOrHonoreeName).toBe(
      memorialCard.config.fields.speakerOrHonoreeName,
    );
    expect(condolencePair.variantB.themeId).toBe('dignified-slate');
    expect(condolencePair.variantB.showFooterCredit).toBe(false);

    // 4. preserveBrand: false keeps sample church preview verbatim
    const rawPreviewPair = applyShowcaseCardToStudio(heroCard, brandWithPhoto, {
      preserveBrand: false,
    });
    expect(rawPreviewPair.variantA.fields.churchNameTe).toBe(
      heroCard.config.fields.churchNameTe,
    );
    expect(rawPreviewPair.variantA.fields.portraitDataUrl).toBe(
      heroCard.config.fields.portraitDataUrl,
    );
  });
});
