import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  ChurchBrandProfile,
  PosterConfig,
  SavedFlyerDraft,
} from '../src/types/poster';
import {
  DAIVAJANULU_HONORIFIC,
  MAX_SAVED_DRAFTS,
  applyBrandToPosterConfig,
  buildVaultBackupPayload,
  clearAllDrafts,
  clearBrandProfile,
  compressImageDataUrl,
  compressImageFile,
  computeScaledDimensions,
  createDefaultBrandProfile,
  deleteFlyerDraft,
  getBrandProfile,
  getSavedDraft,
  listSavedDrafts,
  parseAndValidateBackup,
  restoreVaultBackup,
  saveBrandProfile,
  saveFlyerDraft,
  serializeVaultBackup,
} from '../src/lib/storage';

function makePosterConfig(overrides: Partial<PosterConfig> = {}): PosterConfig {
  const baseFields: PosterConfig['fields'] = {
    eventTitleTe: 'ఆదివారపు ఆరాధన',
    eventTitleEn: 'Sunday Worship Service',
    subtitleTe: 'ప్రతి ఆదివారం',
    dateTimeLabel: 'ప్రతి ఆదివారం ఉదయం 9:00 గంటలకు',
    secondaryTimingLabel: '',
    venueOrAddress: '',
    speakerOrHonoreeName: '',
    speakerHonorific: '',
    portraitDataUrl: undefined,
    portraitFrameStyle: 'circle',
    showPortrait: false,
    verse: {
      referenceTe: 'కీర్తనలు 100:4',
      referenceEn: 'Psalm 100:4',
      textTe: 'కృతజ్ఞతార్పణలు చెల్లించుచు ఆయన గుమ్మములలో ప్రవేశించుడి',
      textEn: 'Enter his gates with thanksgiving',
      source: 'irv-te',
      bookCode: 'PSA',
      chapter: 100,
      verseRange: '4',
    },
    showEnglishVerse: true,
    customNote: '',
    sermonPoints: ['', '', ''],
    sermonApplication: '',
    churchNameTe: '',
    churchNameEn: '',
    churchLogoDataUrl: undefined,
    contactPhone: '',
  };

  return {
    id: 'poster-1',
    templateId: 'sunday-worship',
    formatId: 'whatsapp-status',
    themeId: 'royal-gold',
    fontPairId: 'ramabhadra-anek',
    imageType: 'png',
    showSafeZones: false,
    showFooterCredit: true,
    footerCreditText: 'Free Telugu Church Poster Studio',
    customBackgroundDataUrl: undefined,
    updatedAt: 1700000000000,
    ...overrides,
    fields: {
      ...baseFields,
      ...(overrides.fields ?? {}),
    },
  };
}

function makeBrandProfile(
  overrides: Partial<ChurchBrandProfile> = {},
): ChurchBrandProfile {
  return {
    ...createDefaultBrandProfile(),
    churchNameTe: 'కృపా బాప్టిస్ట్ చర్చి',
    churchNameEn: 'Grace Baptist Church',
    taglineTe: 'సత్యము మిమ్మును స్వతంత్రులనుగా చేయును',
    taglineEn: 'The truth shall set you free',
    logoDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg==',
    pastorNameTe: 'పాస్టర్ శామ్యూల్ రాజు',
    pastorNameEn: 'Pastor Samuel Raju',
    useDaivajanuluHonorific: true,
    pastorPhotoDataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRg==',
    pastorFrameStyle: 'arch',
    defaultTimings: 'ప్రతి ఆదివారం ఉదయం 9:30 గంటలకు',
    defaultAddress: 'మెయిన్ రోడ్, విజయవాడ - 520001',
    defaultPhone: '+91 98480 12345',
    preferredTheme: 'deep-maroon',
    preferredFontPair: 'anek-noto',
    updatedAt: 1700000100000,
    ...overrides,
  };
}

function makeDraft(
  id: string,
  updatedAt: number,
  overrides: Partial<SavedFlyerDraft> = {},
): SavedFlyerDraft {
  return {
    id,
    label: `Draft ${id}`,
    config: makePosterConfig({ id: `cfg-${id}`, updatedAt }),
    createdAt: updatedAt - 1000,
    updatedAt,
    ...overrides,
  };
}

describe('brandVault & drafts IndexedDB persistence', () => {
  beforeEach(async () => {
    await clearBrandProfile();
    await clearAllDrafts();
  });

  afterEach(async () => {
    await clearBrandProfile();
    await clearAllDrafts();
  });

  it('saves, reads, updates, and clears ChurchBrandProfile', async () => {
    expect(await getBrandProfile()).toBeNull();

    const initialBrand = makeBrandProfile();
    const saved = await saveBrandProfile(initialBrand);
    expect(saved.id).toBe('default');

    const loaded = await getBrandProfile();
    expect(loaded).toEqual(saved);
    expect(loaded?.churchNameTe).toBe('కృపా బాప్టిస్ట్ చర్చి');
    expect(loaded?.useDaivajanuluHonorific).toBe(true);

    const updatedBrand = await saveBrandProfile({
      ...initialBrand,
      churchNameTe: 'సయోను ప్రార్థనా మందిరం',
      useDaivajanuluHonorific: false,
      updatedAt: initialBrand.updatedAt + 5000,
    });

    const reloaded = await getBrandProfile();
    expect(reloaded).toEqual(updatedBrand);
    expect(reloaded?.churchNameTe).toBe('సయోను ప్రార్థనా మందిరం');
    expect(reloaded?.useDaivajanuluHonorific).toBe(false);

    await clearBrandProfile();
    expect(await getBrandProfile()).toBeNull();
  });

  it('saves, lists newest-first, gets, updates, and deletes SavedFlyerDraft records', async () => {
    expect(await listSavedDrafts()).toEqual([]);

    await saveFlyerDraft(makeDraft('oldest', 1000));
    await saveFlyerDraft(makeDraft('newest', 3000));
    await saveFlyerDraft(makeDraft('middle', 2000));

    const drafts = await listSavedDrafts();
    expect(drafts.map((d) => d.id)).toEqual(['newest', 'middle', 'oldest']);

    // Updating an existing draft replaces it cleanly
    await saveFlyerDraft(
      makeDraft('oldest', 4000, { label: 'Updated Oldest' }),
    );
    const updatedList = await listSavedDrafts();
    expect(updatedList.map((d) => d.id)).toEqual([
      'oldest',
      'newest',
      'middle',
    ]);
    const single = await getSavedDraft('oldest');
    expect(single?.label).toBe('Updated Oldest');

    await deleteFlyerDraft('middle');
    const afterDelete = await listSavedDrafts();
    expect(afterDelete.map((d) => d.id)).toEqual(['oldest', 'newest']);
    expect(await getSavedDraft('middle')).toBeNull();
  });

  it('caps stored drafts at MAX_SAVED_DRAFTS (40) by pruning the oldest', async () => {
    const totalToInsert = MAX_SAVED_DRAFTS + 4;
    for (let i = 1; i <= totalToInsert; i += 1) {
      await saveFlyerDraft(makeDraft(`draft-${i}`, i * 1000));
    }

    const drafts = await listSavedDrafts();
    expect(drafts).toHaveLength(MAX_SAVED_DRAFTS);
    expect(drafts[0]?.id).toBe(`draft-${totalToInsert}`);
    expect(drafts[drafts.length - 1]?.id).toBe('draft-5');
    expect(await getSavedDraft('draft-1')).toBeNull();
  });
});

describe('applyBrandToPosterConfig', () => {
  it('applies full church brand and pastor info to sunday-worship without mutating input', () => {
    const brand = makeBrandProfile();
    const original = makePosterConfig({
      templateId: 'sunday-worship',
      fields: {
        ...makePosterConfig().fields,
        venueOrAddress: 'చర్చి ప్రాంగణం',
      },
    });
    const snapshot = JSON.stringify(original);

    const merged = applyBrandToPosterConfig(brand, original);

    expect(JSON.stringify(original)).toBe(snapshot);
    expect(merged.themeId).toBe('deep-maroon');
    expect(merged.fontPairId).toBe('anek-noto');
    expect(merged.fields.churchNameTe).toBe(brand.churchNameTe);
    expect(merged.fields.churchNameEn).toBe(brand.churchNameEn);
    expect(merged.fields.churchLogoDataUrl).toBe(brand.logoDataUrl);
    expect(merged.fields.contactPhone).toBe(brand.defaultPhone);
    expect(merged.fields.venueOrAddress).toBe(brand.defaultAddress);
    expect(merged.fields.dateTimeLabel).toBe(brand.defaultTimings);
    expect(merged.fields.speakerOrHonoreeName).toBe(brand.pastorNameTe);
    expect(merged.fields.speakerHonorific).toBe(DAIVAJANULU_HONORIFIC);
    expect(merged.fields.portraitDataUrl).toBe(brand.pastorPhotoDataUrl);
    expect(merged.fields.portraitFrameStyle).toBe('arch');
    expect(merged.fields.showPortrait).toBe(true);
  });

  it('clears speakerHonorific when useDaivajanuluHonorific is false and preserves custom non-default venues', () => {
    const brand = makeBrandProfile({ useDaivajanuluHonorific: false });
    const houseDedication = makePosterConfig({
      templateId: 'house-dedication',
      fields: {
        ...makePosterConfig().fields,
        dateTimeLabel: 'శుక్రవారం ఉదయం 6:00 గంటలకు',
        venueOrAddress: 'ఇంటి నం. 4-15, రాజమండ్రి',
      },
    });

    const merged = applyBrandToPosterConfig(brand, houseDedication);

    expect(merged.fields.speakerHonorific).toBe('');
    expect(merged.fields.speakerOrHonoreeName).toBe(brand.pastorNameTe);
    // Custom venue and non-sunday timing must be preserved
    expect(merged.fields.venueOrAddress).toBe('ఇంటి నం. 4-15, రాజమండ్రి');
    expect(merged.fields.dateTimeLabel).toBe('శుక్రవారం ఉదయం 6:00 గంటలకు');

    // Template fallback address should be replaced by brand.defaultAddress
    const fallbackConfig = makePosterConfig({
      templateId: 'fasting-prayer',
      fields: {
        ...makePosterConfig().fields,
        venueOrAddress: 'మెయిన్ రోడ్, విజయవాడ - 520002',
      },
    });
    expect(applyBrandToPosterConfig(brand, fallbackConfig).fields.venueOrAddress).toBe(
      brand.defaultAddress,
    );
  });

  it('keeps celebrant portrait and name clean on birthday-blessing while applying church brand', () => {
    const brand = makeBrandProfile();
    const celebrantPhoto = 'data:image/jpeg;base64,CELEBRANT_PHOTO';
    const birthday = makePosterConfig({
      templateId: 'birthday-blessing',
      fields: {
        ...makePosterConfig().fields,
        speakerOrHonoreeName: 'సోదరి మరియమ్మ',
        speakerHonorific: 'ప్రియమైన',
        portraitDataUrl: celebrantPhoto,
        portraitFrameStyle: 'rounded',
        showPortrait: true,
        venueOrAddress: '',
      },
    });

    const merged = applyBrandToPosterConfig(brand, birthday);

    expect(merged.fields.portraitDataUrl).toBe(celebrantPhoto);
    expect(merged.fields.speakerOrHonoreeName).toBe('సోదరి మరియమ్మ');
    expect(merged.fields.speakerHonorific).toBe('ప్రియమైన');
    expect(merged.fields.portraitFrameStyle).toBe('rounded');
    expect(merged.fields.churchNameTe).toBe(brand.churchNameTe);
    expect(merged.fields.churchNameEn).toBe(brand.churchNameEn);
    expect(merged.fields.churchLogoDataUrl).toBe(brand.logoDataUrl);
    expect(merged.fields.venueOrAddress).toBe(brand.defaultAddress);
    expect(merged.fields.contactPhone).toBe(brand.defaultPhone);
  });

  it('keeps departed portrait, honoree name, and dignified-slate theme intact on condolence-memorial', () => {
    const brand = makeBrandProfile({ preferredTheme: 'warm-sunrise' });
    const condolence = makePosterConfig({
      templateId: 'condolence-memorial',
      themeId: 'dignified-slate',
      fields: {
        ...makePosterConfig().fields,
        speakerOrHonoreeName: 'కీ.శే. యోసేపు గారు',
        speakerHonorific: 'ప్రభువు నందు నిద్రించిన',
        portraitDataUrl: undefined,
        portraitFrameStyle: 'circle',
        showPortrait: false,
        venueOrAddress: '',
      },
    });

    const merged = applyBrandToPosterConfig(brand, condolence);

    expect(merged.themeId).toBe('dignified-slate');
    expect(merged.fields.portraitDataUrl).toBeUndefined();
    expect(merged.fields.showPortrait).toBe(false);
    expect(merged.fields.speakerOrHonoreeName).toBe('కీ.శే. యోసేపు గారు');
    expect(merged.fields.speakerHonorific).toBe('ప్రభువు నందు నిద్రించిన');
    expect(merged.fields.churchNameTe).toBe(brand.churchNameTe);
    expect(merged.fields.churchLogoDataUrl).toBe(brand.logoDataUrl);
    expect(merged.fields.venueOrAddress).toBe(brand.defaultAddress);
    expect(merged.fields.contactPhone).toBe(brand.defaultPhone);
  });

  it('does not inject pastor portrait or overwrite team speaker on vbs-announcement and sermon-takeaway', () => {
    const brand = makeBrandProfile();

    const vbs = makePosterConfig({
      templateId: 'vbs-announcement',
      fields: {
        ...makePosterConfig().fields,
        speakerOrHonoreeName: 'సండే స్కూల్ & VBS టీమ్',
        speakerHonorific: '',
        portraitDataUrl: undefined,
        showPortrait: false,
      },
    });
    const mergedVbs = applyBrandToPosterConfig(brand, vbs);
    expect(mergedVbs.fields.speakerOrHonoreeName).toBe('సండే స్కూల్ & VBS టీమ్');
    expect(mergedVbs.fields.portraitDataUrl).toBeUndefined();
    expect(mergedVbs.fields.showPortrait).toBe(false);

    const sermon = makePosterConfig({
      templateId: 'sermon-takeaway',
      fields: {
        ...makePosterConfig().fields,
        portraitDataUrl: undefined,
        showPortrait: false,
      },
    });
    const mergedSermon = applyBrandToPosterConfig(brand, sermon);
    expect(mergedSermon.fields.speakerOrHonoreeName).toBe(brand.pastorNameTe);
    expect(mergedSermon.fields.portraitDataUrl).toBeUndefined();
    expect(mergedSermon.fields.showPortrait).toBe(false);
  });

  it('preserves visualEffects cleanly and supports oval, octagon, and polaroid frame styles', () => {
    const brand = makeBrandProfile({ pastorFrameStyle: 'octagon' });
    const configWithEffects = makePosterConfig({
      templateId: 'sunday-worship',
      visualEffects: {
        filterId: 'golden-hour',
        timeOfDayMode: 'sunset',
        filterIntensity: 75,
        backdropScrim: 45,
        backdropBlur: 6,
        borderFrameId: 'double-gold',
      },
    });

    const merged = applyBrandToPosterConfig(brand, configWithEffects);
    expect(merged.fields.portraitFrameStyle).toBe('octagon');
    expect(merged.visualEffects).toEqual(configWithEffects.visualEffects);
    expect(merged.visualEffects).not.toBe(configWithEffects.visualEffects);

    const birthdayPolaroid = makePosterConfig({
      templateId: 'birthday-blessing',
      visualEffects: {
        filterId: 'soft-glow',
        timeOfDayMode: 'daylight',
        filterIntensity: 60,
        backdropScrim: 25,
        backdropBlur: 2,
        borderFrameId: 'festive-floral',
      },
      fields: {
        ...makePosterConfig().fields,
        portraitFrameStyle: 'polaroid',
        portraitDataUrl: 'data:image/jpeg;base64,CELEBRANT',
        showPortrait: true,
      },
    });

    const mergedBirthday = applyBrandToPosterConfig(brand, birthdayPolaroid);
    expect(mergedBirthday.fields.portraitFrameStyle).toBe('polaroid');
    expect(mergedBirthday.visualEffects).toEqual(birthdayPolaroid.visualEffects);
  });
});

describe('VaultBackupPayload export, validation, and restore', () => {
  beforeEach(async () => {
    await clearBrandProfile();
    await clearAllDrafts();
  });

  it('round-trips brand profile and drafts through JSON serialization and restore', async () => {
    const brand = makeBrandProfile();
    const draft1 = makeDraft('d1', 10000);
    const draft2 = makeDraft('d2', 20000);

    await saveBrandProfile(brand);
    await saveFlyerDraft(draft1);
    await saveFlyerDraft(draft2);

    const payload = await buildVaultBackupPayload();
    expect(payload.schemaVersion).toBe(1);
    expect(payload.brand).toEqual(brand);
    expect(payload.drafts.map((d) => d.id)).toEqual(['d2', 'd1']);

    const rawJson = serializeVaultBackup(payload);

    await clearBrandProfile();
    await clearAllDrafts();
    expect(await getBrandProfile()).toBeNull();
    expect(await listSavedDrafts()).toEqual([]);

    const result = await restoreVaultBackup(rawJson);
    expect(result).toEqual({ brandRestored: true, draftsRestored: 2 });

    expect(await getBrandProfile()).toEqual(brand);
    expect((await listSavedDrafts()).map((d) => d.id)).toEqual(['d2', 'd1']);
  });

  it('restores backup with brand: null cleanly', async () => {
    const draft = makeDraft('only-draft', 12000);
    const rawJson = serializeVaultBackup({
      schemaVersion: 1,
      exportedAt: '2026-12-15T10:00:00.000Z',
      brand: null,
      drafts: [draft],
    });

    const result = await restoreVaultBackup(rawJson);
    expect(result).toEqual({ brandRestored: false, draftsRestored: 1 });
    expect(await getBrandProfile()).toBeNull();
    expect(await listSavedDrafts()).toHaveLength(1);
  });

  it('throws descriptive errors on malformed JSON or invalid schema and leaves IndexedDB untouched', async () => {
    const existingBrand = await saveBrandProfile(makeBrandProfile());
    const existingDraft = await saveFlyerDraft(makeDraft('keep-me', 5000));

    expect(() => parseAndValidateBackup('')).toThrow(/empty/i);
    expect(() => parseAndValidateBackup('{not json')).toThrow(/not valid JSON/i);
    expect(() => parseAndValidateBackup('[]')).toThrow(/JSON object/i);
    expect(() =>
      parseAndValidateBackup(
        JSON.stringify({
          schemaVersion: 2,
          exportedAt: '2026-01-01T00:00:00.000Z',
          brand: null,
          drafts: [],
        }),
      ),
    ).toThrow(/schemaVersion/i);

    expect(() =>
      parseAndValidateBackup(
        JSON.stringify({
          schemaVersion: 1,
          exportedAt: '2026-01-01T00:00:00.000Z',
          brand: { ...existingBrand, preferredTheme: 'neon-pink' },
          drafts: [],
        }),
      ),
    ).toThrow(/preferredTheme/i);

    const invalidDraftPayload = JSON.stringify({
      schemaVersion: 1,
      exportedAt: '2026-01-01T00:00:00.000Z',
      brand: null,
      drafts: [
        {
          ...existingDraft,
          config: {
            ...existingDraft.config,
            fields: {
              ...existingDraft.config.fields,
              sermonPoints: ['only-one'],
            },
          },
        },
      ],
    });

    await expect(restoreVaultBackup(invalidDraftPayload)).rejects.toThrow(
      /sermonPoints/i,
    );

    // Existing data must remain intact when validation fails
    expect(await getBrandProfile()).toEqual(existingBrand);
    expect(await listSavedDrafts()).toEqual([existingDraft]);
  });

  it('round-trips visualEffects, customBackgroundAttribution, and polaroid/octagon/oval frames', async () => {
    const brand = makeBrandProfile({ pastorFrameStyle: 'octagon' });
    const richDraft = makeDraft('rich-effects', 30000, {
      config: makePosterConfig({
        id: 'cfg-rich',
        customBackgroundDataUrl: 'data:image/jpeg;base64,/9j/BG',
        customBackgroundAttribution: 'Photo by Church Media Team (CC0)',
        visualEffects: {
          filterId: 'cinema-vignette',
          timeOfDayMode: 'night',
          filterIntensity: 80,
          backdropScrim: 55,
          backdropBlur: 8,
          borderFrameId: 'arch-sanctuary',
        },
        fields: {
          ...makePosterConfig().fields,
          portraitFrameStyle: 'polaroid',
        },
      }),
    });
    const ovalDraft = makeDraft('oval-frame', 25000, {
      config: makePosterConfig({
        id: 'cfg-oval',
        fields: {
          ...makePosterConfig().fields,
          portraitFrameStyle: 'oval',
        },
      }),
    });

    await saveBrandProfile(brand);
    await saveFlyerDraft(richDraft);
    await saveFlyerDraft(ovalDraft);

    const payload = await buildVaultBackupPayload();
    const rawJson = serializeVaultBackup(payload);

    await clearBrandProfile();
    await clearAllDrafts();

    const restoreResult = await restoreVaultBackup(rawJson);
    expect(restoreResult).toEqual({ brandRestored: true, draftsRestored: 2 });

    const restoredBrand = await getBrandProfile();
    expect(restoredBrand).toEqual(brand);
    expect(restoredBrand?.pastorFrameStyle).toBe('octagon');

    const restoredDrafts = await listSavedDrafts();
    expect(restoredDrafts).toEqual([richDraft, ovalDraft]);
    expect(restoredDrafts[0]?.config.visualEffects).toEqual(
      richDraft.config.visualEffects,
    );
    expect(restoredDrafts[0]?.config.customBackgroundAttribution).toBe(
      'Photo by Church Media Team (CC0)',
    );
    expect(restoredDrafts[0]?.config.fields.portraitFrameStyle).toBe('polaroid');
    expect(restoredDrafts[1]?.config.fields.portraitFrameStyle).toBe('oval');
  });

  it('restores legacy v1 JSON backups that omit visualEffects and customBackgroundAttribution', async () => {
    const legacyDraft = makeDraft('legacy-1', 15000);
    delete legacyDraft.config.visualEffects;
    delete legacyDraft.config.customBackgroundAttribution;

    const legacyJson = JSON.stringify({
      schemaVersion: 1,
      exportedAt: '2026-01-10T08:00:00.000Z',
      brand: makeBrandProfile({ pastorFrameStyle: 'circle' }),
      drafts: [legacyDraft],
    });

    const result = await restoreVaultBackup(legacyJson);
    expect(result).toEqual({ brandRestored: true, draftsRestored: 1 });

    const restored = await listSavedDrafts();
    expect(restored).toHaveLength(1);
    expect(restored[0]?.config.visualEffects).toBeUndefined();
    expect(restored[0]?.config.customBackgroundAttribution).toBeUndefined();
  });

  it('rejects malformed visualEffects or out-of-range effect sliders without mutating IndexedDB', async () => {
    const existingDraft = await saveFlyerDraft(makeDraft('safe-draft', 9000));
    const baseDraft = makeDraft('bad-effects', 10000);

    const makeBackupWithEffects = (visualEffects: unknown): string =>
      JSON.stringify({
        schemaVersion: 1,
        exportedAt: '2026-12-15T12:00:00.000Z',
        brand: null,
        drafts: [
          {
            ...baseDraft,
            config: {
              ...baseDraft.config,
              visualEffects,
            },
          },
        ],
      });

    expect(() =>
      parseAndValidateBackup(
        makeBackupWithEffects({
          filterId: 'invalid-filter',
          timeOfDayMode: 'auto',
          filterIntensity: 50,
          backdropScrim: 40,
          backdropBlur: 4,
          borderFrameId: 'auto-optimal',
        }),
      ),
    ).toThrow(/filterId/i);

    await expect(
      restoreVaultBackup(
        makeBackupWithEffects({
          filterId: 'clean',
          timeOfDayMode: 'auto',
          filterIntensity: 50,
          backdropScrim: 95,
          backdropBlur: 4,
          borderFrameId: 'auto-optimal',
        }),
      ),
    ).rejects.toThrow(/backdropScrim/i);

    expect(() =>
      parseAndValidateBackup(
        makeBackupWithEffects({
          filterId: 'clean',
          timeOfDayMode: 'auto',
          filterIntensity: 50,
          backdropScrim: 40,
          backdropBlur: 24,
          borderFrameId: 'auto-optimal',
        }),
      ),
    ).toThrow(/backdropBlur/i);

    expect(() =>
      parseAndValidateBackup(
        makeBackupWithEffects({
          filterId: 'clean',
          timeOfDayMode: 'auto',
          filterIntensity: 50,
          backdropScrim: 40,
          backdropBlur: 4,
          borderFrameId: 'auto-optimal',
          designStyleId: 'unknown-design-style',
        }),
      ),
    ).toThrow(/designStyleId/i);

    expect(await listSavedDrafts()).toEqual([existingDraft]);
  });

  it('round-trips new designStyleId, double-ring/starburst-crest frames, and seasonal filters/borders', async () => {
    const brand = makeBrandProfile({ pastorFrameStyle: 'double-ring' });
    const festiveDraft = makeDraft('festive-design', 40000, {
      config: makePosterConfig({
        id: 'cfg-festive',
        visualEffects: {
          filterId: 'festive-sparkle',
          timeOfDayMode: 'night',
          filterIntensity: 85,
          backdropScrim: 45,
          backdropBlur: 4,
          borderFrameId: 'christmas-star-rays',
          designStyleId: 'festive-ribbon',
        },
        fields: {
          ...makePosterConfig().fields,
          portraitFrameStyle: 'starburst-crest',
        },
      }),
    });
    const royalDraft = makeDraft('royal-design', 35000, {
      config: makePosterConfig({
        id: 'cfg-royal',
        visualEffects: {
          filterId: 'royal-velvet',
          timeOfDayMode: 'sunset',
          filterIntensity: 70,
          backdropScrim: 50,
          backdropBlur: 6,
          borderFrameId: 'royal-filigree',
          designStyleId: 'modern-split-hero',
        },
        fields: {
          ...makePosterConfig().fields,
          portraitFrameStyle: 'double-ring',
        },
      }),
    });

    await saveBrandProfile(brand);
    await saveFlyerDraft(festiveDraft);
    await saveFlyerDraft(royalDraft);

    const rawJson = serializeVaultBackup(await buildVaultBackupPayload());
    await clearBrandProfile();
    await clearAllDrafts();

    const restoreResult = await restoreVaultBackup(rawJson);
    expect(restoreResult).toEqual({ brandRestored: true, draftsRestored: 2 });

    const restoredBrand = await getBrandProfile();
    expect(restoredBrand?.pastorFrameStyle).toBe('double-ring');

    const restoredDrafts = await listSavedDrafts();
    expect(restoredDrafts).toEqual([festiveDraft, royalDraft]);
    expect(restoredDrafts[0]?.config.visualEffects?.designStyleId).toBe(
      'festive-ribbon',
    );
    expect(restoredDrafts[0]?.config.visualEffects?.filterId).toBe(
      'festive-sparkle',
    );
    expect(restoredDrafts[0]?.config.visualEffects?.borderFrameId).toBe(
      'christmas-star-rays',
    );
    expect(restoredDrafts[0]?.config.fields.portraitFrameStyle).toBe(
      'starburst-crest',
    );
    expect(restoredDrafts[1]?.config.visualEffects?.designStyleId).toBe(
      'modern-split-hero',
    );
  });
});

describe('imageUtils client-side compression & OOM-safe cleanup', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('computes aspect-ratio-preserving dimensions without upscaling', () => {
    expect(computeScaledDimensions(4000, 3000, 960)).toEqual({
      width: 960,
      height: 720,
    });
    expect(computeScaledDimensions(1500, 3000, 960)).toEqual({
      width: 480,
      height: 960,
    });
    expect(computeScaledDimensions(320, 240, 512)).toEqual({
      width: 320,
      height: 240,
    });
    expect(() => computeScaledDimensions(0, 100, 512)).toThrow();
  });

  it('resizes logos as PNG preserving transparency and revokes object URLs', async () => {
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL');
    const createUrlSpy = vi
      .spyOn(URL, 'createObjectURL')
      .mockReturnValue('blob:mock-logo-url');

    const drawImage = vi.fn();
    const clearRect = vi.fn();
    const fillRect = vi.fn();
    const toDataURL = vi.fn(() => 'data:image/png;base64,COMPRESSED_LOGO');

    const originalCreateElement = document.createElement.bind(document);
    const createdCanvases: HTMLCanvasElement[] = [];
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      const el = originalCreateElement(tagName);
      if (tagName.toLowerCase() === 'canvas') {
        const canvas = el as HTMLCanvasElement;
        createdCanvases.push(canvas);
        vi.spyOn(canvas, 'getContext').mockReturnValue({
          drawImage,
          clearRect,
          fillRect,
          fillStyle: '',
        } as unknown as CanvasRenderingContext2D);
        vi.spyOn(canvas, 'toDataURL').mockImplementation(toDataURL);
      }
      return el;
    });

    class MockImage {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      naturalWidth = 1024;
      naturalHeight = 512;
      width = 1024;
      height = 512;
      set src(_value: string) {
        queueMicrotask(() => this.onload?.());
      }
    }
    vi.stubGlobal('Image', MockImage);

    const file = new File(['logo-bytes'], 'church-logo.png', {
      type: 'image/png',
    });
    const dataUrl = await compressImageFile(file, {
      maxDimension: 512,
      mimeType: 'image/png',
    });

    expect(dataUrl).toBe('data:image/png;base64,COMPRESSED_LOGO');
    expect(createUrlSpy).toHaveBeenCalledWith(file);
    expect(revokeSpy).toHaveBeenCalledWith('blob:mock-logo-url');
    expect(clearRect).toHaveBeenCalledWith(0, 0, 512, 256);
    expect(fillRect).not.toHaveBeenCalled();
    expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 512, 256);
    expect(toDataURL).toHaveBeenCalledWith('image/png');
    expect(createdCanvases[0]?.width).toBe(0);
    expect(createdCanvases[0]?.height).toBe(0);
  });

  it('compresses portraits to JPEG 0.82 with white background fill and handles decode errors safely', async () => {
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL');
    vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock-portrait-url');

    const drawImage = vi.fn();
    const clearRect = vi.fn();
    const fillRect = vi.fn();
    const toDataURL = vi.fn(() => 'data:image/jpeg;base64,COMPRESSED_PORTRAIT');

    const originalCreateElement = document.createElement.bind(document);
    vi.spyOn(document, 'createElement').mockImplementation((tagName: string) => {
      const el = originalCreateElement(tagName);
      if (tagName.toLowerCase() === 'canvas') {
        const canvas = el as HTMLCanvasElement;
        vi.spyOn(canvas, 'getContext').mockReturnValue({
          drawImage,
          clearRect,
          fillRect,
          fillStyle: '',
        } as unknown as CanvasRenderingContext2D);
        vi.spyOn(canvas, 'toDataURL').mockImplementation(toDataURL);
      }
      return el;
    });

    let shouldFail = false;
    class MockImage {
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      naturalWidth = 1920;
      naturalHeight = 2560;
      width = 1920;
      height = 2560;
      set src(_value: string) {
        queueMicrotask(() => {
          if (shouldFail) {
            this.onerror?.();
          } else {
            this.onload?.();
          }
        });
      }
    }
    vi.stubGlobal('Image', MockImage);

    const blob = new Blob(['photo-bytes'], { type: 'image/jpeg' });
    const result = await compressImageDataUrl(blob, {
      maxDimension: 960,
      mimeType: 'image/jpeg',
      quality: 0.82,
    });

    expect(result).toBe('data:image/jpeg;base64,COMPRESSED_PORTRAIT');
    expect(fillRect).toHaveBeenCalledWith(0, 0, 720, 960);
    expect(toDataURL).toHaveBeenCalledWith('image/jpeg', 0.82);
    expect(revokeSpy).toHaveBeenCalledWith('blob:mock-portrait-url');

    shouldFail = true;
    await expect(
      compressImageDataUrl(blob, { maxDimension: 960, mimeType: 'image/jpeg' }),
    ).rejects.toThrow(/decode/i);
    expect(revokeSpy).toHaveBeenCalledTimes(2);

    const nonImage = new File(['hello'], 'notes.txt', { type: 'text/plain' });
    await expect(
      compressImageFile(nonImage, { maxDimension: 512 }),
    ).rejects.toThrow(/Unsupported file type/i);
  });
});
