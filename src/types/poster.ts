export type TemplateId =
  | 'sunday-worship'
  | 'fasting-prayer'
  | 'all-night-prayer'
  | 'house-dedication'
  | 'revival-gospel'
  | 'vbs-announcement'
  | 'birthday-blessing'
  | 'condolence-memorial'
  | 'sermon-takeaway';

export type ExportFormatId = 'whatsapp-status' | 'whatsapp-group' | 'square';

export type ExportImageType = 'png' | 'jpeg';

export type ThemeId =
  | 'royal-gold'
  | 'warm-sunrise'
  | 'deep-maroon'
  | 'emerald-ivory'
  | 'dignified-slate';

export type FontPairId =
  | 'ramabhadra-anek'
  | 'anek-noto'
  | 'ramabhadra-mandali'
  | 'peddana-anek';

export type PhotoFrameStyle =
  | 'circle'
  | 'arch'
  | 'rounded'
  | 'oval'
  | 'octagon'
  | 'polaroid'
  | 'double-ring'
  | 'starburst-crest'
  | 'none';

export type TimeOfDayMode = 'auto' | 'dawn' | 'daylight' | 'sunset' | 'night';

export type TimeOfDayBucket = 'dawn' | 'daylight' | 'sunset' | 'night';

export type PosterFilterId =
  | 'auto-time'
  | 'clean'
  | 'golden-hour'
  | 'cinema-vignette'
  | 'matte-editorial'
  | 'midnight-indigo'
  | 'soft-glow'
  | 'monochrome-grace'
  | 'festive-sparkle'
  | 'royal-velvet'
  | 'crisp-hdr'
  | 'vintage-sepia';

export type PosterBorderFrameId =
  | 'auto-optimal'
  | 'double-gold'
  | 'arch-sanctuary'
  | 'minimal-modern'
  | 'floating-glass'
  | 'festive-floral'
  | 'solemn-ribbon'
  | 'christmas-star-rays'
  | 'easter-halo-arch'
  | 'royal-filigree';

export type PosterDesignStyleId =
  | 'classic-sanctuary'
  | 'modern-split-hero'
  | 'editorial-glass'
  | 'minimal-bold-type'
  | 'festive-ribbon';

export interface PosterVisualEffects {
  filterId: PosterFilterId;
  timeOfDayMode: TimeOfDayMode;
  filterIntensity: number; // 0 to 100
  backdropScrim: number; // 0 to 85 (dark overlay % for Telugu text contrast)
  backdropBlur: number; // 0 to 16 px
  borderFrameId: PosterBorderFrameId;
  designStyleId?: PosterDesignStyleId;
}

export type ABVariantId = 'A' | 'B';

export type ABCompareViewMode = 'edit' | 'split' | 'side-by-side';

export interface FreeBackgroundItem {
  id: string;
  provider: 'offline-scenic' | 'wikimedia' | 'picsum';
  titleTe: string;
  titleEn: string;
  category:
    | 'sunrise'
    | 'night'
    | 'sanctuary'
    | 'nature'
    | 'celebration'
    | 'memorial';
  previewUrl: string;
  fullUrl: string;
  attribution?: string;
  license?: string;
}

export type SeasonalEventId =
  | 'advent-carols'
  | 'christmas-celebration'
  | 'watchnight-newyear'
  | 'republic-day-prayer'
  | 'lent-fasting'
  | 'palm-good-friday'
  | 'easter-resurrection'
  | 'pentecost-spirit'
  | 'vbs-summer'
  | 'independence-prayer'
  | 'harvest-thanksgiving'
  | 'sunday-weekly';

export type GenAiProviderId =
  | 'gemini-free'
  | 'cloudflare-workers-ai'
  | 'groq-free'
  | 'openrouter-free'
  | 'deterministic-calendar';

export interface DailyShowcaseCard {
  id: string;
  seasonId: SeasonalEventId;
  badgeTe: string;
  badgeEn: string;
  titleTe: string;
  titleEn: string;
  designStyleLabelTe: string;
  designStyleLabelEn: string;
  category: 'seasonal' | 'worship' | 'editorial' | 'youth' | 'memorial';
  backdropId?: string;
  sampleAttribution?: string;
  config: PosterConfig;
}

export interface DailyShowcasePack {
  dateIso: string; // YYYY-MM-DD
  activeSeasonId: SeasonalEventId;
  seasonNameTe: string;
  seasonNameEn: string;
  seasonBannerTe: string;
  seasonBannerEn: string;
  generatedBy: GenAiProviderId;
  updatedAtIso: string;
  cards: DailyShowcaseCard[];
}

export type UiLanguage = 'bilingual' | 'te' | 'en';

export interface ChurchBrandProfile {
  id: string;
  churchNameTe: string;
  churchNameEn: string;
  taglineTe: string;
  taglineEn: string;
  logoDataUrl?: string;
  pastorNameTe: string;
  pastorNameEn: string;
  useDaivajanuluHonorific: boolean;
  pastorPhotoDataUrl?: string;
  pastorFrameStyle: PhotoFrameStyle;
  defaultTimings: string;
  defaultAddress: string;
  defaultPhone: string;
  preferredTheme: ThemeId;
  preferredFontPair: FontPairId;
  updatedAt: number;
}

export interface BibleVerseSelection {
  referenceTe: string;
  referenceEn: string;
  textTe: string;
  textEn: string;
  source: 'irv-te' | 'custom';
  bookCode?: string;
  chapter?: number;
  verseRange?: string;
}

export interface PosterFields {
  eventTitleTe: string;
  eventTitleEn: string;
  subtitleTe: string;
  dateTimeLabel: string;
  secondaryTimingLabel: string;
  venueOrAddress: string;
  speakerOrHonoreeName: string;
  speakerHonorific: string;
  portraitDataUrl?: string;
  portraitFrameStyle: PhotoFrameStyle;
  showPortrait: boolean;
  verse: BibleVerseSelection;
  showEnglishVerse: boolean;
  customNote: string;
  sermonPoints: [string, string, string];
  sermonApplication: string;
  churchNameTe: string;
  churchNameEn: string;
  churchLogoDataUrl?: string;
  contactPhone: string;
}

export interface PosterConfig {
  id: string;
  templateId: TemplateId;
  formatId: ExportFormatId;
  themeId: ThemeId;
  fontPairId: FontPairId;
  imageType: ExportImageType;
  showSafeZones: boolean;
  showFooterCredit: boolean;
  footerCreditText: string;
  customBackgroundDataUrl?: string;
  customBackgroundAttribution?: string;
  visualEffects?: PosterVisualEffects;
  fields: PosterFields;
  updatedAt: number;
}

export interface SavedFlyerDraft {
  id: string;
  label: string;
  config: PosterConfig;
  createdAt: number;
  updatedAt: number;
}

export interface VaultBackupPayload {
  schemaVersion: 1;
  exportedAt: string;
  brand: ChurchBrandProfile | null;
  drafts: SavedFlyerDraft[];
}

export interface ExportArtifact {
  blob: Blob;
  file: File;
  objectUrl: string;
  width: number;
  height: number;
  mimeType: 'image/png' | 'image/jpeg';
  byteSize: number;
  qualityUsed?: number;
  renderedAt: number;
  signature: string;
}

export interface BibleBookMeta {
  code: string;
  order: number;
  testament: 'OT' | 'NT';
  nameEn: string;
  nameTe: string;
  phoneticAliases: string[];
  chapters: number;
}

export interface BibleBookData {
  code: string;
  translation: string;
  license: string;
  attribution: string;
  chapters: Record<string, Record<string, string>>;
}
