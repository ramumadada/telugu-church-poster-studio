import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  Bookmark,
  BookOpen,
  Check,
  Columns2,
  Download,
  Image as ImageIcon,
  LayoutGrid,
  Loader2,
  RefreshCw,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Type,
  Wand2,
  X,
} from 'lucide-react';
import { getCuratedVersesForTemplate } from '../lib/bible';
import type { ConceptGenerationResult } from '../lib/concepts';
import {
  EXPORT_FORMAT_LIST,
  TEMPLATE_LIST,
  renderPosterToCanvas,
} from '../lib/poster';
import type {
  ABCompareViewMode,
  ABVariantId,
  ChurchBrandProfile,
  DailyShowcaseCard,
  DailyShowcasePack,
  ExportArtifact,
  ExportFormatId,
  PosterConfig,
  PosterFields,
  SeasonalEventId,
  TemplateId,
  UiLanguage,
} from '../types/poster';
import { ConceptToPosterPanel } from './ConceptToPosterModal';
import { DailyEventShowcase } from './DailyEventShowcase';
import { FormatStyleOptions } from './FormatStyleOptions';
import { StructuredFieldsEditor } from './StructuredFieldsEditor';

export type StudioToolTab =
  | 'templates'
  | 'text'
  | 'style'
  | 'bg'
  | 'bible'
  | 'ideas'
  | 'compare';

interface StudioWorkspaceProps {
  variantA: PosterConfig;
  variantB: PosterConfig;
  activeVariant: ABVariantId;
  compareView: ABCompareViewMode;
  activeConfig: PosterConfig;
  activeTab: StudioToolTab;
  onChangeTab: (tab: StudioToolTab) => void;
  artifact: ExportArtifact | null;
  isRendering: boolean;
  isReady: boolean;
  renderError: string | null;
  brand: ChurchBrandProfile | null;
  isOnline: boolean;
  showcasePack: DailyShowcasePack | null;
  isLoadingShowcase: boolean;
  seasonOverride: SeasonalEventId | '';
  onChangeSeason: (season: SeasonalEventId | '') => void;
  onSelectTemplate: (templateId: TemplateId) => void;
  onSelectShowcaseCard: (card: DailyShowcaseCard, preserveBrand: boolean) => void;
  onUpdateFields: (updater: (prev: PosterFields) => PosterFields) => void;
  onUpdateConfig: (updater: (prev: PosterConfig) => PosterConfig) => void;
  onOpenBiblePicker: () => void;
  onOpenBackgroundModal: () => void;
  onOpenShareSheet: () => void;
  onDownloadPoster: () => void;
  onSaveDraft: () => void;
  onSelectVariant: (variant: ABVariantId) => void;
  onChangeCompareView: (mode: ABCompareViewMode) => void;
  onAutoSuggestB: () => void;
  onSwapAB: () => void;
  onApplyWinner: (winner: ABVariantId) => void;
  onApplyConceptResult: (result: ConceptGenerationResult) => void;
  conceptBanner: string | null;
  onDismissConceptBanner: () => void;
  uiLang: UiLanguage;
  t: (te: string, en: string) => string;
}

const TOOL_RAIL_ITEMS: ReadonlyArray<{
  id: StudioToolTab;
  labelTe: string;
  labelEn: string;
  icon: typeof LayoutGrid;
}> = [
  { id: 'templates', labelTe: 'టెంప్లేట్', labelEn: 'Templates', icon: LayoutGrid },
  { id: 'text', labelTe: 'టెక్స్ట్', labelEn: 'Text', icon: Type },
  { id: 'style', labelTe: 'ఫిల్టర్స్', labelEn: 'Style', icon: SlidersHorizontal },
  { id: 'bg', labelTe: 'ఫోటోలు', labelEn: 'BG', icon: ImageIcon },
  { id: 'bible', labelTe: 'బైబిల్', labelEn: 'Bible', icon: BookOpen },
  { id: 'ideas', labelTe: 'ఐడియా', labelEn: 'Ideas', icon: Sparkles },
  { id: 'compare', labelTe: 'A / B', labelEn: 'Compare', icon: Columns2 },
];

export function StudioWorkspace({
  variantA,
  variantB,
  activeVariant,
  compareView,
  activeConfig,
  activeTab,
  onChangeTab,
  artifact,
  isRendering,
  isReady,
  renderError,
  brand,
  isOnline,
  showcasePack,
  isLoadingShowcase,
  seasonOverride,
  onChangeSeason,
  onSelectTemplate,
  onSelectShowcaseCard,
  onUpdateFields,
  onUpdateConfig,
  onOpenBiblePicker,
  onOpenBackgroundModal,
  onOpenShareSheet,
  onDownloadPoster,
  onSaveDraft,
  onSelectVariant,
  onChangeCompareView,
  onAutoSuggestB,
  onSwapAB,
  onApplyWinner,
  onApplyConceptResult,
  conceptBanner,
  onDismissConceptBanner,
  uiLang,
  t,
}: StudioWorkspaceProps) {
  const singleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasARef = useRef<HTMLCanvasElement | null>(null);
  const canvasBRef = useRef<HTMLCanvasElement | null>(null);
  const [splitPercent, setSplitPercent] = useState(50);
  const [savedNotice, setSavedNotice] = useState(false);
  const [isSwappingVerse, setIsSwappingVerse] = useState(false);

  // Render active single canvas
  useEffect(() => {
    if (compareView !== 'edit') return;
    const canvas = singleCanvasRef.current;
    if (!canvas) return;
    let cancelled = false;
    const raf = window.requestAnimationFrame(() => {
      if (cancelled || !singleCanvasRef.current) return;
      void renderPosterToCanvas(singleCanvasRef.current, activeConfig, {
        previewMode: true,
      }).catch(() => undefined);
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
    };
  }, [activeConfig, compareView]);

  // Render A & B canvases for split / side-by-side compare
  useEffect(() => {
    if (compareView === 'edit') return;
    let cancelled = false;
    const raf = window.requestAnimationFrame(() => {
      if (cancelled) return;
      if (canvasARef.current) {
        void renderPosterToCanvas(canvasARef.current, variantA, {
          previewMode: true,
        }).catch(() => undefined);
      }
      if (canvasBRef.current) {
        void renderPosterToCanvas(canvasBRef.current, variantB, {
          previewMode: true,
        }).catch(() => undefined);
      }
    });
    return () => {
      cancelled = true;
      window.cancelAnimationFrame(raf);
    };
  }, [variantA, variantB, compareView]);

  const handleSave = () => {
    onSaveDraft();
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2000);
  };

  const handleQuickSwapVerse = async () => {
    if (isSwappingVerse) return;
    setIsSwappingVerse(true);
    try {
      const presets = await getCuratedVersesForTemplate(activeConfig.templateId);
      if (presets.length === 0) return;
      const cur = activeConfig.fields.verse;
      const currentIdx = presets.findIndex(
        (item) =>
          (cur.referenceEn && item.selection.referenceEn === cur.referenceEn) ||
          item.selection.textTe === cur.textTe,
      );
      const nextPreset = presets[(currentIdx + 1) % presets.length];
      if (!nextPreset) return;
      onUpdateFields((prev) => ({
        ...prev,
        verse: nextPreset.selection,
      }));
    } catch {
      onOpenBiblePicker();
    } finally {
      setIsSwappingVerse(false);
    }
  };

  const handleChangeFormat = (formatId: ExportFormatId) => {
    onUpdateConfig((prev) => ({
      ...prev,
      formatId,
      showSafeZones: formatId === 'whatsapp-status' ? true : prev.showSafeZones,
    }));
  };

  const aspectClass =
    activeConfig.formatId === 'whatsapp-status'
      ? 'aspect-[9/16]'
      : activeConfig.formatId === 'whatsapp-group'
        ? 'aspect-[4/5]'
        : 'aspect-square';

  const formattedSize = artifact
    ? artifact.byteSize >= 1024 * 1024
      ? `${(artifact.byteSize / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.max(1, Math.round(artifact.byteSize / 1024))} KB`
    : null;

  const mobileShortLabel = (item: (typeof TOOL_RAIL_ITEMS)[number]) => {
    if (uiLang === 'te') return item.labelTe;
    switch (item.id) {
      case 'templates':
        return 'Themes';
      case 'compare':
        return 'A / B';
      default:
        return item.labelEn;
    }
  };

  const renderDrawerBody = () => {
    switch (activeTab) {
      case 'templates':
        return (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {TEMPLATE_LIST.map((tpl) => {
                const selected = tpl.id === activeConfig.templateId;
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => onSelectTemplate(tpl.id)}
                    className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition ${
                      selected
                        ? 'border-amber-400 bg-amber-50/90 ring-2 ring-amber-300/60 dark:border-amber-400 dark:bg-amber-400/15'
                        : 'border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-800/80 dark:hover:border-slate-600'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-telugu-ui truncate text-xs font-bold text-stone-900 sm:text-sm dark:text-slate-100">
                        {t(tpl.nameTe, tpl.nameEn)}
                      </div>
                      <div className="font-telugu-ui text-[11px] text-stone-500 dark:text-slate-400">
                        {t(tpl.categoryTe, tpl.categoryEn)}
                      </div>
                    </div>
                    {selected && (
                      <Check className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" aria-hidden="true" />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="border-t border-stone-200 pt-3 dark:border-slate-800">
              <DailyEventShowcase
                pack={showcasePack}
                isLoading={isLoadingShowcase}
                seasonOverride={seasonOverride}
                onChangeSeason={onChangeSeason}
                onSelectShowcaseCard={onSelectShowcaseCard}
                uiLang={uiLang}
                t={t}
              />
            </div>
          </div>
        );

      case 'text':
        return (
          <div className="space-y-3">
            {conceptBanner && (
              <div
                role="status"
                aria-live="polite"
                className="flex items-start justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-2.5 text-xs text-emerald-950 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
              >
                <span className="font-telugu-ui leading-snug">{conceptBanner}</span>
                <button
                  type="button"
                  onClick={onDismissConceptBanner}
                  aria-label={t('మూసివేయి', 'Dismiss')}
                  className="shrink-0 rounded p-0.5 hover:bg-emerald-200/50 dark:hover:bg-emerald-900/50"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}
            <StructuredFieldsEditor
              config={activeConfig}
              onUpdateFields={onUpdateFields}
              onOpenBiblePicker={onOpenBiblePicker}
              uiLang={uiLang}
              t={t}
            />
          </div>
        );

      case 'style':
        return (
          <div className="space-y-5">
            <FormatStyleOptions
              config={activeConfig}
              onUpdateConfig={onUpdateConfig}
              onOpenBackgroundModal={onOpenBackgroundModal}
              uiLang={uiLang}
              t={t}
              sectionFilter="style"
              compactDrawer
            />
            <div className="border-t border-stone-200 pt-4 dark:border-slate-800">
              <FormatStyleOptions
                config={activeConfig}
                onUpdateConfig={onUpdateConfig}
                onOpenBackgroundModal={onOpenBackgroundModal}
                uiLang={uiLang}
                t={t}
                sectionFilter="export"
                compactDrawer
              />
            </div>
          </div>
        );

      case 'bg':
        return (
          <FormatStyleOptions
            config={activeConfig}
            onUpdateConfig={onUpdateConfig}
            onOpenBackgroundModal={onOpenBackgroundModal}
            uiLang={uiLang}
            t={t}
            sectionFilter="bg"
            compactDrawer
          />
        );

      case 'bible':
        return (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void handleQuickSwapVerse()}
                disabled={isSwappingVerse}
                className="font-telugu-ui inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-[#102447] hover:bg-amber-100 disabled:opacity-60 dark:border-amber-400/50 dark:bg-amber-400/15 dark:text-amber-200 dark:hover:bg-amber-400/25"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isSwappingVerse ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{t('మరో వాక్యం', 'Next Verse')}</span>
              </button>
              <button
                type="button"
                onClick={onOpenBiblePicker}
                className="font-telugu-ui inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#102447] px-3 py-2 text-xs font-bold text-white hover:bg-[#19376d] dark:bg-amber-400 dark:text-slate-950 dark:hover:bg-amber-300"
              >
                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('వాక్యం ఎంచుకోండి', 'Pick Bible Verse')}</span>
              </button>
            </div>

            {activeConfig.fields.verse ? (
              <div className="rounded-xl border border-stone-200 bg-stone-50 p-3.5 dark:border-slate-700 dark:bg-slate-800/80">
                <p className="font-telugu-body text-sm leading-relaxed text-stone-900 dark:text-slate-100">
                  “{activeConfig.fields.verse.textTe}”
                </p>
                {activeConfig.fields.showEnglishVerse &&
                  activeConfig.fields.verse.textEn && (
                    <p className="mt-2 text-xs italic leading-relaxed text-stone-600 dark:text-slate-300">
                      “{activeConfig.fields.verse.textEn}”
                    </p>
                  )}
                <p className="font-telugu-ui mt-2 text-xs font-bold text-[#102447] dark:text-amber-300">
                  — {activeConfig.fields.verse.referenceTe}{' '}
                  <span className="font-normal text-stone-500 dark:text-slate-400">
                    ({activeConfig.fields.verse.referenceEn})
                  </span>
                </p>
              </div>
            ) : (
              <p className="font-telugu-ui rounded-xl border border-dashed border-stone-300 p-4 text-center text-xs text-stone-500 dark:border-slate-700 dark:text-slate-400">
                {t('ఇంకా వాక్యం ఎంచుకోలేదు.', 'No Bible verse selected yet.')}
              </p>
            )}

            <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-stone-200 bg-white px-3 py-2.5 text-xs font-medium text-stone-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              <input
                type="checkbox"
                checked={activeConfig.fields.showEnglishVerse}
                onChange={(e) =>
                  onUpdateFields((prev) => ({
                    ...prev,
                    showEnglishVerse: e.currentTarget.checked,
                  }))
                }
                className="h-4 w-4 rounded border-stone-300 text-[#102447]"
              />
              <span className="font-telugu-ui">
                {t('పోస్టర్‌లో ఆంగ్ల వాక్యం కూడా చూపు', 'Show parallel English verse on poster')}
              </span>
            </label>
          </div>
        );

      case 'ideas':
        return (
          <ConceptToPosterPanel
            compact
            isActive={activeTab === 'ideas'}
            currentFormatId={activeConfig.formatId}
            brand={brand}
            uiLang={uiLang}
            isOnline={isOnline}
            onApplyGenerated={(res) => {
              onApplyConceptResult(res);
              onChangeTab('text');
            }}
            t={t}
          />
        );

      case 'compare':
        return (
          <div className="space-y-3">
            <p className="font-telugu-ui text-xs text-stone-600 dark:text-slate-400">
              {t(
                'రెండు డిజైన్లను పక్కపక్కనే పోల్చి ఉత్తమమైనదాన్ని ఎంచుకోండి.',
                'Compare two design looks side by side and pick the best version.',
              )}
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={activeVariant === 'A' && compareView === 'edit'}
                onClick={() => onSelectVariant('A')}
                className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  activeVariant === 'A' && compareView === 'edit'
                    ? 'border-[#102447] bg-[#102447] text-white dark:border-amber-400 dark:bg-amber-400 dark:text-slate-950'
                    : 'border-stone-200 bg-white text-stone-800 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {t('ఆప్షన్ A', 'Option A')}
              </button>
              <button
                type="button"
                aria-pressed={activeVariant === 'B' && compareView === 'edit'}
                onClick={() => onSelectVariant('B')}
                className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-bold transition ${
                  activeVariant === 'B' && compareView === 'edit'
                    ? 'border-[#102447] bg-[#102447] text-white dark:border-amber-400 dark:bg-amber-400 dark:text-slate-950'
                    : 'border-stone-200 bg-white text-stone-800 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {t('ఆప్షన్ B', 'Option B')}
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                aria-pressed={compareView === 'split'}
                onClick={() => onChangeCompareView(compareView === 'split' ? 'edit' : 'split')}
                className={`min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                  compareView === 'split'
                    ? 'border-[#102447] bg-[#102447] text-white dark:border-amber-400 dark:bg-amber-400 dark:text-slate-950'
                    : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                A | B Split
              </button>
              <button
                type="button"
                aria-pressed={compareView === 'side-by-side'}
                onClick={() =>
                  onChangeCompareView(compareView === 'side-by-side' ? 'edit' : 'side-by-side')
                }
                className={`min-h-[40px] rounded-xl border px-3 py-1.5 text-xs font-semibold ${
                  compareView === 'side-by-side'
                    ? 'border-[#102447] bg-[#102447] text-white dark:border-amber-400 dark:bg-amber-400 dark:text-slate-950'
                    : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200'
                }`}
              >
                {t('పక్కపక్కనే', 'Side-by-Side')}
              </button>
            </div>

            <div className="space-y-2 pt-1">
              <button
                type="button"
                onClick={onAutoSuggestB}
                className="font-telugu-ui inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-[#102447] hover:bg-amber-100 dark:border-amber-400/50 dark:bg-amber-400/15 dark:text-amber-200"
              >
                <Wand2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('ఆప్షన్ B ఆటో సూచించు', 'Auto-Suggest Option B')}</span>
              </button>
              <button
                type="button"
                onClick={onSwapAB}
                className="font-telugu-ui inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{t('A ↔ B మార్చు', 'Swap A ↔ B')}</span>
              </button>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => onApplyWinner('A')}
                  className="min-h-[40px] rounded-xl bg-[#102447] px-3 py-2 text-xs font-bold text-white hover:bg-[#19376d] dark:bg-amber-400 dark:text-slate-950"
                >
                  {t('A ఎంచుకో', 'Use Option A')}
                </button>
                <button
                  type="button"
                  onClick={() => onApplyWinner('B')}
                  className="min-h-[40px] rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800"
                >
                  {t('B ఎంచుకో', 'Use Option B')}
                </button>
              </div>
            </div>
          </div>
        );
    }
  };

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] flex-col overflow-hidden bg-stone-100 lg:flex-row dark:bg-slate-950">
      {/* 1. DESKTOP Left Vertical Tool Rail (Canva / Adobe Express style) */}
      <aside
        aria-label={t('ఎడిటింగ్ టూల్స్', 'Studio Tools')}
        className="hidden w-[76px] shrink-0 flex-col items-center gap-1 border-r border-stone-200 bg-white py-2.5 lg:order-1 lg:flex dark:border-slate-800 dark:bg-slate-900"
      >
        {TOOL_RAIL_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeTab(item.id)}
              aria-pressed={active}
              className={`font-telugu-ui flex w-[64px] flex-col items-center gap-1 rounded-xl px-1 py-2 text-[10px] font-semibold transition ${
                active
                  ? 'bg-[#102447] text-amber-300 shadow-xs dark:bg-amber-400 dark:text-slate-950'
                  : 'text-stone-600 hover:bg-stone-100 hover:text-stone-950 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{t(item.labelTe, item.labelEn)}</span>
            </button>
          );
        })}
      </aside>

      {/* 2. SINGLE Responsive Inspector Drawer (Mobile: below pinned canvas | Desktop: beside tool rail & canvas) */}
      <div className="order-2 flex flex-1 flex-col overflow-hidden border-t border-stone-300 bg-white lg:w-[360px] lg:flex-none lg:border-t-0 lg:border-r xl:w-[396px] dark:border-slate-800 dark:bg-slate-900">
        <div className="hidden items-center justify-between border-b border-stone-200 px-4 py-3 lg:flex dark:border-slate-800">
          <h2 className="font-telugu-ui text-sm font-bold text-[#102447] dark:text-slate-100">
            {t(
              TOOL_RAIL_ITEMS.find((item) => item.id === activeTab)!.labelTe,
              TOOL_RAIL_ITEMS.find((item) => item.id === activeTab)!.labelEn,
            )}
          </h2>
          {activeTab === 'compare' && (
            <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-900 dark:bg-amber-400/20 dark:text-amber-200">
              {activeVariant} Active
            </span>
          )}
        </div>
        <div className="flex-1 overflow-y-auto px-3 py-3 lg:px-4 lg:py-3.5">{renderDrawerBody()}</div>
      </div>

      {/* 3. LIVE CANVAS STAGE (Desktop: full right stage | Mobile: pinned top canvas always visible!) */}
      <section
        aria-label={t('పోస్టర్ లైవ్ ప్రివ్యూ', 'Live Poster Canvas')}
        className="order-1 flex shrink-0 flex-col bg-stone-200/75 lg:order-3 lg:min-w-0 lg:flex-1 dark:bg-[#090d16]"
      >
        {/* Top Stage Mini-Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-stone-300/70 bg-white/80 px-3 py-1.5 backdrop-blur-xs dark:border-slate-800 dark:bg-slate-900/80">
          {/* Format Size Pills */}
          <div className="flex items-center gap-1">
            {EXPORT_FORMAT_LIST.map((fmt) => {
              const active = activeConfig.formatId === fmt.id;
              const shortLabel =
                fmt.id === 'whatsapp-status'
                  ? '9:16'
                  : fmt.id === 'whatsapp-group'
                    ? '4:5'
                    : '1:1';
              return (
                <button
                  key={fmt.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleChangeFormat(fmt.id)}
                  className={`rounded-md px-2 py-1 text-[11px] font-bold transition ${
                    active
                      ? 'bg-[#102447] text-white dark:bg-amber-400 dark:text-slate-950'
                      : 'text-stone-600 hover:bg-stone-200/70 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {shortLabel}
                </button>
              );
            })}
          </div>

          {/* Quick Option A/B Pill */}
          <div className="flex items-center gap-1 rounded-md border border-stone-200 bg-stone-100 p-0.5 dark:border-slate-700 dark:bg-slate-800">
            {(['A', 'B'] as const).map((v) => (
              <button
                key={v}
                type="button"
                aria-pressed={activeVariant === v}
                onClick={() => onSelectVariant(v)}
                className={`rounded px-2 py-0.5 text-[11px] font-bold ${
                  activeVariant === v
                    ? 'bg-white text-[#102447] shadow-xs dark:bg-slate-950 dark:text-amber-300'
                    : 'text-stone-500 hover:text-stone-900 dark:text-slate-400'
                }`}
              >
                {v}
              </button>
            ))}
          </div>

          {/* Quick Share pill on mobile top stage bar (always visible, zero horizontal toolbar overflow) */}
          <button
            type="button"
            onClick={onOpenShareSheet}
            disabled={isRendering || !artifact}
            aria-label={t('వాట్సాప్‌కు షేర్ చేయండి', 'Open Share Sheet')}
            className="font-telugu-ui inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white shadow-xs hover:bg-emerald-800 disabled:opacity-60 lg:hidden"
          >
            <Share2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t('షేర్', 'Share')}</span>
          </button>

          {/* Readiness Pill (desktop) */}
          <div className="hidden items-center gap-1.5 text-[11px] font-semibold lg:flex">
            {isRendering ? (
              <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-300">
                <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                {t('అప్‌డేట్ అవుతోంది...', 'Updating...')}
              </span>
            ) : renderError ? (
              <span className="text-rose-600 dark:text-rose-400">{renderError}</span>
            ) : isReady && formattedSize ? (
              <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-emerald-900 dark:bg-emerald-900/50 dark:text-emerald-200">
                {formattedSize} {activeConfig.imageType.toUpperCase()}
              </span>
            ) : null}
          </div>
        </div>

        {/* Centered Responsive Canvas Viewport */}
        <div className="flex h-[32dvh] min-h-[180px] max-h-[260px] items-center justify-center p-2 sm:p-3 lg:h-auto lg:max-h-none lg:min-h-0 lg:flex-1 lg:p-6">
          {compareView === 'edit' && (
            <div className={`relative h-full max-h-full ${aspectClass} max-w-full`}>
              <canvas
                ref={singleCanvasRef}
                aria-label={t('పోస్టర్ ప్రివ్యూ కాన్వాస్', 'Poster preview canvas')}
                className="h-full w-full rounded-lg bg-[#102447] shadow-xl ring-1 ring-black/15"
              />
            </div>
          )}

          {compareView === 'split' && (
            <div className="flex h-full flex-col items-center justify-center gap-2">
              <div className={`relative h-[calc(100%-26px)] ${aspectClass} overflow-hidden rounded-lg shadow-xl`}>
                <canvas ref={canvasBRef} className="absolute inset-0 h-full w-full" />
                <div
                  className="absolute inset-y-0 left-0 overflow-hidden"
                  style={{ width: `${splitPercent}%` }}
                >
                  <canvas
                    ref={canvasARef}
                    className="h-full max-w-none"
                    style={{ width: splitPercent > 0 ? `${(100 / splitPercent) * 100}%` : '100%' }}
                  />
                </div>
                <div
                  className="pointer-events-none absolute inset-y-0 w-0.5 bg-amber-400 shadow"
                  style={{ left: `${splitPercent}%` }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={splitPercent}
                onChange={(e) => setSplitPercent(Number(e.currentTarget.value))}
                aria-label="A B split slider"
                className="w-48 accent-amber-500"
              />
            </div>
          )}

          {compareView === 'side-by-side' && (
            <div className="flex h-full max-w-full items-center justify-center gap-3">
              <div className="flex h-full flex-col items-center gap-1">
                <span className="text-[10px] font-bold text-stone-700 dark:text-slate-300">A</span>
                <canvas
                  ref={canvasARef}
                  className={`h-[calc(100%-18px)] ${aspectClass} rounded-lg shadow-lg`}
                />
              </div>
              <div className="flex h-full flex-col items-center gap-1">
                <span className="text-[10px] font-bold text-stone-700 dark:text-slate-300">B</span>
                <canvas
                  ref={canvasBRef}
                  className={`h-[calc(100%-18px)] ${aspectClass} rounded-lg shadow-lg`}
                />
              </div>
            </div>
          )}
        </div>

        {/* Desktop Bottom Action Bar (Share / Download / Save right under canvas!) */}
        <div className="hidden items-center justify-center gap-2.5 border-t border-stone-300/70 bg-white/90 px-4 py-2.5 backdrop-blur-xs lg:flex dark:border-slate-800 dark:bg-slate-900/90">
          <button
            type="button"
            disabled={isRendering || !artifact}
            onClick={onOpenShareSheet}
            className="font-telugu-ui inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:opacity-60"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            <span>{t('వాట్సాప్‌కు షేర్', 'Share to WhatsApp')}</span>
          </button>

          <button
            type="button"
            onClick={onDownloadPoster}
            className="font-telugu-ui inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#102447] px-5 py-2 text-sm font-bold text-white shadow-xs transition hover:bg-[#19376d] dark:bg-amber-400 dark:text-slate-950 dark:hover:bg-amber-300"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{t('డౌన్‌లోడ్', 'Download Image')}</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="font-telugu-ui inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            {savedNotice ? (
              <Check className="h-4 w-4 text-emerald-600 dark:text-emerald-300" aria-hidden="true" />
            ) : (
              <Bookmark className="h-4 w-4" aria-hidden="true" />
            )}
            <span>{savedNotice ? t('సేవ్ అయింది', 'Saved!') : t('సేవ్ డ్రాఫ్ట్', 'Save Draft')}</span>
          </button>
        </div>
      </section>

      {/* 4. MOBILE Fixed Bottom 7-Tab Tool Bar (zero overflow/scrollbar on 360px+) */}
      <nav
        aria-label={t('మొబైల్ ఎడిటింగ్ టూల్స్', 'Mobile Studio Toolbar')}
        className="order-3 shrink-0 border-t border-stone-200 bg-white/95 px-1 pt-1.5 pb-[max(0.375rem,env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-slate-900/95"
      >
        <div className="grid grid-cols-7 gap-0.5">
          {TOOL_RAIL_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeTab(item.id)}
                aria-pressed={active}
                className={`font-telugu-ui flex min-w-0 flex-col items-center gap-0.5 rounded-lg px-0.5 py-1.5 text-[9.5px] font-semibold ${
                  active
                    ? 'bg-[#102447] text-amber-300 dark:bg-amber-400 dark:text-slate-950'
                    : 'text-stone-600 hover:bg-stone-100 dark:text-slate-400 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{mobileShortLabel(item)}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
