import { useMemo, useState, type ChangeEvent } from 'react';
import {
  Check,
  Clock,
  Eye,
  Frame,
  Globe,
  ImagePlus,
  LayoutTemplate,
  Palette,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Type,
  Wand2,
} from 'lucide-react';
import { getRecommendedBackdropsForTemplate } from '../lib/backgrounds';
import {
  DEFAULT_FOOTER_CREDIT_TEXT,
  EXPORT_FORMAT_LIST,
  FONT_PAIR_LIST,
  POSTER_BORDER_FRAMES,
  POSTER_BORDER_FRAME_LIST,
  POSTER_DESIGN_STYLE_LIST,
  POSTER_FILTER_LIST,
  POSTER_THEME_LIST,
  TIME_OF_DAY_OPTIONS,
  getOptimalEffectsForTemplate,
  getPosterTemplate,
  resolveActiveFilter,
  resolveBorderFrame,
} from '../lib/poster';
import { BACKGROUND_COMPRESSION_OPTIONS, compressImageFile } from '../lib/storage';
import type {
  ExportFormatId,
  ExportImageType,
  FontPairId,
  PosterBorderFrameId,
  PosterConfig,
  PosterDesignStyleId,
  PosterFilterId,
  PosterVisualEffects,
  ThemeId,
  TimeOfDayMode,
  UiLanguage,
} from '../types/poster';

export type FormatStyleSectionFilter = 'all' | 'style' | 'bg' | 'export';

interface FormatStyleOptionsProps {
  config: PosterConfig;
  onUpdateConfig: (updater: (prev: PosterConfig) => PosterConfig) => void;
  onOpenBackgroundModal: () => void;
  uiLang: UiLanguage;
  t: (te: string, en: string) => string;
  sectionFilter?: FormatStyleSectionFilter;
  compactDrawer?: boolean;
}

export function FormatStyleOptions({
  config,
  onUpdateConfig,
  onOpenBackgroundModal,
  uiLang,
  t,
  sectionFilter = 'all',
  compactDrawer = false,
}: FormatStyleOptionsProps) {
  const [bgError, setBgError] = useState<string | null>(null);
  const [isCompressingBg, setIsCompressingBg] = useState(false);

  const recommendedScenic = useMemo(
    () => getRecommendedBackdropsForTemplate(config.templateId).slice(0, 4),
    [config.templateId],
  );

  const activeEffects: PosterVisualEffects = useMemo(
    () => config.visualEffects ?? getOptimalEffectsForTemplate(config.templateId),
    [config.visualEffects, config.templateId],
  );

  const resolvedFilter = useMemo(
    () => resolveActiveFilter(activeEffects),
    [activeEffects],
  );

  const resolvedAutoTimePreview = useMemo(
    () =>
      resolveActiveFilter({
        ...activeEffects,
        filterId: 'auto-time',
      }),
    [activeEffects],
  );

  const resolvedOptimalBorder = useMemo(
    () =>
      POSTER_BORDER_FRAMES[
        resolveBorderFrame('auto-optimal', config.templateId)
      ],
    [config.templateId],
  );

  const updateEffects = (patch: Partial<PosterVisualEffects>) => {
    onUpdateConfig((prev) => {
      const base =
        prev.visualEffects ?? getOptimalEffectsForTemplate(prev.templateId);
      return {
        ...prev,
        visualEffects: {
          ...base,
          ...patch,
        },
        updatedAt: Date.now(),
      };
    });
  };

  const handleAutoOptimizeLook = () => {
    onUpdateConfig((prev) => {
      const optimalEffects = getOptimalEffectsForTemplate(prev.templateId);
      const optimalPortraitFrame = getPosterTemplate(
        prev.templateId,
      ).defaultPortraitFrame;
      return {
        ...prev,
        visualEffects: optimalEffects,
        fields: {
          ...prev.fields,
          portraitFrameStyle: optimalPortraitFrame,
        },
        updatedAt: Date.now(),
      };
    });
  };

  const handleFormatChange = (formatId: ExportFormatId) => {
    onUpdateConfig((prev) => ({
      ...prev,
      formatId,
      showSafeZones: formatId === 'whatsapp-status',
      updatedAt: Date.now(),
    }));
  };

  const handleThemeChange = (themeId: ThemeId) => {
    onUpdateConfig((prev) => ({
      ...prev,
      themeId,
      updatedAt: Date.now(),
    }));
  };

  const handleFontPairChange = (fontPairId: FontPairId) => {
    onUpdateConfig((prev) => ({
      ...prev,
      fontPairId,
      updatedAt: Date.now(),
    }));
  };

  const handleImageTypeChange = (imageType: ExportImageType) => {
    onUpdateConfig((prev) => ({
      ...prev,
      imageType,
      updatedAt: Date.now(),
    }));
  };

  const handleFilterSelect = (filterId: PosterFilterId) => {
    updateEffects({ filterId });
  };

  const handleTimeOfDaySelect = (timeOfDayMode: TimeOfDayMode) => {
    updateEffects({
      timeOfDayMode,
      filterId: 'auto-time',
    });
  };

  const handleBorderFrameSelect = (borderFrameId: PosterBorderFrameId) => {
    updateEffects({ borderFrameId });
  };

  const handleDesignStyleSelect = (designStyleId: PosterDesignStyleId) => {
    updateEffects({ designStyleId });
  };

  const activeDesignStyleId: PosterDesignStyleId =
    activeEffects.designStyleId ?? 'classic-sanctuary';

  const handleBackgroundUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setBgError(null);
    setIsCompressingBg(true);
    try {
      const dataUrl = await compressImageFile(file, BACKGROUND_COMPRESSION_OPTIONS);
      onUpdateConfig((prev) => ({
        ...prev,
        customBackgroundDataUrl: dataUrl,
        customBackgroundAttribution: undefined,
        updatedAt: Date.now(),
      }));
    } catch (error) {
      setBgError(
        error instanceof Error ? error.message : 'Unable to process background photo.',
      );
    } finally {
      setIsCompressingBg(false);
    }
  };

  const showBg = sectionFilter === 'all' || sectionFilter === 'bg';
  const showStyle = sectionFilter === 'all' || sectionFilter === 'style';
  const showExport = sectionFilter === 'all' || sectionFilter === 'export';

  const formatSectionBlock = (
    <div>
      <p className="font-telugu-ui mb-2 text-sm font-semibold text-stone-800 dark:text-slate-200">
        {t('వాట్సాప్ పరిమాణం', 'Poster Size / Format')}
      </p>
      <div
        className={
          compactDrawer
            ? 'grid grid-cols-1 gap-2'
            : 'grid grid-cols-1 gap-2 sm:grid-cols-3'
        }
      >
        {EXPORT_FORMAT_LIST.map((fmt) => {
          const active = config.formatId === fmt.id;
          return (
            <button
              key={fmt.id}
              type="button"
              aria-pressed={active}
              onClick={() => handleFormatChange(fmt.id)}
              className={`font-telugu-ui flex min-h-[52px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition ${
                active
                  ? 'border-[#102447] bg-[#102447] text-white shadow-xs dark:border-amber-400 dark:bg-[#1e3a6e] dark:text-white'
                  : 'border-stone-200 bg-stone-50 text-stone-800 hover:bg-white dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              <span className="text-xs font-bold sm:text-sm">
                {uiLang === 'en' ? fmt.labelEn : fmt.labelTe}
              </span>
              <span
                className={`text-[11px] ${
                  active
                    ? 'text-amber-200'
                    : 'text-stone-500 dark:text-slate-400'
                }`}
              >
                {fmt.aspectRatio} • {fmt.width}×{fmt.height}
              </span>
            </button>
          );
        })}
      </div>

      {/* Safe-Zone Guide Toggle */}
      <label className="mt-2.5 flex min-h-[44px] cursor-pointer items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2 dark:border-amber-500/40 dark:bg-amber-950/35">
        <span className="flex items-center gap-2">
          <Eye
            className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300"
            aria-hidden="true"
          />
          <span className="font-telugu-ui text-xs font-medium text-amber-950 sm:text-sm dark:text-amber-100">
            {t(
              'వాట్సాప్ సేఫ్ జోన్ గైడ్ చూపు (ప్రివ్యూలో మాత్రమే)',
              'Show WhatsApp Safe-Zone Guide (Preview Only)',
            )}
          </span>
        </span>
        <input
          type="checkbox"
          checked={config.showSafeZones}
          onChange={(e) =>
            onUpdateConfig((prev) => ({
              ...prev,
              showSafeZones: e.target.checked,
            }))
          }
          className="h-5 w-5 shrink-0 rounded border-amber-400 accent-[#102447] dark:accent-amber-400"
        />
      </label>
    </div>
  );

  const backgroundsBlock = (
    <div
      className={`space-y-3 rounded-2xl border border-stone-200 bg-stone-50/60 dark:border-slate-700 dark:bg-slate-800/50 ${
        compactDrawer ? 'p-3' : 'p-3.5'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-telugu-ui flex items-center gap-1.5 text-sm font-semibold text-stone-800 dark:text-slate-100">
          <Sparkles
            className="h-4 w-4 text-amber-600 dark:text-amber-300"
            aria-hidden="true"
          />
          <span>{t('బ్యాక్‌గ్రౌండ్ ఫోటోలు', 'Backgrounds')}</span>
        </p>
        <button
          type="button"
          onClick={onOpenBackgroundModal}
          className="font-telugu-ui inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#102447] px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#19376d] dark:bg-amber-400 dark:text-[#102447] dark:hover:bg-amber-300"
        >
          <Globe
            className="h-4 w-4 text-amber-300 dark:text-[#102447]"
            aria-hidden="true"
          />
          <span>{t('ఫోటోలు చూడండి', 'Browse Photos')}</span>
        </button>
      </div>

      {/* Quick Top-4 Recommended Scenic Thumbnails */}
      <div
        role="group"
        aria-label={t('సిఫార్సు చేసిన బ్యాక్‌గ్రౌండ్‌లు', 'Recommended Backdrops')}
        className={
          compactDrawer
            ? 'grid grid-cols-2 gap-2'
            : 'grid grid-cols-2 gap-2 sm:grid-cols-4'
        }
      >
        {recommendedScenic.map((item) => {
          const active = config.customBackgroundDataUrl === item.fullUrl;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={active}
              onClick={() =>
                onUpdateConfig((prev) => ({
                  ...prev,
                  customBackgroundDataUrl: item.fullUrl,
                  customBackgroundAttribution: undefined,
                  updatedAt: Date.now(),
                }))
              }
              className={`group overflow-hidden rounded-xl border text-left transition ${
                active
                  ? 'border-[#102447] bg-white ring-2 ring-[#102447] dark:border-amber-400 dark:bg-slate-800 dark:ring-amber-400'
                  : 'border-stone-200 bg-white hover:border-amber-400 dark:border-slate-700 dark:bg-slate-900 dark:hover:border-amber-400'
              }`}
            >
              <div className="relative h-16 w-full overflow-hidden bg-stone-200 dark:bg-slate-700">
                <img
                  src={item.previewUrl}
                  alt={item.titleEn}
                  className="h-full w-full object-cover transition group-hover:scale-105"
                />
                {active && (
                  <span className="absolute right-1 top-1 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#102447] text-white dark:bg-amber-400 dark:text-[#102447]">
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </span>
                )}
              </div>
              <span className="font-telugu-ui block truncate px-2 py-1.5 text-[11px] font-semibold text-stone-800 dark:text-slate-100">
                {uiLang === 'en' ? item.titleEn : item.titleTe}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {config.customBackgroundDataUrl && (
          <img
            src={config.customBackgroundDataUrl}
            alt={t('ప్రస్తుత బ్యాక్‌గ్రౌండ్ ప్రివ్యూ', 'Active poster background')}
            className="h-11 w-14 shrink-0 rounded-lg border border-amber-400 object-cover shadow-xs"
          />
        )}
        <label className="font-telugu-ui inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-stone-800 transition hover:bg-stone-50 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800">
          <ImagePlus
            className="h-4 w-4 text-[#102447] dark:text-amber-300"
            aria-hidden="true"
          />
          <span>
            {isCompressingBg
              ? t('ప్రాసెస్ అవుతోంది...', 'Compressing...')
              : config.customBackgroundDataUrl
                ? t('బ్యాక్‌గ్రౌండ్ మార్చు', 'Change Background')
                : t('మీ ఫోన్ ఫోటో చేర్చు', 'Upload Background')}
          </span>
          <input
            type="file"
            accept="image/*"
            onChange={handleBackgroundUpload}
            className="sr-only"
          />
        </label>

        {config.customBackgroundDataUrl && (
          <button
            type="button"
            onClick={() =>
              onUpdateConfig((prev) => ({
                ...prev,
                customBackgroundDataUrl: undefined,
                customBackgroundAttribution: undefined,
                updatedAt: Date.now(),
              }))
            }
            className="inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200 dark:hover:bg-rose-950/70"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>{t('తొలగించు', 'Clear')}</span>
          </button>
        )}

        {config.customBackgroundAttribution && (
          <span className="inline-flex items-center rounded-full border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px] font-medium text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/40 dark:text-amber-100">
            {config.customBackgroundAttribution}
          </span>
        )}
      </div>

      {bgError && (
        <p role="alert" className="mt-1 text-xs text-rose-700 dark:text-rose-300">
          {bgError}
        </p>
      )}
    </div>
  );

  const styleBlock = (
    <div className={compactDrawer ? 'space-y-4' : 'space-y-5'}>
      {/* Poster Design Layout / Style */}
      <div>
        <p className="font-telugu-ui mb-2 flex items-center gap-1.5 text-sm font-semibold text-stone-800 dark:text-slate-100">
          <LayoutTemplate
            className="h-4 w-4 text-[#102447] dark:text-amber-300"
            aria-hidden="true"
          />
          <span>{t('డిజైన్ లేఅవుట్ ఫిల్టర్', 'Poster Design Style')}</span>
        </p>
        <div
          role="group"
          aria-label={t('డిజైన్ లేఅవుట్ ఫిల్టర్', 'Poster Design Style')}
          className={
            compactDrawer
              ? 'grid grid-cols-1 gap-2'
              : 'grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3'
          }
        >
          {POSTER_DESIGN_STYLE_LIST.map((style) => {
            const active = activeDesignStyleId === style.id;
            return (
              <button
                key={style.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleDesignStyleSelect(style.id)}
                className={`font-telugu-ui flex min-h-[56px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition ${
                  active
                    ? 'border-[#102447] bg-[#102447] text-white shadow-xs dark:border-amber-400 dark:bg-[#1e3a6e] dark:text-white'
                    : 'border-stone-200 bg-stone-50/70 text-stone-800 hover:bg-white dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span className="line-clamp-1 text-xs font-bold sm:text-sm">
                  {uiLang === 'en' ? style.nameEn : style.nameTe}
                </span>
                <span
                  className={`mt-0.5 line-clamp-1 text-[10px] ${
                    active
                      ? 'text-white/80 dark:text-amber-100/90'
                      : 'text-stone-500 dark:text-slate-400'
                  }`}
                >
                  {uiLang === 'en' ? style.descriptionEn : style.descriptionTe}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Time-Aware Secular Filters & Adjustments */}
      <div
        className={`space-y-4 rounded-2xl border border-stone-200 bg-stone-50/60 dark:border-slate-700 dark:bg-slate-800/50 ${
          compactDrawer ? 'p-3' : 'p-3.5'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="font-telugu-ui flex items-center gap-1.5 text-sm font-semibold text-stone-800 dark:text-slate-100">
            <SlidersHorizontal
              className="h-4 w-4 text-[#102447] dark:text-amber-300"
              aria-hidden="true"
            />
            <span>
              {t('సమయపు ఫిల్టర్లు & కాంట్రాస్ట్', 'Photo Filters & Contrast')}
            </span>
          </p>
          <button
            type="button"
            onClick={handleAutoOptimizeLook}
            className="font-telugu-ui inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-400 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-950 transition hover:bg-amber-100 dark:border-amber-400/60 dark:bg-amber-950/50 dark:text-amber-100 dark:hover:bg-amber-900/60"
          >
            <Wand2
              className="h-4 w-4 text-amber-700 dark:text-amber-300"
              aria-hidden="true"
            />
            <span>{t('1-ట్యాప్ ఆటో-ఆప్టిమైజ్', 'Auto-Optimize Look')}</span>
          </button>
        </div>

        {/* Filter Strip */}
        <div>
          <p className="font-telugu-ui mb-1.5 text-xs font-semibold text-stone-600 dark:text-slate-300">
            {t('కలర్ గ్రేడింగ్ ఫిల్టర్', 'Filter Mood')}
          </p>
          <div
            role="group"
            aria-label={t('కలర్ గ్రేడింగ్ ఫిల్టర్', 'Filter Mood')}
            className={
              compactDrawer
                ? 'grid grid-cols-2 gap-1.5'
                : 'grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4'
            }
          >
            {POSTER_FILTER_LIST.map((spec) => {
              const active = activeEffects.filterId === spec.id;
              return (
                <button
                  key={spec.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleFilterSelect(spec.id)}
                  className={`font-telugu-ui flex min-h-[44px] flex-col items-start justify-center rounded-xl border px-2.5 py-1.5 text-left transition ${
                    active
                      ? 'border-[#102447] bg-[#102447] text-white shadow-xs dark:border-amber-400 dark:bg-[#1e3a6e] dark:text-white'
                      : 'border-stone-200 bg-white text-stone-800 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="line-clamp-1 text-xs font-bold">
                    {uiLang === 'en' ? spec.nameEn : spec.nameTe}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Time-of-Day Mode Pills */}
        <div className="space-y-2">
          <p className="font-telugu-ui flex items-center gap-1.5 text-xs font-semibold text-stone-600 dark:text-slate-300">
            <Clock
              className="h-3.5 w-3.5 text-[#102447] dark:text-amber-300"
              aria-hidden="true"
            />
            <span>{t('రోజు సమయం', 'Time-of-Day Mode')}</span>
          </p>
          <div
            role="group"
            aria-label={t('రోజు సమయం', 'Time-of-Day Mode')}
            className="flex flex-wrap gap-1.5"
          >
            {TIME_OF_DAY_OPTIONS.map((opt) => {
              const active = activeEffects.timeOfDayMode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleTimeOfDaySelect(opt.id)}
                  className={`font-telugu-ui inline-flex min-h-[44px] flex-col items-start justify-center rounded-xl border px-3 py-1.5 text-left transition ${
                    active
                      ? 'border-[#102447] bg-[#102447] text-white dark:border-amber-400 dark:bg-[#1e3a6e] dark:text-white'
                      : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="text-xs font-bold">
                    {uiLang === 'en' ? opt.nameEn : opt.nameTe}
                  </span>
                  <span
                    className={`text-[10px] ${
                      active
                        ? 'text-amber-200'
                        : 'text-stone-500 dark:text-slate-400'
                    }`}
                  >
                    {opt.rangeEn}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Live Resolved Auto-by-Time Mood Indicator */}
          <div
            role="status"
            aria-live="polite"
            className="font-telugu-ui rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-stone-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
          >
            {activeEffects.filterId === 'auto-time' ? (
              <span>
                {t('ఆటో సమయపు ఫిల్టర్:', 'Auto by Time resolves to:')}{' '}
                <strong className="text-[#102447] dark:text-amber-300">
                  {uiLang === 'en'
                    ? resolvedFilter.spec.nameEn
                    : resolvedFilter.spec.nameTe}
                </strong>
              </span>
            ) : (
              <span>
                {t('ప్రస్తుత ఫిల్టర్:', 'Active filter:')}{' '}
                <strong className="text-[#102447] dark:text-amber-300">
                  {uiLang === 'en'
                    ? resolvedFilter.spec.nameEn
                    : resolvedFilter.spec.nameTe}
                </strong>{' '}
                • {t('సమయ సూచన:', 'Auto time mood:')}{' '}
                {uiLang === 'en'
                  ? resolvedAutoTimePreview.spec.nameEn
                  : resolvedAutoTimePreview.spec.nameTe}
              </span>
            )}
          </div>
        </div>

        {/* 3 Direct Secular Sliders */}
        <div
          className={
            compactDrawer
              ? 'grid grid-cols-1 gap-2.5'
              : 'grid grid-cols-1 gap-3 sm:grid-cols-3'
          }
        >
          <div className="rounded-xl border border-stone-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-900">
            <div className="mb-1 flex items-center justify-between gap-2">
              <label
                htmlFor="slider-filter-intensity"
                className="font-telugu-ui text-xs font-semibold text-stone-800 dark:text-slate-200"
              >
                {t('ఫిల్టర్ తీవ్రత', 'Intensity')}
              </label>
              <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[11px] font-bold text-[#102447] dark:bg-slate-800 dark:text-amber-300">
                {activeEffects.filterIntensity}%
              </span>
            </div>
            <input
              id="slider-filter-intensity"
              type="range"
              min={0}
              max={100}
              step={1}
              value={activeEffects.filterIntensity}
              onChange={(e) =>
                updateEffects({ filterIntensity: Number(e.target.value) })
              }
              className="min-h-[44px] w-full cursor-pointer accent-[#102447] dark:accent-amber-400"
            />
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-900">
            <div className="mb-1 flex items-center justify-between gap-2">
              <label
                htmlFor="slider-backdrop-scrim"
                className="font-telugu-ui text-xs font-semibold text-stone-800 dark:text-slate-200"
              >
                {t('స్క్రిమ్ కాంట్రాస్ట్', 'Scrim')}
              </label>
              <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[11px] font-bold text-[#102447] dark:bg-slate-800 dark:text-amber-300">
                {activeEffects.backdropScrim}%
              </span>
            </div>
            <input
              id="slider-backdrop-scrim"
              type="range"
              min={0}
              max={85}
              step={1}
              value={activeEffects.backdropScrim}
              onChange={(e) =>
                updateEffects({ backdropScrim: Number(e.target.value) })
              }
              className="min-h-[44px] w-full cursor-pointer accent-[#102447] dark:accent-amber-400"
            />
          </div>

          <div className="rounded-xl border border-stone-200 bg-white p-2.5 dark:border-slate-700 dark:bg-slate-900">
            <div className="mb-1 flex items-center justify-between gap-2">
              <label
                htmlFor="slider-backdrop-blur"
                className="font-telugu-ui text-xs font-semibold text-stone-800 dark:text-slate-200"
              >
                {t('బ్యాక్‌గ్రౌండ్ బ్లర్', 'Blur')}
              </label>
              <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[11px] font-bold text-[#102447] dark:bg-slate-800 dark:text-amber-300">
                {activeEffects.backdropBlur} px
              </span>
            </div>
            <input
              id="slider-backdrop-blur"
              type="range"
              min={0}
              max={16}
              step={1}
              value={activeEffects.backdropBlur}
              onChange={(e) =>
                updateEffects({ backdropBlur: Number(e.target.value) })
              }
              className="min-h-[44px] w-full cursor-pointer accent-[#102447] dark:accent-amber-400"
            />
          </div>
        </div>
      </div>

      {/* Optimal Poster Border Frame Picker */}
      <div>
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
          <p className="font-telugu-ui flex items-center gap-1.5 text-sm font-semibold text-stone-800 dark:text-slate-100">
            <Frame
              className="h-4 w-4 text-[#102447] dark:text-amber-300"
              aria-hidden="true"
            />
            <span>{t('బోర్డర్ ఫ్రేమ్‌లు', 'Border Frames')}</span>
          </p>
          {activeEffects.borderFrameId === 'auto-optimal' && (
            <span className="font-telugu-ui text-[11px] text-stone-500 dark:text-slate-400">
              {t('ప్రస్తుతం:', 'Using:')}{' '}
              {uiLang === 'en'
                ? resolvedOptimalBorder.nameEn
                : resolvedOptimalBorder.nameTe}
            </span>
          )}
        </div>
        <div
          role="group"
          aria-label={t('బోర్డర్ ఫ్రేమ్‌లు', 'Border Frames')}
          className={
            compactDrawer
              ? 'grid grid-cols-2 gap-1.5'
              : 'grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4'
          }
        >
          {POSTER_BORDER_FRAME_LIST.map((frame) => {
            const active = activeEffects.borderFrameId === frame.id;
            return (
              <button
                key={frame.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleBorderFrameSelect(frame.id)}
                className={`font-telugu-ui flex min-h-[44px] flex-col items-start justify-center rounded-xl border px-2.5 py-1.5 text-left transition ${
                  active
                    ? 'border-[#102447] bg-[#102447] text-white shadow-xs dark:border-amber-400 dark:bg-[#1e3a6e] dark:text-white'
                    : 'border-stone-200 bg-stone-50/70 text-stone-800 hover:bg-white dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800'
                }`}
              >
                <span className="line-clamp-1 text-xs font-bold">
                  {uiLang === 'en' ? frame.nameEn : frame.nameTe}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 5 Color Theme Swatches */}
      <div>
        <p className="font-telugu-ui mb-2 flex items-center gap-1.5 text-sm font-semibold text-stone-800 dark:text-slate-100">
          <Palette
            className="h-4 w-4 text-[#102447] dark:text-amber-300"
            aria-hidden="true"
          />
          <span>{t('రంగు థీమ్ ఎంచుకోండి', 'Color Themes')}</span>
        </p>
        <div
          className={
            compactDrawer
              ? 'grid grid-cols-1 gap-2'
              : 'grid grid-cols-1 gap-2 sm:grid-cols-2'
          }
        >
          {POSTER_THEME_LIST.map((theme) => {
            const active = config.themeId === theme.id;
            return (
              <button
                key={theme.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleThemeChange(theme.id)}
                className={`font-telugu-ui flex min-h-[50px] items-center gap-3 rounded-xl border px-3 py-2 text-left transition ${
                  active
                    ? 'border-[#102447] bg-[#102447]/5 ring-2 ring-[#102447] dark:border-amber-400 dark:bg-amber-400/10 dark:ring-amber-400'
                    : 'border-stone-200 bg-stone-50/70 hover:bg-white dark:border-slate-700 dark:bg-slate-800/70 dark:hover:bg-slate-800'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="h-8 w-8 shrink-0 rounded-full border border-black/15 shadow-inner dark:border-white/20"
                  style={{
                    background: `linear-gradient(135deg, ${theme.previewSwatches[0]} 55%, ${theme.previewSwatches[1]} 55%)`,
                  }}
                />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-xs font-bold text-stone-900 sm:text-sm dark:text-slate-100">
                    {uiLang === 'en' ? theme.nameEn : theme.nameTe}
                  </span>
                </span>
                {active && (
                  <Check
                    className="h-4 w-4 shrink-0 text-[#102447] dark:text-amber-300"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4 Self-Hosted Telugu Font Pairs */}
      <div>
        <p className="font-telugu-ui mb-2 flex items-center gap-1.5 text-sm font-semibold text-stone-800 dark:text-slate-100">
          <Type
            className="h-4 w-4 text-[#102447] dark:text-amber-300"
            aria-hidden="true"
          />
          <span>{t('తెలుగు ఫాంట్ శైలి', 'Telugu Fonts')}</span>
        </p>
        <div
          className={
            compactDrawer
              ? 'grid grid-cols-1 gap-2'
              : 'grid grid-cols-1 gap-2 sm:grid-cols-2'
          }
        >
          {FONT_PAIR_LIST.map((pair) => {
            const active = config.fontPairId === pair.id;
            return (
              <button
                key={pair.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleFontPairChange(pair.id)}
                className={`flex min-h-[54px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition ${
                  active
                    ? 'border-[#102447] bg-[#102447]/5 ring-2 ring-[#102447] dark:border-amber-400 dark:bg-amber-400/10 dark:ring-amber-400'
                    : 'border-stone-200 bg-stone-50/70 hover:bg-white dark:border-slate-700 dark:bg-slate-800/70 dark:hover:bg-slate-800'
                }`}
              >
                <span className="min-w-0">
                  <span
                    className="block text-base font-bold text-[#102447] dark:text-amber-200"
                    style={{ fontFamily: pair.displayFont }}
                  >
                    ఆరాధన
                  </span>
                  <span className="font-telugu-ui block truncate text-xs text-stone-700 dark:text-slate-300">
                    {uiLang === 'en' ? pair.nameEn : pair.nameTe}
                  </span>
                </span>
                {active && (
                  <Check
                    className="h-4 w-4 shrink-0 text-[#102447] dark:text-amber-300"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );

  const imageQualityAndCreditBlock = (
    <>
      {/* PNG/JPG Export Format */}
      <div
        className={
          sectionFilter === 'all'
            ? 'border-t border-stone-200 pt-4 dark:border-slate-700'
            : 'border-t border-stone-200 pt-3.5 dark:border-slate-700'
        }
      >
        <p className="font-telugu-ui mb-2 text-xs font-semibold uppercase tracking-wide text-stone-600 dark:text-slate-300">
          {t('చిత్ర నాణ్యత', 'Image Quality')}
        </p>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            aria-pressed={config.imageType === 'png'}
            onClick={() => handleImageTypeChange('png')}
            className={`font-telugu-ui min-h-[44px] rounded-xl border px-3 py-2 text-xs font-bold transition ${
              config.imageType === 'png'
                ? 'border-[#102447] bg-[#102447] text-white dark:border-amber-400 dark:bg-[#1e3a6e] dark:text-white'
                : 'border-stone-200 bg-stone-50 text-stone-800 hover:bg-white dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            PNG • {t('స్పష్టం', 'Crisp Text')}
          </button>
          <button
            type="button"
            aria-pressed={config.imageType === 'jpeg'}
            onClick={() => handleImageTypeChange('jpeg')}
            className={`font-telugu-ui min-h-[44px] rounded-xl border px-3 py-2 text-xs font-bold transition ${
              config.imageType === 'jpeg'
                ? 'border-[#102447] bg-[#102447] text-white dark:border-amber-400 dark:bg-[#1e3a6e] dark:text-white'
                : 'border-stone-200 bg-stone-50 text-stone-800 hover:bg-white dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800'
            }`}
          >
            JPG • {t('వేగం (<1 MB)', 'Fast (<1 MB)')}
          </button>
        </div>
      </div>

      {/* 1-Tap Removable Footer Credit */}
      <div className="rounded-xl border border-stone-200 bg-stone-50 p-3 dark:border-slate-700 dark:bg-slate-800/60">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck
              className="h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-400"
              aria-hidden="true"
            />
            <span className="font-telugu-ui text-xs font-semibold text-stone-800 sm:text-sm dark:text-slate-100">
              {t('క్రింది క్రెడిట్ లైన్ (1-ట్యాప్‌లో తీసివేయవచ్చు)', 'Removable Footer Credit')}
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={config.showFooterCredit}
            onClick={() =>
              onUpdateConfig((prev) => ({
                ...prev,
                showFooterCredit: !prev.showFooterCredit,
                footerCreditText:
                  !prev.showFooterCredit && !prev.footerCreditText.trim()
                    ? DEFAULT_FOOTER_CREDIT_TEXT
                    : prev.footerCreditText,
                updatedAt: Date.now(),
              }))
            }
            className={`font-telugu-ui min-h-[44px] rounded-full px-3 py-1 text-xs font-bold transition ${
              config.showFooterCredit
                ? 'bg-[#102447] text-white dark:bg-amber-400 dark:text-[#102447]'
                : 'border border-stone-300 bg-white text-stone-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {config.showFooterCredit ? t('ఆన్', 'ON') : t('ఆఫ్', 'OFF')}
          </button>
        </div>

        {config.showFooterCredit && (
          <input
            type="text"
            aria-label={t('ఫుటర్ క్రెడిట్ టెక్స్ట్', 'Footer Credit Text')}
            value={config.footerCreditText}
            onChange={(e) =>
              onUpdateConfig((prev) => ({
                ...prev,
                footerCreditText: e.target.value.normalize('NFC'),
                updatedAt: Date.now(),
              }))
            }
            className="mt-2.5 min-h-[44px] w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs text-stone-800 focus:border-[#102447] focus:outline-2 focus:outline-[#102447]/20 sm:text-sm dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:focus:border-amber-400 dark:focus:outline-amber-400/25"
          />
        )}
      </div>
    </>
  );

  const innerContent = (
    <div className={compactDrawer ? 'space-y-4' : 'space-y-5'}>
      {showExport && formatSectionBlock}
      {showBg && backgroundsBlock}
      {showStyle && styleBlock}
      {showExport && imageQualityAndCreditBlock}
    </div>
  );

  if (compactDrawer) {
    return innerContent;
  }

  const sectionHeading =
    sectionFilter === 'bg'
      ? t('బ్యాక్‌గ్రౌండ్ ఫోటోలు', 'Backgrounds')
      : sectionFilter === 'style'
        ? t('డిజైన్, ఫిల్టర్లు & ఫాంట్లు', 'Style, Filters & Fonts')
        : sectionFilter === 'export'
          ? t('పరిమాణం & ఎగుమతి సెట్టింగ్‌లు', 'Size & Export Options')
          : t('డిజైన్, ఫోటో ఫిల్టర్లు & ఫ్రేమ్ శైలి', 'Format, Filters, Backgrounds & Export Options');

  return (
    <section
      aria-labelledby="step-3-heading"
      className="rounded-2xl border border-stone-200 bg-white p-3.5 shadow-xs sm:p-5 dark:border-slate-700 dark:bg-slate-900"
    >
      <div className="mb-3">
        {sectionFilter === 'all' && (
          <span className="inline-block rounded-full bg-[#102447]/10 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-[#102447] dark:bg-amber-400/15 dark:text-amber-300">
            {t('దశ 3', 'Step 3')}
          </span>
        )}
        <h2
          id="step-3-heading"
          className="font-telugu-ui mt-1 text-base font-bold text-stone-900 sm:text-lg dark:text-slate-100"
        >
          {sectionHeading}
        </h2>
      </div>

      {innerContent}
    </section>
  );
}
