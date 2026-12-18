import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarHeart,
  ChevronDown,
  ChevronUp,
  Cpu,
  Loader2,
  Sparkles,
  Wand2,
} from 'lucide-react';
import {
  POSTER_BORDER_FRAMES,
  POSTER_FILTERS,
  renderPosterToCanvas,
} from '../lib/poster';
import { SEASONAL_CALENDAR_SPECS } from '../lib/showcase';
import type {
  DailyShowcaseCard,
  DailyShowcasePack,
  GenAiProviderId,
  PosterConfig,
  SeasonalEventId,
  UiLanguage,
} from '../types/poster';

export interface DailyEventShowcaseProps {
  pack: DailyShowcasePack | null;
  isLoading: boolean;
  seasonOverride: SeasonalEventId | '';
  onChangeSeason: (season: SeasonalEventId | '') => void;
  onSelectShowcaseCard: (card: DailyShowcaseCard, preserveBrand: boolean) => void;
  onOpenGenAiSettings: () => void;
  uiLang: UiLanguage;
  t: (te: string, en: string) => string;
}

type ShowcaseCategoryFilter = 'all' | DailyShowcaseCard['category'];

const CATEGORY_FILTER_OPTIONS: Array<{
  id: ShowcaseCategoryFilter;
  te: string;
  en: string;
}> = [
  { id: 'all', te: 'అన్నీ', en: 'All' },
  { id: 'seasonal', te: 'సీజనల్', en: 'Seasonal' },
  { id: 'worship', te: 'ఆరాధన', en: 'Worship' },
  { id: 'editorial', te: 'వాక్య కార్డు', en: 'Editorial' },
  { id: 'youth', te: 'యువజన', en: 'Youth' },
  { id: 'memorial', te: 'సంతాప', en: 'Memorial' },
];

const SEASON_PREVIEW_ORDER: SeasonalEventId[] = [
  'christmas-celebration',
  'advent-carols',
  'watchnight-newyear',
  'republic-day-prayer',
  'lent-fasting',
  'palm-good-friday',
  'easter-resurrection',
  'pentecost-spirit',
  'vbs-summer',
  'independence-prayer',
  'harvest-thanksgiving',
  'sunday-weekly',
];

function formatProviderBadge(
  provider: GenAiProviderId,
  t: (te: string, en: string) => string,
): string {
  switch (provider) {
    case 'gemini-free':
      return 'Gemini Free';
    case 'cloudflare-workers-ai':
      return 'Workers AI';
    case 'groq-free':
      return 'Groq';
    case 'openrouter-free':
      return 'OpenRouter';
    case 'deterministic-calendar':
    default:
      return t('క్యాలెండర్ ఆటో', 'Calendar Auto');
  }
}

function ShowcaseMiniCanvas({
  config,
  altLabel,
  eager = false,
}: {
  config: PosterConfig;
  altLabel: string;
  eager?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isVisible, setIsVisible] = useState<boolean>(
    () => eager || typeof IntersectionObserver === 'undefined',
  );

  useEffect(() => {
    if (isVisible) return;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '250px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [isVisible]);

  useEffect(() => {
    if (!isVisible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    let cancelled = false;

    const frameId = window.requestAnimationFrame(() => {
      if (cancelled || !canvasRef.current) return;
      void renderPosterToCanvas(canvasRef.current, config, {
        previewMode: false,
      }).catch(() => undefined);
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);
    };
  }, [config, isVisible]);

  const aspectClass =
    config.formatId === 'whatsapp-status'
      ? 'aspect-[9/16]'
      : config.formatId === 'whatsapp-group'
        ? 'aspect-[4/5]'
        : 'aspect-square';

  return (
    <div
      ref={containerRef}
      className="flex h-36 w-full items-center justify-center rounded-xl bg-stone-900/95 p-1.5 sm:h-40 sm:p-2"
    >
      <div className={`h-full max-w-full overflow-hidden rounded-lg bg-[#102447] shadow-md ${aspectClass}`}>
        <canvas
          ref={canvasRef}
          aria-label={altLabel}
          className="h-full w-full object-contain"
        />
      </div>
    </div>
  );
}

export function DailyEventShowcase({
  pack,
  isLoading,
  seasonOverride,
  onChangeSeason,
  onSelectShowcaseCard,
  onOpenGenAiSettings,
  uiLang,
  t,
}: DailyEventShowcaseProps) {
  const [isExpanded, setIsExpanded] = useState<boolean>(true);
  const [activeCategory, setActiveCategory] = useState<ShowcaseCategoryFilter>('all');
  const [preserveBrand, setPreserveBrand] = useState<boolean>(true);

  const filteredCards = useMemo(() => {
    if (!pack) return [];
    if (activeCategory === 'all') return pack.cards;
    const matches = pack.cards.filter((card) => card.category === activeCategory);
    return matches;
  }, [pack, activeCategory]);

  const activeProviderLabel = pack
    ? formatProviderBadge(pack.generatedBy, t)
    : t('క్యాలెండర్ ఆటో', 'Calendar Auto');

  return (
    <section
      aria-labelledby="daily-showcase-heading"
      className="rounded-2xl border border-amber-300/90 bg-white p-4 shadow-xs sm:p-5"
    >
      {/* Top Seasonal Header Bar */}
      <div className="flex flex-col gap-3 border-b border-stone-100 pb-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-950">
              <CalendarHeart className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
              <span>{t('నేటి సీజనల్ షోకేస్', 'Daily Seasonal Showcase')}</span>
            </span>

            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-900 ring-1 ring-emerald-200">
              <Sparkles className="h-3 w-3 text-emerald-700" aria-hidden="true" />
              <span>{activeProviderLabel}</span>
            </span>

            {pack && (
              <span className="text-[11px] font-medium text-stone-500">
                {pack.dateIso}
              </span>
            )}
          </div>

          <h2
            id="daily-showcase-heading"
            className="font-telugu-ui text-base font-bold text-[#102447] sm:text-lg"
          >
            {pack
              ? uiLang === 'en'
                ? pack.seasonNameEn
                : uiLang === 'te'
                  ? pack.seasonNameTe
                  : `${pack.seasonNameTe} • ${pack.seasonNameEn}`
              : t('నేటి ప్రత్యేక ఆరాధన ప్రివ్యూలు లోడ్ అవుతున్నాయి...', 'Loading daily seasonal previews...')}
          </h2>

          {pack && (
            <p className="font-telugu-ui text-xs text-stone-600">
              {uiLang === 'en'
                ? pack.seasonBannerEn
                : uiLang === 'te'
                  ? pack.seasonBannerTe
                  : `${pack.seasonBannerTe} • ${pack.seasonBannerEn}`}
            </p>
          )}
        </div>

        {/* Controls: Season Preview selector + Free GenAI / Worker + Collapse */}
        <div className="flex flex-wrap items-center gap-2">
          <label className="sr-only" htmlFor="showcase-season-select">
            {t('సీజన్ ప్రివ్యూ', 'Season Preview')}
          </label>
          <select
            id="showcase-season-select"
            aria-label={t('సీజన్ ప్రివ్యూ', 'Season Preview')}
            value={seasonOverride}
            onChange={(e) =>
              onChangeSeason((e.target.value || '') as SeasonalEventId | '')
            }
            className="font-telugu-ui min-h-[44px] rounded-xl border border-stone-300 bg-stone-50 px-3 py-2 text-xs font-semibold text-stone-800 focus:border-[#102447] focus:outline-2 focus:outline-[#102447]/20"
          >
            <option value="">
              {t('ఆటో (ఈ రోజు సీజన్)', 'Auto Today')}
            </option>
            {SEASON_PREVIEW_ORDER.map((seasonId) => {
              const meta = SEASONAL_CALENDAR_SPECS[seasonId];
              if (!meta) return null;
              return (
                <option key={seasonId} value={seasonId}>
                  {uiLang === 'en'
                    ? meta.nameEn
                    : uiLang === 'te'
                      ? meta.nameTe
                      : `${meta.nameTe} (${meta.nameEn})`}
                </option>
              );
            })}
          </select>

          <button
            type="button"
            onClick={onOpenGenAiSettings}
            className="font-telugu-ui inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-950 transition hover:bg-amber-100"
          >
            <Cpu className="h-4 w-4 text-amber-700" aria-hidden="true" />
            <span>{t('ఉచిత GenAI / Worker', 'Free GenAI / Worker')}</span>
          </button>

          <button
            type="button"
            aria-expanded={isExpanded}
            onClick={() => setIsExpanded((prev) => !prev)}
            className="font-telugu-ui inline-flex min-h-[44px] items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
          >
            {isExpanded ? (
              <>
                <ChevronUp className="h-4 w-4" aria-hidden="true" />
                <span>{t('దాచు', 'Hide')}</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4" aria-hidden="true" />
                <span>{t('చూడు', 'Show')}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {isExpanded && (
        <div className="mt-3 space-y-3">
          {/* Category Filter Pills + Auto-apply Brand Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div
              role="group"
              aria-label={t('షోకేస్ వర్గాలు', 'Showcase Categories')}
              className="flex flex-wrap gap-1.5"
            >
              {CATEGORY_FILTER_OPTIONS.map((cat) => {
                const active = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActiveCategory(cat.id)}
                    className={`font-telugu-ui min-h-[44px] rounded-xl border px-3 py-1 text-xs font-semibold transition ${
                      active
                        ? 'border-[#102447] bg-[#102447] text-white'
                        : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100'
                    }`}
                  >
                    {uiLang === 'en' ? cat.en : cat.te}
                    {uiLang === 'bilingual' ? ` (${cat.en})` : ''}
                  </button>
                );
              })}
            </div>

            <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-800">
              <input
                type="checkbox"
                checked={preserveBrand}
                onChange={(e) => setPreserveBrand(e.target.checked)}
                className="h-4 w-4 rounded border-stone-300 accent-[#102447]"
              />
              <span className="font-telugu-ui">
                {t('నా సంఘం బ్రాండ్ ఆటో-వర్తింపజేయి', 'Auto-apply My Church Brand')}
              </span>
            </label>
          </div>

          {isLoading && (
            <div className="flex items-center gap-2 py-4 text-xs font-medium text-stone-600">
              <Loader2 className="h-4 w-4 animate-spin text-[#102447]" aria-hidden="true" />
              <span className="font-telugu-ui">
                {t('రోజువారీ ప్రివ్యూలు రీఫ్రెష్ అవుతున్నాయి...', 'Refreshing seasonal previews...')}
              </span>
            </div>
          )}

          {!isLoading && filteredCards.length === 0 && (
            <div className="rounded-xl border border-dashed border-stone-300 bg-stone-50 p-4 text-center text-xs text-stone-600">
              {t(
                'ఈ వర్గంలో ప్రస్తుతం కార్డులు లేవు. "అన్నీ (All)" నొక్కి అన్ని పోస్టర్లను చూడండి.',
                'No showcase previews in this category right now. Select "All" to view all seasonal cards.',
              )}
            </div>
          )}

          {filteredCards.length > 0 && (
            <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-2 sm:grid sm:grid-cols-2 sm:overflow-visible sm:pb-0 xl:grid-cols-3">
              {filteredCards.map((card, cardIdx) => {
                const filterId = card.config.visualEffects?.filterId ?? 'auto-time';
                const borderFrameId = card.config.visualEffects?.borderFrameId ?? 'auto-optimal';
                const filterSpec = POSTER_FILTERS[filterId];
                const borderSpec = POSTER_BORDER_FRAMES[borderFrameId];

                return (
                  <article
                    key={card.id}
                    className="flex w-[228px] shrink-0 snap-start flex-col justify-between gap-2 rounded-2xl border border-stone-200 bg-stone-50/70 p-2.5 transition hover:border-amber-400 hover:bg-white sm:w-auto sm:p-3"
                  >
                    <div className="space-y-2">
                      <ShowcaseMiniCanvas
                        config={card.config}
                        eager={cardIdx < 4}
                        altLabel={
                          uiLang === 'en'
                            ? `${card.titleEn} sample preview`
                            : `${card.titleTe} నమూనా ప్రివ్యూ`
                        }
                      />

                      <div className="flex flex-wrap items-center gap-1">
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-950">
                          {uiLang === 'en' ? card.badgeEn : card.badgeTe}
                        </span>
                        <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-stone-700 ring-1 ring-stone-200">
                          {uiLang === 'en'
                            ? card.designStyleLabelEn
                            : card.designStyleLabelTe}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-telugu-ui line-clamp-1 text-sm font-bold text-stone-900">
                          {uiLang === 'en' ? card.titleEn : card.titleTe}
                        </h3>
                        {uiLang === 'bilingual' && (
                          <p className="line-clamp-1 text-xs font-medium text-stone-600">
                            {card.titleEn}
                          </p>
                        )}
                        <p className="font-telugu-ui mt-0.5 line-clamp-1 text-[11px] text-stone-500">
                          {t('నమూనా:', 'Sample:')}{' '}
                          {card.config.fields.churchNameTe || card.config.fields.churchNameEn}
                        </p>
                      </div>

                      <div className="flex flex-wrap gap-1 text-[10px] font-medium text-stone-600">
                        {filterSpec && (
                          <span className="rounded bg-white px-1.5 py-0.5 ring-1 ring-stone-200">
                            {uiLang === 'en' ? filterSpec.nameEn : filterSpec.nameTe}
                          </span>
                        )}
                        {borderSpec && (
                          <span className="rounded bg-white px-1.5 py-0.5 ring-1 ring-stone-200">
                            {uiLang === 'en' ? borderSpec.nameEn : borderSpec.nameTe}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectShowcaseCard(card, preserveBrand)}
                      className="font-telugu-ui inline-flex min-h-[44px] w-full items-center justify-center gap-1.5 rounded-xl bg-[#102447] px-3 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-[#19376d]"
                    >
                      <Wand2 className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                      <span>{t('ఈ డిజైన్ వాడండి', 'Customize This Poster')}</span>
                    </button>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
