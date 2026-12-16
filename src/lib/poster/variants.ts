import type {
  FontPairId,
  PhotoFrameStyle,
  PosterBorderFrameId,
  PosterConfig,
  PosterDesignStyleId,
  PosterFilterId,
  PosterVisualEffects,
  TemplateId,
  ThemeId,
  TimeOfDayBucket,
} from '../../types/poster';
import {
  getOptimalEffectsForTemplate,
  getTimeOfDayBucket,
  resolveActiveFilter,
  resolveBorderFrame,
} from './filters';

type ConcreteBorderFrameId = Exclude<PosterBorderFrameId, 'auto-optimal'>;
type ConcreteFilterId = Exclude<PosterFilterId, 'auto-time'>;

const TEMPLATE_THEME_CANDIDATES: Record<
  TemplateId,
  Record<TimeOfDayBucket, ThemeId[]>
> = {
  'sunday-worship': {
    dawn: ['warm-sunrise', 'emerald-ivory', 'royal-gold'],
    daylight: ['warm-sunrise', 'royal-gold', 'emerald-ivory'],
    sunset: ['deep-maroon', 'royal-gold', 'warm-sunrise'],
    night: ['royal-gold', 'deep-maroon', 'emerald-ivory'],
  },
  'fasting-prayer': {
    dawn: ['royal-gold', 'deep-maroon', 'emerald-ivory'],
    daylight: ['royal-gold', 'emerald-ivory', 'deep-maroon'],
    sunset: ['deep-maroon', 'royal-gold', 'dignified-slate'],
    night: ['dignified-slate', 'royal-gold', 'deep-maroon'],
  },
  'all-night-prayer': {
    dawn: ['royal-gold', 'dignified-slate', 'deep-maroon'],
    daylight: ['royal-gold', 'deep-maroon', 'dignified-slate'],
    sunset: ['deep-maroon', 'royal-gold', 'dignified-slate'],
    night: ['dignified-slate', 'royal-gold', 'deep-maroon'],
  },
  'house-dedication': {
    dawn: ['emerald-ivory', 'warm-sunrise', 'royal-gold'],
    daylight: ['emerald-ivory', 'warm-sunrise', 'deep-maroon'],
    sunset: ['deep-maroon', 'warm-sunrise', 'emerald-ivory'],
    night: ['royal-gold', 'emerald-ivory', 'warm-sunrise'],
  },
  'revival-gospel': {
    dawn: ['royal-gold', 'deep-maroon', 'warm-sunrise'],
    daylight: ['royal-gold', 'warm-sunrise', 'deep-maroon'],
    sunset: ['royal-gold', 'deep-maroon', 'emerald-ivory'],
    night: ['royal-gold', 'deep-maroon', 'dignified-slate'],
  },
  'vbs-announcement': {
    dawn: ['emerald-ivory', 'warm-sunrise', 'royal-gold'],
    daylight: ['emerald-ivory', 'warm-sunrise', 'royal-gold'],
    sunset: ['royal-gold', 'warm-sunrise', 'emerald-ivory'],
    night: ['royal-gold', 'emerald-ivory', 'warm-sunrise'],
  },
  'birthday-blessing': {
    dawn: ['warm-sunrise', 'emerald-ivory', 'royal-gold'],
    daylight: ['warm-sunrise', 'emerald-ivory', 'deep-maroon'],
    sunset: ['deep-maroon', 'emerald-ivory', 'warm-sunrise'],
    night: ['royal-gold', 'emerald-ivory', 'deep-maroon'],
  },
  'condolence-memorial': {
    dawn: ['dignified-slate'],
    daylight: ['dignified-slate'],
    sunset: ['dignified-slate'],
    night: ['dignified-slate'],
  },
  'sermon-takeaway': {
    dawn: ['warm-sunrise', 'emerald-ivory', 'royal-gold'],
    daylight: ['royal-gold', 'emerald-ivory', 'warm-sunrise'],
    sunset: ['royal-gold', 'deep-maroon', 'emerald-ivory'],
    night: ['royal-gold', 'dignified-slate', 'emerald-ivory'],
  },
};

const BORDER_ALTERNATIVES: Record<TemplateId, ConcreteBorderFrameId[]> = {
  'sunday-worship': ['easter-halo-arch', 'royal-filigree', 'floating-glass', 'double-gold'],
  'fasting-prayer': ['arch-sanctuary', 'minimal-modern', 'double-gold'],
  'all-night-prayer': ['christmas-star-rays', 'floating-glass', 'double-gold'],
  'house-dedication': ['royal-filigree', 'double-gold', 'arch-sanctuary'],
  'revival-gospel': ['christmas-star-rays', 'arch-sanctuary', 'double-gold'],
  'vbs-announcement': ['floating-glass', 'minimal-modern', 'festive-floral'],
  'birthday-blessing': ['royal-filigree', 'double-gold', 'floating-glass'],
  'condolence-memorial': ['minimal-modern', 'solemn-ribbon'],
  'sermon-takeaway': ['minimal-modern', 'double-gold', 'floating-glass'],
};

const DESIGN_STYLE_ALTERNATIVE: Record<PosterDesignStyleId, PosterDesignStyleId> = {
  'classic-sanctuary': 'editorial-glass',
  'editorial-glass': 'classic-sanctuary',
  'modern-split-hero': 'festive-ribbon',
  'festive-ribbon': 'modern-split-hero',
  'minimal-bold-type': 'modern-split-hero',
};

const TEMPLATE_DESIGN_ALTERNATIVE: Partial<Record<TemplateId, PosterDesignStyleId[]>> = {
  'sunday-worship': ['modern-split-hero', 'editorial-glass', 'classic-sanctuary'],
  'fasting-prayer': ['minimal-bold-type', 'editorial-glass', 'classic-sanctuary'],
  'all-night-prayer': ['editorial-glass', 'minimal-bold-type', 'classic-sanctuary'],
  'house-dedication': ['classic-sanctuary', 'editorial-glass', 'festive-ribbon'],
  'revival-gospel': ['minimal-bold-type', 'festive-ribbon', 'classic-sanctuary'],
  'vbs-announcement': ['modern-split-hero', 'minimal-bold-type', 'festive-ribbon'],
  'birthday-blessing': ['editorial-glass', 'modern-split-hero', 'festive-ribbon'],
  'condolence-memorial': ['editorial-glass', 'classic-sanctuary'],
  'sermon-takeaway': ['minimal-bold-type', 'modern-split-hero', 'classic-sanctuary'],
};

const PORTRAIT_ALTERNATIVE: Record<PhotoFrameStyle, PhotoFrameStyle> = {
  circle: 'double-ring',
  'double-ring': 'starburst-crest',
  'starburst-crest': 'circle',
  octagon: 'circle',
  arch: 'oval',
  oval: 'rounded',
  rounded: 'polaroid',
  polaroid: 'starburst-crest',
  none: 'none',
};

const FONT_PAIR_ALTERNATIVE: Record<FontPairId, FontPairId> = {
  'ramabhadra-anek': 'peddana-anek',
  'peddana-anek': 'ramabhadra-anek',
  'anek-noto': 'ramabhadra-mandali',
  'ramabhadra-mandali': 'anek-noto',
};

function pickDistinctTheme(
  templateId: TemplateId,
  currentTheme: ThemeId,
  bucket: TimeOfDayBucket,
): ThemeId {
  if (templateId === 'condolence-memorial') {
    return 'dignified-slate';
  }
  const candidates = TEMPLATE_THEME_CANDIDATES[templateId][bucket];
  return (
    candidates.find((t) => t !== currentTheme) ??
    (currentTheme === 'royal-gold' ? 'deep-maroon' : 'royal-gold')
  );
}

function pickDistinctBorderFrame(
  templateId: TemplateId,
  currentBorder: ConcreteBorderFrameId,
): ConcreteBorderFrameId {
  const candidates = BORDER_ALTERNATIVES[templateId];
  return (
    candidates.find((b) => b !== currentBorder) ??
    (currentBorder === 'double-gold' ? 'minimal-modern' : 'double-gold')
  );
}

function pickDistinctDesignStyle(
  templateId: TemplateId,
  currentDesignStyle: PosterDesignStyleId,
): PosterDesignStyleId {
  const templateCandidates = TEMPLATE_DESIGN_ALTERNATIVE[templateId];
  if (templateCandidates) {
    const match = templateCandidates.find((s) => s !== currentDesignStyle);
    if (match) return match;
  }
  return DESIGN_STYLE_ALTERNATIVE[currentDesignStyle] ?? 'editorial-glass';
}

function pickDistinctFilter(
  templateId: TemplateId,
  currentResolved: ConcreteFilterId,
  bucket: TimeOfDayBucket,
): ConcreteFilterId {
  if (templateId === 'condolence-memorial') {
    return currentResolved === 'monochrome-grace' ? 'vintage-sepia' : 'monochrome-grace';
  }

  const timeCandidates: Record<TimeOfDayBucket, ConcreteFilterId[]> = {
    dawn: ['festive-sparkle', 'golden-hour', 'matte-editorial', 'soft-glow'],
    daylight: ['crisp-hdr', 'golden-hour', 'cinema-vignette', 'matte-editorial'],
    sunset: ['festive-sparkle', 'royal-velvet', 'cinema-vignette', 'golden-hour'],
    night: ['royal-velvet', 'cinema-vignette', 'golden-hour', 'midnight-indigo'],
  };

  const candidates = timeCandidates[bucket];
  return (
    candidates.find((f) => f !== currentResolved) ??
    (currentResolved === 'golden-hour' ? 'cinema-vignette' : 'golden-hour')
  );
}

/**
 * Generates an intelligent, genuinely distinct Option B poster variant for A/B comparison.
 * Alternates theme, poster design style, border frame, portrait frame, and filter mood while
 * preserving all poster copy, Bible verse, logo, portrait image, and custom background,
 * and strictly safeguarding Condolence/Memorial dignity (`dignified-slate`, no footer credit).
 */
export function createOptimalABVariant(
  configA: PosterConfig,
  now: Date = new Date(),
): PosterConfig {
  const bucket = getTimeOfDayBucket(now);
  const effectsA: PosterVisualEffects =
    configA.visualEffects ?? getOptimalEffectsForTemplate(configA.templateId, now);

  const resolvedFilterA = resolveActiveFilter(effectsA, now);
  const resolvedBorderA = resolveBorderFrame(effectsA.borderFrameId, configA.templateId);
  const currentDesignStyle = effectsA.designStyleId ?? 'classic-sanctuary';

  const isCondolence = configA.templateId === 'condolence-memorial';
  const nextThemeId = pickDistinctTheme(configA.templateId, configA.themeId, bucket);
  const nextBorderFrameId = pickDistinctBorderFrame(configA.templateId, resolvedBorderA);
  const nextDesignStyleId = pickDistinctDesignStyle(configA.templateId, currentDesignStyle);
  const nextFilterId = pickDistinctFilter(
    configA.templateId,
    resolvedFilterA.resolvedFilterId,
    bucket,
  );

  const nextPortraitStyle: PhotoFrameStyle =
    configA.fields.portraitFrameStyle === 'none'
      ? 'none'
      : isCondolence
        ? configA.fields.portraitFrameStyle === 'oval'
          ? 'rounded'
          : 'oval'
        : PORTRAIT_ALTERNATIVE[configA.fields.portraitFrameStyle];

  const nextFontPairId: FontPairId = isCondolence
    ? configA.fontPairId === 'ramabhadra-mandali'
      ? 'peddana-anek'
      : 'ramabhadra-mandali'
    : FONT_PAIR_ALTERNATIVE[configA.fontPairId];

  const nextBackdropScrim = isCondolence
    ? effectsA.backdropScrim >= 54
      ? 48
      : 58
    : effectsA.backdropScrim >= 46
      ? Math.max(32, effectsA.backdropScrim - 8)
      : Math.min(62, effectsA.backdropScrim + 8);

  const nextFilterIntensity =
    effectsA.filterIntensity >= 70 ? Math.max(55, effectsA.filterIntensity - 12) : 76;

  return {
    ...configA,
    id: `${configA.id}-variant-b`,
    themeId: nextThemeId,
    fontPairId: nextFontPairId,
    showFooterCredit: isCondolence ? false : configA.showFooterCredit,
    footerCreditText: isCondolence ? '' : configA.footerCreditText,
    visualEffects: {
      filterId: nextFilterId,
      timeOfDayMode: effectsA.timeOfDayMode === 'auto' ? bucket : effectsA.timeOfDayMode,
      filterIntensity: nextFilterIntensity,
      backdropScrim: nextBackdropScrim,
      backdropBlur: effectsA.backdropBlur,
      borderFrameId: nextBorderFrameId,
      designStyleId: nextDesignStyleId,
    },
    fields: {
      ...configA.fields,
      portraitFrameStyle: nextPortraitStyle,
      verse: { ...configA.fields.verse },
      sermonPoints: [...configA.fields.sermonPoints] as [string, string, string],
    },
    updatedAt: Date.now(),
  };
}
