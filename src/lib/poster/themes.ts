import type { FontPairId, ThemeId } from '../../types/poster';

export interface PosterThemeSpec {
  id: ThemeId;
  nameTe: string;
  nameEn: string;
  isLight: boolean;
  /** Multi-stop vertical gradient [top, middle, bottom] */
  bgGradient: [string, string, string];
  /** Soft radial halo tint behind the top cultural emblem */
  haloColor: string;
  /** Translucent scrim applied over optional custom background photos */
  scrimColor: string;
  /** Elevated details card panel surface */
  cardSurface: string;
  /** Card hairline border color */
  cardBorder: string;
  /** Outer & double inner decorative border accent */
  borderAccent: string;
  /** Sacred motif, divider, and corner ornament stroke/fill */
  ornamentColor: string;
  /** Main Telugu headline color (high contrast >= 7:1) */
  headlineText: string;
  /** Primary body text color */
  primaryText: string;
  /** Secondary body text (subtitle, English labels, venue) */
  secondaryText: string;
  /** Subtle metadata & removable footer credit color */
  mutedText: string;
  /** Accent highlight (honorifics, section headings, icons) */
  accentText: string;
  /** Bible verse box fill */
  verseSurface: string;
  /** Bible verse box border */
  verseBorder: string;
  /** Bible verse Telugu text color (contrast-checked against verseSurface) */
  verseText: string;
  /** Bible verse reference color (contrast-checked against verseSurface) */
  verseReferenceText: string;
  /** Optional English verse text color (contrast-checked against verseSurface) */
  verseSecondaryText: string;
  /** Event category badge fill */
  badgeBg: string;
  /** Event category badge text */
  badgeText: string;
  /** Portrait ring stroke */
  portraitRing: string;
  /** Preview swatch hex pair for UI theme chips */
  previewSwatches: [string, string];
}

export const POSTER_THEMES: Record<ThemeId, PosterThemeSpec> = {
  'royal-gold': {
    id: 'royal-gold',
    nameTe: 'రాయల్ నేవీ & గోల్డ్',
    nameEn: 'Royal Navy & Gold',
    isLight: false,
    bgGradient: ['#0B1830', '#132A54', '#081326'],
    haloColor: 'rgba(244, 201, 93, 0.16)',
    scrimColor: 'rgba(8, 17, 36, 0.80)',
    cardSurface: 'rgba(13, 30, 61, 0.88)',
    cardBorder: 'rgba(244, 201, 93, 0.45)',
    borderAccent: '#DFB64E',
    ornamentColor: '#F4C95D',
    headlineText: '#FFF8E3',
    primaryText: '#FFFFFF',
    secondaryText: '#E2E8F0',
    mutedText: '#CBD5E1',
    accentText: '#FCD34D',
    verseSurface: 'rgba(9, 20, 42, 0.92)',
    verseBorder: 'rgba(244, 201, 93, 0.58)',
    verseText: '#FFFDF5',
    verseReferenceText: '#FCD34D',
    verseSecondaryText: '#E2E8F0',
    badgeBg: '#F4C95D',
    badgeText: '#0C1A35',
    portraitRing: '#F4C95D',
    previewSwatches: ['#132A54', '#F4C95D'],
  },
  'warm-sunrise': {
    id: 'warm-sunrise',
    nameTe: 'సూర్యోదయ కాషాయ & క్రీమ్',
    nameEn: 'Warm Sunrise Cream',
    isLight: true,
    bgGradient: ['#FFFDF7', '#FFF3DB', '#FBE4BC'],
    haloColor: 'rgba(217, 119, 6, 0.13)',
    scrimColor: 'rgba(255, 249, 237, 0.88)',
    cardSurface: 'rgba(255, 253, 248, 0.94)',
    cardBorder: 'rgba(180, 83, 9, 0.28)',
    borderAccent: '#B45309',
    ornamentColor: '#C26D15',
    headlineText: '#7C2D12',
    primaryText: '#2A1405',
    secondaryText: '#432818',
    mutedText: '#6B4423',
    accentText: '#9A3412',
    verseSurface: 'rgba(255, 248, 230, 0.96)',
    verseBorder: 'rgba(180, 83, 9, 0.44)',
    verseText: '#2A1405',
    verseReferenceText: '#9A3412',
    verseSecondaryText: '#57361E',
    badgeBg: '#9A3412',
    badgeText: '#FFFBEB',
    portraitRing: '#B45309',
    previewSwatches: ['#FFF3DB', '#9A3412'],
  },
  'deep-maroon': {
    id: 'deep-maroon',
    nameTe: 'దీప్ మెరూన్ & స్వర్ణ',
    nameEn: 'Deep Maroon & Gold',
    isLight: false,
    bgGradient: ['#380613', '#5A0E22', '#28030C'],
    haloColor: 'rgba(245, 203, 100, 0.15)',
    scrimColor: 'rgba(40, 3, 12, 0.82)',
    cardSurface: 'rgba(54, 7, 19, 0.88)',
    cardBorder: 'rgba(245, 203, 100, 0.45)',
    borderAccent: '#E2B44B',
    ornamentColor: '#F5CB64',
    headlineText: '#FFF8E7',
    primaryText: '#FFFFFF',
    secondaryText: '#FDE8E8',
    mutedText: '#F5C7CC',
    accentText: '#FCD34D',
    verseSurface: 'rgba(39, 4, 13, 0.92)',
    verseBorder: 'rgba(245, 203, 100, 0.56)',
    verseText: '#FFFBF0',
    verseReferenceText: '#FCD34D',
    verseSecondaryText: '#FDE8E8',
    badgeBg: '#F5CB64',
    badgeText: '#380613',
    portraitRing: '#F5CB64',
    previewSwatches: ['#5A0E22', '#F5CB64'],
  },
  'emerald-ivory': {
    id: 'emerald-ivory',
    nameTe: 'పచ్చదనం & దంతపు వర్ణం',
    nameEn: 'Emerald & Ivory',
    isLight: false,
    bgGradient: ['#063327', '#0B4A3A', '#04261D'],
    haloColor: 'rgba(234, 209, 138, 0.14)',
    scrimColor: 'rgba(4, 38, 29, 0.82)',
    cardSurface: 'rgba(7, 51, 39, 0.88)',
    cardBorder: 'rgba(234, 209, 138, 0.42)',
    borderAccent: '#DFB968',
    ornamentColor: '#EAD18A',
    headlineText: '#FFF9E8',
    primaryText: '#FFFFFF',
    secondaryText: '#E6F4EE',
    mutedText: '#C2DFD3',
    accentText: '#F3D584',
    verseSurface: 'rgba(255, 251, 240, 0.96)',
    verseBorder: '#D4AF37',
    verseText: '#063327',
    verseReferenceText: '#0A4B3A',
    verseSecondaryText: '#1F5143',
    badgeBg: '#FFF7E0',
    badgeText: '#063327',
    portraitRing: '#EAD18A',
    previewSwatches: ['#0B4A3A', '#FFF7E0'],
  },
  'dignified-slate': {
    id: 'dignified-slate',
    nameTe: 'గౌరవనీయ స్లేట్ & వెండి',
    nameEn: 'Dignified Slate & Silver',
    isLight: false,
    bgGradient: ['#18212E', '#243040', '#121822'],
    haloColor: 'rgba(226, 232, 240, 0.11)',
    scrimColor: 'rgba(18, 24, 34, 0.84)',
    cardSurface: 'rgba(25, 34, 48, 0.90)',
    cardBorder: 'rgba(203, 213, 225, 0.36)',
    borderAccent: '#CBD5E1',
    ornamentColor: '#E2E8F0',
    headlineText: '#FFFFFF',
    primaryText: '#F8FAFC',
    secondaryText: '#E2E8F0',
    mutedText: '#CBD5E1',
    accentText: '#E2E8F0',
    verseSurface: 'rgba(18, 24, 34, 0.94)',
    verseBorder: 'rgba(203, 213, 225, 0.45)',
    verseText: '#F8FAFC',
    verseReferenceText: '#E2E8F0',
    verseSecondaryText: '#CBD5E1',
    badgeBg: '#E2E8F0',
    badgeText: '#18212E',
    portraitRing: '#CBD5E1',
    previewSwatches: ['#243040', '#E2E8F0'],
  },
};

export const POSTER_THEME_LIST: PosterThemeSpec[] = [
  POSTER_THEMES['royal-gold'],
  POSTER_THEMES['warm-sunrise'],
  POSTER_THEMES['deep-maroon'],
  POSTER_THEMES['emerald-ivory'],
  POSTER_THEMES['dignified-slate'],
];

export function getPosterTheme(themeId: ThemeId): PosterThemeSpec {
  return POSTER_THEMES[themeId] ?? POSTER_THEMES['royal-gold'];
}

export interface FontPairSpec {
  id: FontPairId;
  nameTe: string;
  nameEn: string;
  displayFont: string;
  bodyFont: string;
  verseFont: string;
  primaryFaces: string[];
}

export const FONT_PAIRS: Record<FontPairId, FontPairSpec> = {
  'ramabhadra-anek': {
    id: 'ramabhadra-anek',
    nameTe: 'రామభద్ర + అనేక తెలుగు',
    nameEn: 'Ramabhadra + Anek Telugu',
    displayFont: '"Ramabhadra", "Anek Telugu", "Noto Sans Telugu", sans-serif',
    bodyFont: '"Anek Telugu", "Noto Sans Telugu", sans-serif',
    verseFont: '"Mandali", "Anek Telugu", "Noto Sans Telugu", sans-serif',
    primaryFaces: ['Ramabhadra', 'Anek Telugu', 'Mandali', 'Noto Sans Telugu'],
  },
  'anek-noto': {
    id: 'anek-noto',
    nameTe: 'అనేక తెలుగు + నోటో శాన్స్',
    nameEn: 'Anek Telugu + Noto Sans',
    displayFont: '"Anek Telugu", "Noto Sans Telugu", sans-serif',
    bodyFont: '"Noto Sans Telugu", "Anek Telugu", sans-serif',
    verseFont: '"Noto Sans Telugu", "Anek Telugu", sans-serif',
    primaryFaces: ['Anek Telugu', 'Noto Sans Telugu'],
  },
  'ramabhadra-mandali': {
    id: 'ramabhadra-mandali',
    nameTe: 'రామభద్ర + మండలి',
    nameEn: 'Ramabhadra + Mandali',
    displayFont: '"Ramabhadra", "Noto Sans Telugu", sans-serif',
    bodyFont: '"Mandali", "Anek Telugu", "Noto Sans Telugu", sans-serif',
    verseFont: '"Mandali", "Noto Sans Telugu", sans-serif',
    primaryFaces: ['Ramabhadra', 'Mandali', 'Anek Telugu', 'Noto Sans Telugu'],
  },
  'peddana-anek': {
    id: 'peddana-anek',
    nameTe: 'పెద్దన + అనేక తెలుగు',
    nameEn: 'Peddana + Anek Telugu',
    displayFont: '"Peddana", "Ramabhadra", "Noto Sans Telugu", sans-serif',
    bodyFont: '"Anek Telugu", "Noto Sans Telugu", sans-serif',
    verseFont: '"Peddana", "Mandali", "Noto Sans Telugu", sans-serif',
    primaryFaces: ['Peddana', 'Ramabhadra', 'Anek Telugu', 'Mandali', 'Noto Sans Telugu'],
  },
};

export const FONT_PAIR_LIST: FontPairSpec[] = [
  FONT_PAIRS['ramabhadra-anek'],
  FONT_PAIRS['anek-noto'],
  FONT_PAIRS['ramabhadra-mandali'],
  FONT_PAIRS['peddana-anek'],
];

export function getFontPair(fontPairId: FontPairId): FontPairSpec {
  return FONT_PAIRS[fontPairId] ?? FONT_PAIRS['ramabhadra-anek'];
}
