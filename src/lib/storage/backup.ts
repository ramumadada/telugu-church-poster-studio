import type {
  BibleVerseSelection,
  ChurchBrandProfile,
  ExportFormatId,
  ExportImageType,
  FontPairId,
  PhotoFrameStyle,
  PosterBorderFrameId,
  PosterConfig,
  PosterDesignStyleId,
  PosterFields,
  PosterFilterId,
  PosterVisualEffects,
  SavedFlyerDraft,
  TemplateId,
  ThemeId,
  TimeOfDayMode,
  VaultBackupPayload,
} from '../../types/poster';
import {
  getBrandProfile,
  listSavedDrafts,
  replaceVaultContents,
} from './brandVault';

const VALID_TEMPLATE_IDS: ReadonlySet<TemplateId> = new Set<TemplateId>([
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

const VALID_FORMAT_IDS: ReadonlySet<ExportFormatId> = new Set<ExportFormatId>([
  'whatsapp-status',
  'whatsapp-group',
  'square',
]);

const VALID_IMAGE_TYPES: ReadonlySet<ExportImageType> = new Set<ExportImageType>([
  'png',
  'jpeg',
]);

const VALID_THEME_IDS: ReadonlySet<ThemeId> = new Set<ThemeId>([
  'royal-gold',
  'warm-sunrise',
  'deep-maroon',
  'emerald-ivory',
  'dignified-slate',
]);

const VALID_FONT_PAIR_IDS: ReadonlySet<FontPairId> = new Set<FontPairId>([
  'ramabhadra-anek',
  'anek-noto',
  'ramabhadra-mandali',
  'peddana-anek',
]);

const VALID_FRAME_STYLES: ReadonlySet<PhotoFrameStyle> = new Set<PhotoFrameStyle>([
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

const VALID_TIME_OF_DAY_MODES: ReadonlySet<TimeOfDayMode> =
  new Set<TimeOfDayMode>(['auto', 'dawn', 'daylight', 'sunset', 'night']);

const VALID_FILTER_IDS: ReadonlySet<PosterFilterId> = new Set<PosterFilterId>([
  'auto-time',
  'clean',
  'golden-hour',
  'cinema-vignette',
  'matte-editorial',
  'midnight-indigo',
  'soft-glow',
  'monochrome-grace',
  'festive-sparkle',
  'royal-velvet',
  'crisp-hdr',
  'vintage-sepia',
]);

const VALID_BORDER_FRAME_IDS: ReadonlySet<PosterBorderFrameId> =
  new Set<PosterBorderFrameId>([
    'auto-optimal',
    'double-gold',
    'arch-sanctuary',
    'minimal-modern',
    'floating-glass',
    'festive-floral',
    'solemn-ribbon',
    'christmas-star-rays',
    'easter-halo-arch',
    'royal-filigree',
  ]);

const VALID_DESIGN_STYLE_IDS: ReadonlySet<PosterDesignStyleId> =
  new Set<PosterDesignStyleId>([
    'classic-sanctuary',
    'modern-split-hero',
    'editorial-glass',
    'minimal-bold-type',
    'festive-ribbon',
  ]);

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertString(value: unknown, path: string): string {
  if (typeof value !== 'string') {
    throw new Error(`Invalid backup: "${path}" must be a string.`);
  }
  return value;
}

function assertNonEmptyString(value: unknown, path: string): string {
  const str = assertString(value, path);
  if (!str.trim()) {
    throw new Error(`Invalid backup: "${path}" must be a non-empty string.`);
  }
  return str;
}

function assertOptionalString(value: unknown, path: string): string | undefined {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') {
    throw new Error(`Invalid backup: "${path}" must be a string when present.`);
  }
  return value;
}

function assertBoolean(value: unknown, path: string): boolean {
  if (typeof value !== 'boolean') {
    throw new Error(`Invalid backup: "${path}" must be a boolean.`);
  }
  return value;
}

function assertFiniteNumber(value: unknown, path: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new Error(`Invalid backup: "${path}" must be a finite number.`);
  }
  return value;
}

function assertFiniteNumberInRange(
  value: unknown,
  min: number,
  max: number,
  path: string,
): number {
  const num = assertFiniteNumber(value, path);
  if (num < min || num > max) {
    throw new Error(
      `Invalid backup: "${path}" must be between ${min} and ${max}.`,
    );
  }
  return num;
}

function assertEnum<T extends string>(
  value: unknown,
  allowed: ReadonlySet<T>,
  path: string,
): T {
  if (typeof value !== 'string' || !allowed.has(value as T)) {
    throw new Error(`Invalid backup: "${path}" has unsupported value "${String(value)}".`);
  }
  return value as T;
}

function validateBrandProfile(raw: unknown): ChurchBrandProfile {
  if (!isPlainRecord(raw)) {
    throw new Error('Invalid backup: "brand" must be an object or null.');
  }

  const brand: ChurchBrandProfile = {
    id: assertNonEmptyString(raw.id, 'brand.id'),
    churchNameTe: assertString(raw.churchNameTe, 'brand.churchNameTe'),
    churchNameEn: assertString(raw.churchNameEn, 'brand.churchNameEn'),
    taglineTe: assertString(raw.taglineTe, 'brand.taglineTe'),
    taglineEn: assertString(raw.taglineEn, 'brand.taglineEn'),
    pastorNameTe: assertString(raw.pastorNameTe, 'brand.pastorNameTe'),
    pastorNameEn: assertString(raw.pastorNameEn, 'brand.pastorNameEn'),
    useDaivajanuluHonorific: assertBoolean(
      raw.useDaivajanuluHonorific,
      'brand.useDaivajanuluHonorific',
    ),
    pastorFrameStyle: assertEnum(
      raw.pastorFrameStyle,
      VALID_FRAME_STYLES,
      'brand.pastorFrameStyle',
    ),
    defaultTimings: assertString(raw.defaultTimings, 'brand.defaultTimings'),
    defaultAddress: assertString(raw.defaultAddress, 'brand.defaultAddress'),
    defaultPhone: assertString(raw.defaultPhone, 'brand.defaultPhone'),
    preferredTheme: assertEnum(
      raw.preferredTheme,
      VALID_THEME_IDS,
      'brand.preferredTheme',
    ),
    preferredFontPair: assertEnum(
      raw.preferredFontPair,
      VALID_FONT_PAIR_IDS,
      'brand.preferredFontPair',
    ),
    updatedAt: assertFiniteNumber(raw.updatedAt, 'brand.updatedAt'),
  };

  const logoDataUrl = assertOptionalString(raw.logoDataUrl, 'brand.logoDataUrl');
  if (logoDataUrl !== undefined) {
    brand.logoDataUrl = logoDataUrl;
  }

  const pastorPhotoDataUrl = assertOptionalString(
    raw.pastorPhotoDataUrl,
    'brand.pastorPhotoDataUrl',
  );
  if (pastorPhotoDataUrl !== undefined) {
    brand.pastorPhotoDataUrl = pastorPhotoDataUrl;
  }

  return brand;
}

function validateBibleVerse(raw: unknown, path: string): BibleVerseSelection {
  if (!isPlainRecord(raw)) {
    throw new Error(`Invalid backup: "${path}" must be an object.`);
  }

  const source = raw.source;
  if (source !== 'irv-te' && source !== 'custom') {
    throw new Error(`Invalid backup: "${path}.source" must be "irv-te" or "custom".`);
  }

  const verse: BibleVerseSelection = {
    referenceTe: assertString(raw.referenceTe, `${path}.referenceTe`),
    referenceEn: assertString(raw.referenceEn, `${path}.referenceEn`),
    textTe: assertString(raw.textTe, `${path}.textTe`),
    textEn: assertString(raw.textEn, `${path}.textEn`),
    source,
  };

  const bookCode = assertOptionalString(raw.bookCode, `${path}.bookCode`);
  if (bookCode !== undefined) {
    verse.bookCode = bookCode;
  }
  if (raw.chapter !== undefined) {
    verse.chapter = assertFiniteNumber(raw.chapter, `${path}.chapter`);
  }
  const verseRange = assertOptionalString(raw.verseRange, `${path}.verseRange`);
  if (verseRange !== undefined) {
    verse.verseRange = verseRange;
  }

  return verse;
}

function validatePosterFields(raw: unknown, path: string): PosterFields {
  if (!isPlainRecord(raw)) {
    throw new Error(`Invalid backup: "${path}" must be an object.`);
  }

  if (!Array.isArray(raw.sermonPoints) || raw.sermonPoints.length !== 3) {
    throw new Error(
      `Invalid backup: "${path}.sermonPoints" must be an array of 3 strings.`,
    );
  }
  const sermonPoints: [string, string, string] = [
    assertString(raw.sermonPoints[0], `${path}.sermonPoints[0]`),
    assertString(raw.sermonPoints[1], `${path}.sermonPoints[1]`),
    assertString(raw.sermonPoints[2], `${path}.sermonPoints[2]`),
  ];

  const fields: PosterFields = {
    eventTitleTe: assertString(raw.eventTitleTe, `${path}.eventTitleTe`),
    eventTitleEn: assertString(raw.eventTitleEn, `${path}.eventTitleEn`),
    subtitleTe: assertString(raw.subtitleTe, `${path}.subtitleTe`),
    dateTimeLabel: assertString(raw.dateTimeLabel, `${path}.dateTimeLabel`),
    secondaryTimingLabel: assertString(
      raw.secondaryTimingLabel,
      `${path}.secondaryTimingLabel`,
    ),
    venueOrAddress: assertString(raw.venueOrAddress, `${path}.venueOrAddress`),
    speakerOrHonoreeName: assertString(
      raw.speakerOrHonoreeName,
      `${path}.speakerOrHonoreeName`,
    ),
    speakerHonorific: assertString(raw.speakerHonorific, `${path}.speakerHonorific`),
    portraitFrameStyle: assertEnum(
      raw.portraitFrameStyle,
      VALID_FRAME_STYLES,
      `${path}.portraitFrameStyle`,
    ),
    showPortrait: assertBoolean(raw.showPortrait, `${path}.showPortrait`),
    verse: validateBibleVerse(raw.verse, `${path}.verse`),
    showEnglishVerse: assertBoolean(raw.showEnglishVerse, `${path}.showEnglishVerse`),
    customNote: assertString(raw.customNote, `${path}.customNote`),
    sermonPoints,
    sermonApplication: assertString(raw.sermonApplication, `${path}.sermonApplication`),
    churchNameTe: assertString(raw.churchNameTe, `${path}.churchNameTe`),
    churchNameEn: assertString(raw.churchNameEn, `${path}.churchNameEn`),
    contactPhone: assertString(raw.contactPhone, `${path}.contactPhone`),
  };

  const portraitDataUrl = assertOptionalString(
    raw.portraitDataUrl,
    `${path}.portraitDataUrl`,
  );
  if (portraitDataUrl !== undefined) {
    fields.portraitDataUrl = portraitDataUrl;
  }

  const churchLogoDataUrl = assertOptionalString(
    raw.churchLogoDataUrl,
    `${path}.churchLogoDataUrl`,
  );
  if (churchLogoDataUrl !== undefined) {
    fields.churchLogoDataUrl = churchLogoDataUrl;
  }

  return fields;
}

function validatePosterConfig(raw: unknown, path: string): PosterConfig {
  if (!isPlainRecord(raw)) {
    throw new Error(`Invalid backup: "${path}" must be an object.`);
  }

  const config: PosterConfig = {
    id: assertNonEmptyString(raw.id, `${path}.id`),
    templateId: assertEnum(
      raw.templateId,
      VALID_TEMPLATE_IDS,
      `${path}.templateId`,
    ),
    formatId: assertEnum(raw.formatId, VALID_FORMAT_IDS, `${path}.formatId`),
    themeId: assertEnum(raw.themeId, VALID_THEME_IDS, `${path}.themeId`),
    fontPairId: assertEnum(
      raw.fontPairId,
      VALID_FONT_PAIR_IDS,
      `${path}.fontPairId`,
    ),
    imageType: assertEnum(
      raw.imageType,
      VALID_IMAGE_TYPES,
      `${path}.imageType`,
    ),
    showSafeZones: assertBoolean(raw.showSafeZones, `${path}.showSafeZones`),
    showFooterCredit: assertBoolean(
      raw.showFooterCredit,
      `${path}.showFooterCredit`,
    ),
    footerCreditText: assertString(
      raw.footerCreditText,
      `${path}.footerCreditText`,
    ),
    fields: validatePosterFields(raw.fields, `${path}.fields`),
    updatedAt: assertFiniteNumber(raw.updatedAt, `${path}.updatedAt`),
  };

  const customBackgroundDataUrl = assertOptionalString(
    raw.customBackgroundDataUrl,
    `${path}.customBackgroundDataUrl`,
  );
  if (customBackgroundDataUrl !== undefined) {
    config.customBackgroundDataUrl = customBackgroundDataUrl;
  }

  const customBackgroundAttribution = assertOptionalString(
    raw.customBackgroundAttribution,
    `${path}.customBackgroundAttribution`,
  );
  if (customBackgroundAttribution !== undefined) {
    config.customBackgroundAttribution = customBackgroundAttribution;
  }

  if (raw.visualEffects !== undefined) {
    config.visualEffects = validateVisualEffects(
      raw.visualEffects,
      `${path}.visualEffects`,
    );
  }

  return config;
}

function validateVisualEffects(
  raw: unknown,
  path: string,
): PosterVisualEffects {
  if (!isPlainRecord(raw)) {
    throw new Error(`Invalid backup: "${path}" must be an object.`);
  }

  const effects: PosterVisualEffects = {
    filterId: assertEnum(
      raw.filterId,
      VALID_FILTER_IDS,
      `${path}.filterId`,
    ),
    timeOfDayMode: assertEnum(
      raw.timeOfDayMode,
      VALID_TIME_OF_DAY_MODES,
      `${path}.timeOfDayMode`,
    ),
    filterIntensity: assertFiniteNumberInRange(
      raw.filterIntensity,
      0,
      100,
      `${path}.filterIntensity`,
    ),
    backdropScrim: assertFiniteNumberInRange(
      raw.backdropScrim,
      0,
      85,
      `${path}.backdropScrim`,
    ),
    backdropBlur: assertFiniteNumberInRange(
      raw.backdropBlur,
      0,
      16,
      `${path}.backdropBlur`,
    ),
    borderFrameId: assertEnum(
      raw.borderFrameId,
      VALID_BORDER_FRAME_IDS,
      `${path}.borderFrameId`,
    ),
  };

  if (raw.designStyleId !== undefined) {
    effects.designStyleId = assertEnum(
      raw.designStyleId,
      VALID_DESIGN_STYLE_IDS,
      `${path}.designStyleId`,
    );
  }

  return effects;
}

function validateSavedDraft(raw: unknown, index: number): SavedFlyerDraft {
  const path = `drafts[${index}]`;
  if (!isPlainRecord(raw)) {
    throw new Error(`Invalid backup: "${path}" must be an object.`);
  }

  return {
    id: assertNonEmptyString(raw.id, `${path}.id`),
    label: assertString(raw.label, `${path}.label`),
    config: validatePosterConfig(raw.config, `${path}.config`),
    createdAt: assertFiniteNumber(raw.createdAt, `${path}.createdAt`),
    updatedAt: assertFiniteNumber(raw.updatedAt, `${path}.updatedAt`),
  };
}

/**
 * Builds a complete VaultBackupPayload snapshot from IndexedDB.
 */
export async function buildVaultBackupPayload(): Promise<VaultBackupPayload> {
  const [brand, drafts] = await Promise.all([
    getBrandProfile(),
    listSavedDrafts(),
  ]);

  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    brand,
    drafts,
  };
}

/**
 * Serializes a VaultBackupPayload to formatted JSON text.
 */
export function serializeVaultBackup(payload: VaultBackupPayload): string {
  return JSON.stringify(payload, null, 2);
}

/**
 * Convenience helper that builds a backup payload and returns serialized JSON + downloadable Blob + filename.
 */
export async function exportVaultBackup(): Promise<{
  payload: VaultBackupPayload;
  json: string;
  blob: Blob;
  filename: string;
}> {
  const payload = await buildVaultBackupPayload();
  const json = serializeVaultBackup(payload);
  const blob = new Blob([json], { type: 'application/json' });
  const dateStamp = payload.exportedAt.slice(0, 10);
  const filename = `church-poster-backup-${dateStamp}.json`;
  return { payload, json, blob, filename };
}

/**
 * Parses and strictly validates a VaultBackupPayload JSON string before any storage writes.
 */
export function parseAndValidateBackup(rawJson: string): VaultBackupPayload {
  if (typeof rawJson !== 'string' || !rawJson.trim()) {
    throw new Error('Backup JSON is empty.');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    throw new Error('Backup file is not valid JSON.');
  }

  if (!isPlainRecord(parsed)) {
    throw new Error('Invalid backup: root payload must be a JSON object.');
  }

  if (parsed.schemaVersion !== 1) {
    throw new Error(
      `Unsupported backup schemaVersion "${String(parsed.schemaVersion)}". Expected 1.`,
    );
  }

  const exportedAt = assertNonEmptyString(parsed.exportedAt, 'exportedAt');
  const brand =
    parsed.brand === null ? null : validateBrandProfile(parsed.brand);

  if (!Array.isArray(parsed.drafts)) {
    throw new Error('Invalid backup: "drafts" must be an array.');
  }
  const drafts = parsed.drafts.map((item, idx) =>
    validateSavedDraft(item, idx),
  );

  return {
    schemaVersion: 1,
    exportedAt,
    brand,
    drafts,
  };
}

/**
 * Validates raw backup JSON strictly and atomically restores the brand profile and drafts into IndexedDB.
 */
export async function restoreVaultBackup(
  rawJson: string,
): Promise<{ brandRestored: boolean; draftsRestored: number }> {
  const payload = parseAndValidateBackup(rawJson);
  return replaceVaultContents(payload.brand, payload.drafts);
}

export const importVaultBackup = restoreVaultBackup;
