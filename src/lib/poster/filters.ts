import type {
  PhotoFrameStyle,
  PosterBorderFrameId,
  PosterConfig,
  PosterDesignStyleId,
  PosterFilterId,
  PosterVisualEffects,
  TemplateId,
  TimeOfDayBucket,
  TimeOfDayMode,
} from '../../types/poster';

export interface TimeOfDayOption {
  id: TimeOfDayMode;
  nameTe: string;
  nameEn: string;
  rangeEn: string;
}

export const TIME_OF_DAY_OPTIONS: TimeOfDayOption[] = [
  {
    id: 'auto',
    nameTe: 'ఆటో (సమయాన్ని బట్టి)',
    nameEn: 'Auto (Clock)',
    rangeEn: 'Current time',
  },
  {
    id: 'dawn',
    nameTe: 'ఉషోదయం',
    nameEn: 'Dawn',
    rangeEn: '5 AM – 9 AM',
  },
  {
    id: 'daylight',
    nameTe: 'పగలు',
    nameEn: 'Daylight',
    rangeEn: '10 AM – 3 PM',
  },
  {
    id: 'sunset',
    nameTe: 'సంధ్యా సమయం',
    nameEn: 'Golden Sunset',
    rangeEn: '4 PM – 6 PM',
  },
  {
    id: 'night',
    nameTe: 'రాత్రి',
    nameEn: 'Night Vigil',
    rangeEn: '7 PM – 4 AM',
  },
];

export interface PosterDesignStyleSpec {
  id: PosterDesignStyleId;
  nameTe: string;
  nameEn: string;
  descriptionTe: string;
  descriptionEn: string;
}

export const POSTER_DESIGN_STYLES: Record<PosterDesignStyleId, PosterDesignStyleSpec> = {
  'classic-sanctuary': {
    id: 'classic-sanctuary',
    nameTe: 'సంప్రదాయ మందిరం',
    nameEn: 'Classic Sanctuary',
    descriptionTe: 'కేంద్రీకృత భారతీయ సంఘ ఆరాధన పోస్టర్ శైలి',
    descriptionEn: 'Centered symmetrical Indian church poster composition',
  },
  'modern-split-hero': {
    id: 'modern-split-hero',
    nameTe: 'మోడర్న్ స్ప్లిట్ హీరో',
    nameEn: 'Modern Split Hero',
    descriptionTe: 'పైభాగంలో ప్రత్యేక హీరో బ్యాండ్ & క్రింద స్పష్టమైన వివరాలు',
    descriptionEn: 'Bold top hero header band paired with a crisp structured details card',
  },
  'editorial-glass': {
    id: 'editorial-glass',
    nameTe: 'ఎడిటోరియల్ గ్లాస్',
    nameEn: 'Editorial Glass',
    descriptionTe: 'సీనిక్ బ్యాక్‌గ్రౌండ్‌పై ఫ్రాస్టెడ్ గ్లాస్ కంటైనర్ శైలి',
    descriptionEn: 'Luminous frosted glass container floating over full scenic backdrops',
  },
  'minimal-bold-type': {
    id: 'minimal-bold-type',
    nameTe: 'మినిమల్ బోల్డ్ టైప్',
    nameEn: 'Minimal Bold Type',
    descriptionTe: 'పెద్ద అక్షరాల ఆధునిక యువత & కాన్ఫరెన్స్ శైలి',
    descriptionEn: 'Oversized left-aligned editorial headline with vertical accent rule',
  },
  'festive-ribbon': {
    id: 'festive-ribbon',
    nameTe: 'పండుగ రిబ్బన్ శైలి',
    nameEn: 'Festive Celebration Ribbon',
    descriptionTe: 'క్రిస్మస్, ఈస్టర్, నూతన సంవత్సరం & జన్మదిన వేడుకల శైలి',
    descriptionEn: 'Celebratory top crest ribbon and festive sparkle accents',
  },
};

export const POSTER_DESIGN_STYLE_LIST: PosterDesignStyleSpec[] = [
  POSTER_DESIGN_STYLES['classic-sanctuary'],
  POSTER_DESIGN_STYLES['modern-split-hero'],
  POSTER_DESIGN_STYLES['editorial-glass'],
  POSTER_DESIGN_STYLES['minimal-bold-type'],
  POSTER_DESIGN_STYLES['festive-ribbon'],
];

export function getPosterDesignStyle(
  designStyleId?: PosterDesignStyleId,
): PosterDesignStyleSpec {
  return (
    (designStyleId && POSTER_DESIGN_STYLES[designStyleId]) ||
    POSTER_DESIGN_STYLES['classic-sanctuary']
  );
}

export interface PosterFilterSpec {
  id: PosterFilterId;
  nameTe: string;
  nameEn: string;
  descriptionTe: string;
  descriptionEn: string;
  brightness: number;
  contrast: number;
  saturate: number;
  sepia: number;
  grayscale: number;
  /** RGB tuple [r, g, b] + base alpha [0..1] for color-grade overlay */
  tintRgb: [number, number, number];
  tintAlpha: number;
  tintRgba: string;
  vignetteStrength: number;
}

export const POSTER_FILTERS: Record<PosterFilterId, PosterFilterSpec> = {
  'auto-time': {
    id: 'auto-time',
    nameTe: 'ఆటో సమయపు ఫిల్టర్',
    nameEn: 'Auto Time-Aware',
    descriptionTe: 'సమయాన్ని బట్టి ఉదయం, పగలు, సంధ్య, రాత్రి ఫిల్టర్ స్వయంచాలకంగా మారుతుంది',
    descriptionEn: 'Adapts naturally to Dawn, Daylight, Sunset, or Night',
    brightness: 1.0,
    contrast: 1.0,
    saturate: 1.0,
    sepia: 0,
    grayscale: 0,
    tintRgb: [0, 0, 0],
    tintAlpha: 0,
    tintRgba: 'rgba(0, 0, 0, 0)',
    vignetteStrength: 0,
  },
  clean: {
    id: 'clean',
    nameTe: 'సహజమైన (క్లీన్)',
    nameEn: 'Clean Natural',
    descriptionTe: 'ఎటువంటి రంగు మార్పు లేకుండా అసలు ఫోటో స్పష్టత',
    descriptionEn: 'Pure, ungraded natural clarity with zero color shift',
    brightness: 1.0,
    contrast: 1.0,
    saturate: 1.0,
    sepia: 0,
    grayscale: 0,
    tintRgb: [0, 0, 0],
    tintAlpha: 0,
    tintRgba: 'rgba(0, 0, 0, 0)',
    vignetteStrength: 0,
  },
  'golden-hour': {
    id: 'golden-hour',
    nameTe: 'బంగారు సంధ్య',
    nameEn: 'Golden Hour',
    descriptionTe: 'ఆత్మీయమైన వెచ్చని సూర్యాస్తమయ కాంతి & బంగారు ఛాయ',
    descriptionEn: 'Warm amber sunset glow with rich golden contrast',
    brightness: 1.05,
    contrast: 1.08,
    saturate: 1.18,
    sepia: 0.18,
    grayscale: 0,
    tintRgb: [245, 166, 56],
    tintAlpha: 0.18,
    tintRgba: 'rgba(245, 166, 56, 0.18)',
    vignetteStrength: 0.24,
  },
  'cinema-vignette': {
    id: 'cinema-vignette',
    nameTe: 'సినిమా విగ్నెట్',
    nameEn: 'Cinema Vignette',
    descriptionTe: 'లోతైన కాంట్రాస్ట్ & అంచుల చీకటితో ప్రధాన దృష్టి',
    descriptionEn: 'Dramatic theatrical contrast with darkened outer vignette',
    brightness: 0.94,
    contrast: 1.16,
    saturate: 1.06,
    sepia: 0.05,
    grayscale: 0,
    tintRgb: [12, 22, 38],
    tintAlpha: 0.18,
    tintRgba: 'rgba(12, 22, 38, 0.18)',
    vignetteStrength: 0.45,
  },
  'matte-editorial': {
    id: 'matte-editorial',
    nameTe: 'మ్యాట్ ఎడిటోరియల్',
    nameEn: 'Matte Editorial',
    descriptionTe: 'పత్రికల శైలి మృదువైన పగటి కాంతి & ప్రశాంత రంగులు',
    descriptionEn: 'Crisp editorial print tone with gentle daylight softness',
    brightness: 1.02,
    contrast: 1.06,
    saturate: 0.92,
    sepia: 0.06,
    grayscale: 0,
    tintRgb: [255, 245, 228],
    tintAlpha: 0.1,
    tintRgba: 'rgba(255, 245, 228, 0.10)',
    vignetteStrength: 0.14,
  },
  'midnight-indigo': {
    id: 'midnight-indigo',
    nameTe: 'నిశీధి ఇండిగో',
    nameEn: 'Midnight Indigo',
    descriptionTe: 'రాత్రి ప్రార్థనలకు తగిన ప్రశాంత నీలి-రాత్రి ఛాయ',
    descriptionEn: 'Deep indigo evening tone tailored for night prayer vigils',
    brightness: 0.88,
    contrast: 1.14,
    saturate: 1.04,
    sepia: 0,
    grayscale: 0,
    tintRgb: [24, 44, 96],
    tintAlpha: 0.28,
    tintRgba: 'rgba(24, 44, 96, 0.28)',
    vignetteStrength: 0.4,
  },
  'soft-glow': {
    id: 'soft-glow',
    nameTe: 'ఉషోదయ కాంతి',
    nameEn: 'Soft Dawn Glow',
    descriptionTe: 'ప్రభాత కిరణాల వంటి మృదువైన ప్రకాశవంతమైన ఫిల్టర్',
    descriptionEn: 'Airy dawn luminosity with gentle warm highlights',
    brightness: 1.07,
    contrast: 0.98,
    saturate: 1.1,
    sepia: 0.1,
    grayscale: 0,
    tintRgb: [255, 224, 180],
    tintAlpha: 0.16,
    tintRgba: 'rgba(255, 224, 180, 0.16)',
    vignetteStrength: 0.12,
  },
  'monochrome-grace': {
    id: 'monochrome-grace',
    nameTe: 'గౌరవ మోనోక్రోమ్',
    nameEn: 'Monochrome Grace',
    descriptionTe: 'సంతాప & జ్ఞాపకార్థ కార్డులకు తగిన గౌరవప్రద గ్రేస్కేల్',
    descriptionEn: 'Dignified muted slate monochrome for memorials and solemn notices',
    brightness: 0.98,
    contrast: 1.1,
    saturate: 0.12,
    sepia: 0.08,
    grayscale: 0.88,
    tintRgb: [24, 33, 46],
    tintAlpha: 0.2,
    tintRgba: 'rgba(24, 33, 46, 0.20)',
    vignetteStrength: 0.34,
  },
  'festive-sparkle': {
    id: 'festive-sparkle',
    nameTe: 'పండుగ కాంతి స్పార్కిల్',
    nameEn: 'Festive Warm Sparkle',
    descriptionTe: 'క్రిస్మస్, వేడుకలు & పుట్టినరోజులకు ప్రకాశవంతమైన బంగారు వెలుగు',
    descriptionEn: 'Radiant golden warmth with vibrant celebratory highlights',
    brightness: 1.07,
    contrast: 1.08,
    saturate: 1.24,
    sepia: 0.08,
    grayscale: 0,
    tintRgb: [255, 206, 92],
    tintAlpha: 0.16,
    tintRgba: 'rgba(255, 206, 92, 0.16)',
    vignetteStrength: 0.16,
  },
  'royal-velvet': {
    id: 'royal-velvet',
    nameTe: 'రాయల్ వెల్వెట్ డీప్',
    nameEn: 'Royal Velvet Deep',
    descriptionTe: 'ఉజ్జీవ సభలు & ఆరాధనలకు లోతైన రాజసాన్ని ఇచ్చే ఫిల్టర్',
    descriptionEn: 'Rich velvet contrast with regal deep-plum twilight depth',
    brightness: 0.92,
    contrast: 1.18,
    saturate: 1.14,
    sepia: 0.04,
    grayscale: 0,
    tintRgb: [64, 24, 92],
    tintAlpha: 0.22,
    tintRgba: 'rgba(64, 24, 92, 0.22)',
    vignetteStrength: 0.36,
  },
  'crisp-hdr': {
    id: 'crisp-hdr',
    nameTe: 'క్రిస్ప్ డేలైట్ HDR',
    nameEn: 'Crisp Daylight HDR',
    descriptionTe: 'పగటి వేళ స్పష్టమైన వివరాలు & తేజోవంతమైన కాంట్రాస్ట్',
    descriptionEn: 'Punchy daylight clarity and balanced crisp saturation',
    brightness: 1.04,
    contrast: 1.2,
    saturate: 1.22,
    sepia: 0,
    grayscale: 0,
    tintRgb: [224, 242, 254],
    tintAlpha: 0.08,
    tintRgba: 'rgba(224, 242, 254, 0.08)',
    vignetteStrength: 0.12,
  },
  'vintage-sepia': {
    id: 'vintage-sepia',
    nameTe: 'వింటేజ్ ఫిల్మ్ సెపియా',
    nameEn: 'Vintage Film Sepia',
    descriptionTe: 'సంప్రదాయ స్మారక & గృహ వేడుకలకు వెచ్చని ఫిల్మ్ ఛాయ',
    descriptionEn: 'Timeless warm sepia heritage film tone with gentle vignette',
    brightness: 1.01,
    contrast: 1.05,
    saturate: 0.85,
    sepia: 0.42,
    grayscale: 0,
    tintRgb: [180, 125, 62],
    tintAlpha: 0.18,
    tintRgba: 'rgba(180, 125, 62, 0.18)',
    vignetteStrength: 0.3,
  },
};

export const POSTER_FILTER_LIST: PosterFilterSpec[] = [
  POSTER_FILTERS['auto-time'],
  POSTER_FILTERS.clean,
  POSTER_FILTERS['golden-hour'],
  POSTER_FILTERS['festive-sparkle'],
  POSTER_FILTERS['royal-velvet'],
  POSTER_FILTERS['crisp-hdr'],
  POSTER_FILTERS['cinema-vignette'],
  POSTER_FILTERS['matte-editorial'],
  POSTER_FILTERS['midnight-indigo'],
  POSTER_FILTERS['soft-glow'],
  POSTER_FILTERS['vintage-sepia'],
  POSTER_FILTERS['monochrome-grace'],
];

export interface ResolvedPosterFilter {
  requestedFilterId: PosterFilterId;
  resolvedFilterId: Exclude<PosterFilterId, 'auto-time'>;
  timeBucket: TimeOfDayBucket;
  spec: PosterFilterSpec;
  intensity: number;
  cssFilter: string;
  brightness: number;
  contrast: number;
  saturate: number;
  sepia: number;
  grayscale: number;
  tintRgba: string;
  vignetteStrength: number;
}

const TIME_BUCKET_TO_FILTER: Record<TimeOfDayBucket, Exclude<PosterFilterId, 'auto-time'>> = {
  dawn: 'soft-glow',
  daylight: 'matte-editorial',
  sunset: 'golden-hour',
  night: 'midnight-indigo',
};

/**
 * Maps a Date's local hour to one of four secular daylight/evening mood buckets:
 * 5..9 -> 'dawn', 10..15 -> 'daylight', 16..18 -> 'sunset', 19..4 -> 'night'.
 */
export function getTimeOfDayBucket(date: Date = new Date()): TimeOfDayBucket {
  const hour = date.getHours();
  if (hour >= 5 && hour <= 9) return 'dawn';
  if (hour >= 10 && hour <= 15) return 'daylight';
  if (hour >= 16 && hour <= 18) return 'sunset';
  return 'night';
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/**
 * Resolves `auto-time` or explicit filter selections into concrete CSS filter strings
 * and overlay grading attributes scaled cleanly by `filterIntensity` (0..100).
 */
export function resolveActiveFilter(
  effects: PosterVisualEffects,
  now: Date = new Date(),
): ResolvedPosterFilter {
  const timeBucket: TimeOfDayBucket =
    effects.timeOfDayMode === 'auto' ? getTimeOfDayBucket(now) : effects.timeOfDayMode;

  const resolvedFilterId: Exclude<PosterFilterId, 'auto-time'> =
    effects.filterId === 'auto-time'
      ? TIME_BUCKET_TO_FILTER[timeBucket]
      : (effects.filterId as Exclude<PosterFilterId, 'auto-time'>);

  const spec = POSTER_FILTERS[resolvedFilterId] ?? POSTER_FILTERS.clean;
  const intensity = clamp(
    Number.isFinite(effects.filterIntensity) ? effects.filterIntensity : 70,
    0,
    100,
  );
  const t = intensity / 100;

  const brightness = round3(1 + (spec.brightness - 1) * t);
  const contrast = round3(1 + (spec.contrast - 1) * t);
  const saturate = round3(1 + (spec.saturate - 1) * t);
  const sepia = round3(spec.sepia * t);
  const grayscale = round3(spec.grayscale * t);
  const vignetteStrength = round3(spec.vignetteStrength * t);

  const scaledAlpha = round3(spec.tintAlpha * t);
  const [r, g, b] = spec.tintRgb;
  const tintRgba =
    scaledAlpha <= 0 ? 'rgba(0, 0, 0, 0)' : `rgba(${r}, ${g}, ${b}, ${scaledAlpha})`;

  const isNeutral =
    resolvedFilterId === 'clean' ||
    t <= 0 ||
    (brightness === 1 && contrast === 1 && saturate === 1 && sepia === 0 && grayscale === 0);

  const cssFilter = isNeutral
    ? 'none'
    : [
        `brightness(${brightness})`,
        `contrast(${contrast})`,
        `saturate(${saturate})`,
        sepia > 0 ? `sepia(${sepia})` : '',
        grayscale > 0 ? `grayscale(${grayscale})` : '',
      ]
        .filter(Boolean)
        .join(' ');

  return {
    requestedFilterId: effects.filterId,
    resolvedFilterId,
    timeBucket,
    spec,
    intensity,
    cssFilter,
    brightness,
    contrast,
    saturate,
    sepia,
    grayscale,
    tintRgba,
    vignetteStrength,
  };
}

export interface PosterBorderFrameSpec {
  id: PosterBorderFrameId;
  nameTe: string;
  nameEn: string;
  descriptionTe: string;
  descriptionEn: string;
}

export const POSTER_BORDER_FRAMES: Record<PosterBorderFrameId, PosterBorderFrameSpec> = {
  'auto-optimal': {
    id: 'auto-optimal',
    nameTe: 'ఆటో అత్యుత్తమ ఫ్రేమ్',
    nameEn: 'Auto Optimal',
    descriptionTe: 'టెంప్లేట్ స్వభావానికి తగిన ఫ్రేమ్ స్వయంచాలకంగా ఎంచుకోబడుతుంది',
    descriptionEn: 'Automatically chooses the ideal border architecture for the template',
  },
  'double-gold': {
    id: 'double-gold',
    nameTe: 'డబుల్ గోల్డ్ బార్డర్',
    nameEn: 'Double Gold Border',
    descriptionTe: 'సంప్రదాయ జంట అంచు & మూల అలంకరణలతో',
    descriptionEn: 'Classic double ornamental border with corner flourishes',
  },
  'arch-sanctuary': {
    id: 'arch-sanctuary',
    nameTe: 'మందిర ఆర్చ్ ఫ్రేమ్',
    nameEn: 'Sanctuary Arch',
    descriptionTe: 'ఆలయ తోరణం వంటి పవిత్ర ఆర్చ్ ఆకృతి అంచు',
    descriptionEn: 'Architectural cathedral arch framing the top sanctuary focal zone',
  },
  'minimal-modern': {
    id: 'minimal-modern',
    nameTe: 'మినిమల్ మోడర్న్',
    nameEn: 'Minimal Modern',
    descriptionTe: 'సరళమైన రేఖలు & ఆధునిక ఎడిటోరియల్ అంచు',
    descriptionEn: 'Clean hairline perimeter with subtle corner ticks',
  },
  'floating-glass': {
    id: 'floating-glass',
    nameTe: 'ఫ్లోటింగ్ గ్లాస్ కార్డ్',
    nameEn: 'Floating Glass',
    descriptionTe: 'బ్యాక్‌గ్రౌండ్ ఫోటోపై పారదర్శక గ్లాస్ ఫ్రేమ్',
    descriptionEn: 'Frosted translucent glass container elevating text above scenic photos',
  },
  'festive-floral': {
    id: 'festive-floral',
    nameTe: 'పుష్ప & వేడుక అంచు',
    nameEn: 'Festive Floral',
    descriptionTe: 'పండుగ, గృహ ప్రతిష్ట & పుట్టినరోజు వేడుకల పూల అలంకరణ',
    descriptionEn: 'Celebratory corner blossoms and radiant accents for joyful occasions',
  },
  'solemn-ribbon': {
    id: 'solemn-ribbon',
    nameTe: 'శాంతి సిల్వర్ రిబ్బన్',
    nameEn: 'Solemn Ribbon',
    descriptionTe: 'ప్రశాంతమైన వెండి అంచు & గౌరవప్రద మూల గీతలు',
    descriptionEn: 'Quiet matte silver framing designed for memorial & solemn notices',
  },
  'christmas-star-rays': {
    id: 'christmas-star-rays',
    nameTe: 'బెత్లెహేము నక్షత్రం',
    nameEn: 'Bethlehem Star & Rays',
    descriptionTe: 'పైభాగంలో వెలుగుతున్న 8-కోణాల క్రిస్మస్ నక్షత్రం & కిరణాలు',
    descriptionEn: 'Bethlehem 8-point star with radiant golden rays at top center',
  },
  'easter-halo-arch': {
    id: 'easter-halo-arch',
    nameTe: 'పునరుత్థాన కాంతి ఆర్చ్',
    nameEn: 'Resurrection Dawn Halo',
    descriptionTe: 'ఉదయపు పునరుత్థాన కిరణాల వలయాలతో ఆశాజనక అంచు',
    descriptionEn: 'Concentric rising dawn halo arcs celebrating Easter hope',
  },
  'royal-filigree': {
    id: 'royal-filigree',
    nameTe: 'రాజస్వర్ణ ఫిలిగ్రీ',
    nameEn: 'Royal Gold Filigree',
    descriptionTe: 'రాజసమైన జంట అంచు & మెట్ల మూల అలంకరణలు',
    descriptionEn: 'Ornate stepped corner filigree brackets with twin gold borders',
  },
};

export const POSTER_BORDER_FRAME_LIST: PosterBorderFrameSpec[] = [
  POSTER_BORDER_FRAMES['auto-optimal'],
  POSTER_BORDER_FRAMES['double-gold'],
  POSTER_BORDER_FRAMES['arch-sanctuary'],
  POSTER_BORDER_FRAMES['minimal-modern'],
  POSTER_BORDER_FRAMES['floating-glass'],
  POSTER_BORDER_FRAMES['festive-floral'],
  POSTER_BORDER_FRAMES['solemn-ribbon'],
  POSTER_BORDER_FRAMES['christmas-star-rays'],
  POSTER_BORDER_FRAMES['easter-halo-arch'],
  POSTER_BORDER_FRAMES['royal-filigree'],
];

export interface PortraitFrameOption {
  id: PhotoFrameStyle;
  nameTe: string;
  nameEn: string;
  descriptionTe: string;
  descriptionEn: string;
}

export const PORTRAIT_FRAME_LIST: PortraitFrameOption[] = [
  {
    id: 'circle',
    nameTe: 'వృత్తాకారం',
    nameEn: 'Circle',
    descriptionTe: 'సంప్రదాయ గుండ్రని ఫ్రేమ్',
    descriptionEn: 'Classic centered circular ring',
  },
  {
    id: 'arch',
    nameTe: 'మందిర ఆర్చ్',
    nameEn: 'Sanctuary Arch',
    descriptionTe: 'పైభాగం ఆర్చ్ ఆకృతిలో పాస్టర్ ఫోటో',
    descriptionEn: 'Cathedral arch portrait frame',
  },
  {
    id: 'rounded',
    nameTe: 'మృదు చతురస్రం',
    nameEn: 'Rounded',
    descriptionTe: 'వంగిన మూలలతో చతురస్రాకార ఫ్రేమ్',
    descriptionEn: 'Softly rounded square frame',
  },
  {
    id: 'oval',
    nameTe: 'అండాకారం',
    nameEn: 'Oval',
    descriptionTe: 'నిలువు గౌరవప్రద అండాకార ఫ్రేమ్',
    descriptionEn: 'Dignified vertical cameo oval',
  },
  {
    id: 'octagon',
    nameTe: 'అష్టభుజి',
    nameEn: 'Octagon',
    descriptionTe: 'ఆకర్షణీయమైన 8-భుజాల జ్యామితి ఫ్రేమ్',
    descriptionEn: 'Crisp faceted 8-sided geometric frame',
  },
  {
    id: 'polaroid',
    nameTe: 'పోలరాయిడ్',
    nameEn: 'Polaroid',
    descriptionTe: 'తెల్లని బోర్డర్‌తో మెమరీ ఫోటో కార్డు',
    descriptionEn: 'Warm white keepsake instant-print frame',
  },
  {
    id: 'double-ring',
    nameTe: 'జంట బంగారు వలయం',
    nameEn: 'Double Gold Ring',
    descriptionTe: 'జంట వృత్తాకార బంగారు రింగ్ ఫ్రేమ్',
    descriptionEn: 'Concentric dual gold ring portrait frame',
  },
  {
    id: 'starburst-crest',
    nameTe: 'వేడుక నక్షత్ర క్రెస్ట్',
    nameEn: 'Festive Crest Frame',
    descriptionTe: '12-కోణాల వేడుక నక్షత్రం ఆకృతి ఫ్రేమ్',
    descriptionEn: 'Scalloped 12-point celebratory crest frame',
  },
  {
    id: 'none',
    nameTe: 'ఫ్రేమ్ వద్దు',
    nameEn: 'No Photo',
    descriptionTe: 'ఫోటో లేకుండా పేరు మాత్రమే చూపించు',
    descriptionEn: 'Hide portrait frame and show nameplate only',
  },
];

export const DEFAULT_VISUAL_EFFECTS: PosterVisualEffects = {
  filterId: 'auto-time',
  timeOfDayMode: 'auto',
  filterIntensity: 68,
  backdropScrim: 44,
  backdropBlur: 2,
  borderFrameId: 'auto-optimal',
  designStyleId: 'classic-sanctuary',
};

const TEMPLATE_OPTIMAL_BORDER_FRAME: Record<
  TemplateId,
  Exclude<PosterBorderFrameId, 'auto-optimal'>
> = {
  'sunday-worship': 'arch-sanctuary',
  'fasting-prayer': 'double-gold',
  'all-night-prayer': 'arch-sanctuary',
  'house-dedication': 'festive-floral',
  'revival-gospel': 'royal-filigree',
  'vbs-announcement': 'festive-floral',
  'birthday-blessing': 'festive-floral',
  'condolence-memorial': 'solemn-ribbon',
  'sermon-takeaway': 'floating-glass',
};

export function resolveBorderFrame(
  borderFrameId: PosterBorderFrameId,
  templateId: TemplateId,
): Exclude<PosterBorderFrameId, 'auto-optimal'> {
  if (borderFrameId !== 'auto-optimal') {
    return borderFrameId;
  }
  return TEMPLATE_OPTIMAL_BORDER_FRAME[templateId] ?? 'double-gold';
}

export function getOptimalEffectsForTemplate(
  templateId: TemplateId,
  now: Date = new Date(),
): PosterVisualEffects {
  const bucket = getTimeOfDayBucket(now);
  const nightScrimBoost = bucket === 'night' ? 6 : 0;

  switch (templateId) {
    case 'sunday-worship':
      return {
        filterId: 'auto-time',
        timeOfDayMode: 'auto',
        filterIntensity: 68,
        backdropScrim: 42 + nightScrimBoost,
        backdropBlur: 2,
        borderFrameId: 'arch-sanctuary',
        designStyleId: 'classic-sanctuary',
      };
    case 'fasting-prayer':
      return {
        filterId: 'cinema-vignette',
        timeOfDayMode: 'auto',
        filterIntensity: 66,
        backdropScrim: 48,
        backdropBlur: 3,
        borderFrameId: 'double-gold',
        designStyleId: 'classic-sanctuary',
      };
    case 'all-night-prayer':
      return {
        filterId: 'midnight-indigo',
        timeOfDayMode: 'night',
        filterIntensity: 78,
        backdropScrim: 50,
        backdropBlur: 2,
        borderFrameId: 'arch-sanctuary',
        designStyleId: 'classic-sanctuary',
      };
    case 'house-dedication':
      return {
        filterId: 'golden-hour',
        timeOfDayMode: 'sunset',
        filterIntensity: 70,
        backdropScrim: 38,
        backdropBlur: 2,
        borderFrameId: 'festive-floral',
        designStyleId: 'festive-ribbon',
      };
    case 'revival-gospel':
      return {
        filterId: 'royal-velvet',
        timeOfDayMode: 'auto',
        filterIntensity: 74,
        backdropScrim: 48,
        backdropBlur: 2,
        borderFrameId: 'royal-filigree',
        designStyleId: 'modern-split-hero',
      };
    case 'vbs-announcement':
      return {
        filterId: 'crisp-hdr',
        timeOfDayMode: 'daylight',
        filterIntensity: 65,
        backdropScrim: 36,
        backdropBlur: 2,
        borderFrameId: 'festive-floral',
        designStyleId: 'festive-ribbon',
      };
    case 'birthday-blessing':
      return {
        filterId: 'festive-sparkle',
        timeOfDayMode: 'auto',
        filterIntensity: 68,
        backdropScrim: 36,
        backdropBlur: 2,
        borderFrameId: 'festive-floral',
        designStyleId: 'festive-ribbon',
      };
    case 'condolence-memorial':
      return {
        filterId: 'monochrome-grace',
        timeOfDayMode: 'auto',
        filterIntensity: 80,
        backdropScrim: 56,
        backdropBlur: 3,
        borderFrameId: 'solemn-ribbon',
        designStyleId: 'classic-sanctuary',
      };
    case 'sermon-takeaway':
      return {
        filterId: 'matte-editorial',
        timeOfDayMode: 'daylight',
        filterIntensity: 62,
        backdropScrim: 46,
        backdropBlur: 4,
        borderFrameId: 'floating-glass',
        designStyleId: 'editorial-glass',
      };
  }
}

export interface ResolvedPosterVisuals {
  effects: PosterVisualEffects;
  activeFilter: ResolvedPosterFilter;
  borderFrame: Exclude<PosterBorderFrameId, 'auto-optimal'>;
  designStyleId: PosterDesignStyleId;
}

export function resolveVisualEffects(
  config: PosterConfig,
  now: Date = new Date(),
): ResolvedPosterVisuals {
  const baseOptimal = getOptimalEffectsForTemplate(config.templateId, now);
  const effects: PosterVisualEffects = config.visualEffects
    ? {
        ...baseOptimal,
        ...config.visualEffects,
        designStyleId: config.visualEffects.designStyleId ?? 'classic-sanctuary',
      }
    : baseOptimal;
  return {
    effects,
    activeFilter: resolveActiveFilter(effects, now),
    borderFrame: resolveBorderFrame(effects.borderFrameId, config.templateId),
    designStyleId: effects.designStyleId ?? 'classic-sanctuary',
  };
}
