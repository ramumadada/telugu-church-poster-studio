import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeftRight,
  BookmarkPlus,
  CheckCircle2,
  Columns2,
  Copy,
  Download,
  Loader2,
  Share2,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { formatExportByteSize } from '../hooks/usePosterExport';
import {
  getExportFormat,
  getPosterTheme,
  renderPosterArtifact,
  renderPosterToCanvas,
} from '../lib/poster';
import {
  buildPosterWhatsAppCaption,
  copyTextToClipboard,
  triggerFileDownload,
} from '../lib/share';
import type {
  ABCompareViewMode,
  ABVariantId,
  ExportArtifact,
  PosterConfig,
  UiLanguage,
} from '../types/poster';

export interface PosterPreviewCardProps {
  variantA: PosterConfig;
  variantB: PosterConfig;
  activeVariant: ABVariantId;
  compareView: ABCompareViewMode;
  artifact: ExportArtifact | null;
  isRendering: boolean;
  isReady: boolean;
  renderError: string | null;
  shareFeedback: string | null;
  onShareFeedbackChange: (message: string | null) => void;
  onSharePoster: () => void;
  onDownloadPoster: () => void;
  onSelectVariant: (variant: ABVariantId) => void;
  onChangeCompareView: (mode: ABCompareViewMode) => void;
  onAutoSuggestB: () => void;
  onSwapAB: () => void;
  onApplyWinner: (winner: ABVariantId) => void;
  onSaveDraft: () => Promise<void>;
  uiLang: UiLanguage;
  t: (te: string, en: string) => string;
}

function revokeObjectUrlSafe(url?: string): void {
  if (!url || typeof URL === 'undefined' || typeof URL.revokeObjectURL !== 'function') {
    return;
  }
  try {
    URL.revokeObjectURL(url);
  } catch {
    // Ignore revoke errors in jsdom/mocked environments
  }
}

export function PosterPreviewCard({
  variantA,
  variantB,
  activeVariant,
  compareView,
  artifact,
  isRendering,
  isReady,
  renderError,
  shareFeedback,
  onShareFeedbackChange,
  onSharePoster,
  onDownloadPoster,
  onSelectVariant,
  onChangeCompareView,
  onAutoSuggestB,
  onSwapAB,
  onApplyWinner,
  onSaveDraft,
  uiLang,
  t,
}: PosterPreviewCardProps) {
  const singleCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const canvasARef = useRef<HTMLCanvasElement | null>(null);
  const canvasBRef = useRef<HTMLCanvasElement | null>(null);

  const [splitPercent, setSplitPercent] = useState<number>(50);
  const [draftSavedNotice, setDraftSavedNotice] = useState<boolean>(false);
  const [isDownloadingBoth, setIsDownloadingBoth] = useState<boolean>(false);

  const activeConfig = activeVariant === 'B' ? variantB : variantA;
  const formatSpec = getExportFormat(activeConfig.formatId);
  const themeA = getPosterTheme(variantA.themeId);
  const themeB = getPosterTheme(variantB.themeId);

  useEffect(() => {
    if (compareView !== 'edit') return;
    const canvas = singleCanvasRef.current;
    if (!canvas) return;

    let cancelled = false;
    const frameId = window.requestAnimationFrame(() => {
      if (cancelled || !singleCanvasRef.current) return;
      void renderPosterToCanvas(singleCanvasRef.current, activeConfig, {
        previewMode: true,
      }).catch(() => {
        // Ignore preview canvas errors in headless/restricted environments without 2D context
      });
    });

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(frameId);
    };
  }, [compareView, activeConfig]);

  useEffect(() => {
    if (compareView === 'edit') return;
    const canvasA = canvasARef.current;
    const canvasB = canvasBRef.current;
    if (!canvasA && !canvasB) return;

    let cancelled = false;
    const frameId = window.requestAnimationFrame(() => {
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
      window.cancelAnimationFrame(frameId);
    };
  }, [compareView, variantA, variantB]);

  const handleDownloadBothClick = async () => {
    if (isDownloadingBoth) return;
    onShareFeedbackChange(null);
    setIsDownloadingBoth(true);
    let artA: ExportArtifact | null = null;
    let artB: ExportArtifact | null = null;
    try {
      artA = await renderPosterArtifact(variantA);
      const extA = artA.mimeType === 'image/jpeg' ? 'jpg' : 'png';
      triggerFileDownload(
        artA.blob,
        `telugu-church-${variantA.templateId}-${variantA.formatId}-option-a.${extA}`,
      );

      artB = await renderPosterArtifact(variantB);
      const extB = artB.mimeType === 'image/jpeg' ? 'jpg' : 'png';
      triggerFileDownload(
        artB.blob,
        `telugu-church-${variantB.templateId}-${variantB.formatId}-option-b.${extB}`,
      );

      onShareFeedbackChange(
        t(
          'ఆప్షన్ A మరియు ఆప్షన్ B పోస్టర్లు రెండూ డౌన్‌లోడ్ అయ్యాయి!',
          'Downloaded both Option A & Option B posters!',
        ),
      );
    } catch (error) {
      onShareFeedbackChange(
        error instanceof Error
          ? error.message
          : t('రెండు పోస్టర్ల డౌన్‌లోడ్ విఫలమైంది.', 'Unable to export both A & B posters.'),
      );
    } finally {
      revokeObjectUrlSafe(artA?.objectUrl);
      revokeObjectUrlSafe(artB?.objectUrl);
      setIsDownloadingBoth(false);
    }
  };

  const handleSaveDraftClick = async () => {
    await onSaveDraft();
    setDraftSavedNotice(true);
    window.setTimeout(() => setDraftSavedNotice(false), 2500);
  };

  const handleWinnerClick = (winner: ABVariantId) => {
    onApplyWinner(winner);
    onShareFeedbackChange(
      winner === 'A'
        ? t('ఆప్షన్ A ఎంచుకోబడింది!', 'Option A selected for export!')
        : t('ఆప్షన్ B ఎంచుకోబడింది!', 'Option B selected for export!'),
    );
  };

  const handleCopyCaptionClick = async () => {
    const caption = buildPosterWhatsAppCaption(activeConfig, uiLang);
    const copied = await copyTextToClipboard(caption);
    onShareFeedbackChange(
      copied
        ? t('వాట్సాప్ క్యాప్షన్ కాపీ అయింది!', 'WhatsApp caption copied!')
        : t(
            'క్యాప్షన్ కాపీ విఫలమైంది. దిగువ క్యాప్షన్ నుండి కాపీ చేయండి.',
            'Unable to copy caption automatically.',
          ),
    );
  };

  const aspectClass =
    activeConfig.formatId === 'whatsapp-status'
      ? 'aspect-[9/16]'
      : activeConfig.formatId === 'whatsapp-group'
        ? 'aspect-[4/5]'
        : 'aspect-square';

  const singleCanvasWidthClass =
    activeConfig.formatId === 'whatsapp-status'
      ? 'max-w-[195px] sm:max-w-[215px] lg:h-[38vh] lg:min-h-[250px] lg:max-h-[320px] lg:w-auto'
      : 'max-w-[240px] sm:max-w-[265px] lg:h-[36vh] lg:min-h-[240px] lg:max-h-[300px] lg:w-auto';

  const mimeLabel = activeConfig.imageType === 'jpeg' ? 'JPG' : 'PNG';

  return (
    <aside
      aria-labelledby="preview-studio-heading"
      className="rounded-2xl border border-stone-200 bg-white p-2.5 shadow-sm sm:p-3.5"
    >
      <div className="mb-2 flex flex-wrap items-center justify-between gap-1.5">
        <div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-amber-900">
              {t('లైవ్ ప్రివ్యూ', 'Live Preview')}
            </span>
            <span className="text-[11px] font-medium text-stone-500">
              {t('వాటర్‌మార్క్ లేదు', 'No Watermark')}
            </span>
          </div>
          <h2
            id="preview-studio-heading"
            className="font-telugu-ui mt-0.5 text-sm font-bold text-stone-900 sm:text-base"
          >
            {formatSpec.width}×{formatSpec.height} ({formatSpec.aspectRatio})
          </h2>
        </div>

        {/* Pre-rendered Export Readiness Badge */}
        <div
          aria-live="polite"
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            renderError
              ? 'bg-rose-50 text-rose-800 ring-1 ring-rose-200'
              : isReady && artifact
                ? 'bg-emerald-50 text-emerald-900 ring-1 ring-emerald-200'
                : 'bg-amber-50 text-amber-900 ring-1 ring-amber-200'
          }`}
        >
          {isRendering ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span className="font-telugu-ui">
                {t('సిద్ధమవుతోంది...', 'Rendering...')}
              </span>
            </>
          ) : renderError ? (
            <span>{renderError}</span>
          ) : isReady && artifact ? (
            <>
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              <span className="font-telugu-ui">
                {formatExportByteSize(artifact.byteSize)} {mimeLabel}
                {artifact.qualityUsed
                  ? ` (${Math.round(artifact.qualityUsed * 100)}%)`
                  : ''}{' '}
                • {t('షేర్ చేయడానికి సిద్ధం', 'Ready for WhatsApp')}
              </span>
            </>
          ) : (
            <span className="font-telugu-ui">{t('సిద్ధమవుతోంది...', 'Preparing...')}</span>
          )}
        </div>
      </div>

      {/* A/B Comparison Studio Bar */}
      <div
        role="region"
        aria-label={t('A/B పోలిక స్టూడియో', 'A/B Comparison Studio')}
        className="mb-2 space-y-1 rounded-xl border border-stone-200 bg-stone-50 p-1.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-1.5">
          <span className="font-telugu-ui text-[10px] font-bold uppercase tracking-wide text-stone-600">
            {t('A/B పోలిక స్టూడియో', 'A/B Studio')}
          </span>
          <span className="font-telugu-ui text-[10px] text-stone-600">
            A: {uiLang === 'en' ? themeA.nameEn : themeA.nameTe} • B:{' '}
            {uiLang === 'en' ? themeB.nameEn : themeB.nameTe}
          </span>
        </div>

        <div className="grid grid-cols-3 gap-1">
          <button
            type="button"
            aria-pressed={compareView === 'edit' && activeVariant === 'A'}
            onClick={() => onSelectVariant('A')}
            className={`font-telugu-ui min-h-[34px] rounded-lg border px-1.5 py-1 text-[11px] font-bold transition ${
              compareView === 'edit' && activeVariant === 'A'
                ? 'border-[#102447] bg-[#102447] text-white'
                : 'border-stone-200 bg-white text-stone-800 hover:bg-stone-100'
            }`}
          >
            {t('ఆప్షన్ A', 'Option A')}
          </button>

          <button
            type="button"
            aria-pressed={compareView === 'edit' && activeVariant === 'B'}
            onClick={() => onSelectVariant('B')}
            className={`font-telugu-ui min-h-[34px] rounded-lg border px-1.5 py-1 text-[11px] font-bold transition ${
              compareView === 'edit' && activeVariant === 'B'
                ? 'border-[#102447] bg-[#102447] text-white'
                : 'border-stone-200 bg-white text-stone-800 hover:bg-stone-100'
            }`}
          >
            {t('ఆప్షన్ B', 'Option B')}
          </button>

          <button
            type="button"
            aria-pressed={compareView === 'split'}
            onClick={() => onChangeCompareView('split')}
            className={`font-telugu-ui inline-flex min-h-[34px] items-center justify-center gap-1 rounded-lg border px-1.5 py-1 text-[11px] font-bold transition ${
              compareView === 'split'
                ? 'border-[#102447] bg-[#102447] text-white'
                : 'border-stone-200 bg-white text-stone-800 hover:bg-stone-100'
            }`}
          >
            <SlidersHorizontal className="h-3 w-3" aria-hidden="true" />
            <span>{t('A | B స్ప్లిట్', 'A | B Split')}</span>
          </button>

          <button
            type="button"
            aria-pressed={compareView === 'side-by-side'}
            onClick={() => onChangeCompareView('side-by-side')}
            className={`font-telugu-ui inline-flex min-h-[34px] items-center justify-center gap-1 rounded-lg border px-1.5 py-1 text-[11px] font-bold transition ${
              compareView === 'side-by-side'
                ? 'border-[#102447] bg-[#102447] text-white'
                : 'border-stone-200 bg-white text-stone-800 hover:bg-stone-100'
            }`}
          >
            <Columns2 className="h-3 w-3" aria-hidden="true" />
            <span>{t('పక్కపక్కనే', 'Side-by-Side')}</span>
          </button>

          <button
            type="button"
            onClick={onAutoSuggestB}
            className="font-telugu-ui inline-flex min-h-[34px] items-center justify-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-1.5 py-1 text-[11px] font-bold text-amber-950 transition hover:bg-amber-100"
          >
            <Sparkles className="h-3 w-3 text-amber-700" aria-hidden="true" />
            <span>{t('ఆటో B సూచించు', 'Auto-Suggest B')}</span>
          </button>

          <button
            type="button"
            onClick={onSwapAB}
            className="font-telugu-ui inline-flex min-h-[34px] items-center justify-center gap-1 rounded-lg border border-stone-200 bg-white px-1.5 py-1 text-[11px] font-bold text-stone-800 transition hover:bg-stone-100"
          >
            <ArrowLeftRight className="h-3 w-3 text-[#102447]" aria-hidden="true" />
            <span>{t('A ↔ B మార్చు', 'Swap A ↔ B')}</span>
          </button>
        </div>
      </div>

      {/* Responsive Preview Canvas Stage */}
      <div className="flex flex-col items-center rounded-2xl border border-stone-200 bg-stone-100/90 p-2">
        {compareView === 'edit' && (
          <div
            className={`relative w-full overflow-hidden rounded-xl bg-[#102447] shadow-lg ${singleCanvasWidthClass} ${aspectClass}`}
          >
            <canvas
              ref={singleCanvasRef}
              aria-label={t('తెలుగు చర్చి పోస్టర్ ప్రివ్యూ', 'Live poster canvas preview')}
              className="h-full w-full object-contain"
            />
          </div>
        )}

        {compareView === 'split' && (
          <>
            <div
              className={`relative w-full overflow-hidden rounded-xl bg-[#102447] shadow-lg ${singleCanvasWidthClass} ${aspectClass}`}
            >
              <canvas
                ref={canvasARef}
                aria-label={t('ఆప్షన్ A పోస్టర్ ప్రివ్యూ', 'Option A poster canvas preview')}
                className="absolute inset-0 h-full w-full object-contain"
              />
              <canvas
                ref={canvasBRef}
                aria-label={t('ఆప్షన్ B పోస్టర్ ప్రివ్యూ', 'Option B poster canvas preview')}
                className="absolute inset-0 h-full w-full object-contain"
                style={{ clipPath: `inset(0 0 0 ${splitPercent}%)` }}
              />

              {/* Vertical Divider Line */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-y-0 z-10 w-0.5 bg-amber-300 shadow-[0_0_8px_rgba(0,0,0,0.75)]"
                style={{ left: `${splitPercent}%` }}
              />

              {/* Floating A & B Corner Pills */}
              <span className="pointer-events-none absolute left-2 top-2 z-20 rounded-full bg-[#102447]/90 px-2.5 py-0.5 text-xs font-bold text-amber-300 shadow">
                A
              </span>
              <span className="pointer-events-none absolute right-2 top-2 z-20 rounded-full bg-amber-400/95 px-2.5 py-0.5 text-xs font-bold text-[#102447] shadow">
                B
              </span>
            </div>

            <div className="mt-3 w-full max-w-[340px] space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-stone-700">
                <span>A ({splitPercent}%)</span>
                <span className="font-telugu-ui">
                  {t('A / B స్ప్లిట్ స్లైడర్', 'Slide to Compare')}
                </span>
                <span>B ({100 - splitPercent}%)</span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={splitPercent}
                aria-label={t('A/B పోలిక స్ప్లిట్', 'A/B comparison split')}
                onChange={(e) => setSplitPercent(Number(e.target.value))}
                className="min-h-[44px] w-full cursor-pointer accent-[#102447]"
              />
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handleWinnerClick('A')}
                  className="font-telugu-ui min-h-[44px] rounded-xl border border-[#102447] bg-white px-3 py-2 text-xs font-bold text-[#102447] transition hover:bg-[#102447]/5"
                >
                  {t('A వాడు', 'Use A')}
                </button>
                <button
                  type="button"
                  onClick={() => handleWinnerClick('B')}
                  className="font-telugu-ui min-h-[44px] rounded-xl bg-[#102447] px-3 py-2 text-xs font-bold text-white transition hover:bg-[#19376d]"
                >
                  {t('B వాడు', 'Use B')}
                </button>
              </div>
            </div>
          </>
        )}

        {compareView === 'side-by-side' && (
          <div className="grid w-full grid-cols-2 gap-2.5">
            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-1 text-xs font-bold text-stone-800">
                <span className="rounded-md bg-[#102447] px-2 py-0.5 text-amber-300">
                  A
                </span>
                <span className="truncate text-[11px] font-medium text-stone-600">
                  {uiLang === 'en' ? themeA.nameEn : themeA.nameTe}
                </span>
              </div>
              <div
                className={`relative w-full overflow-hidden rounded-xl bg-[#102447] shadow-md ${aspectClass} ${
                  activeVariant === 'A' ? 'ring-2 ring-amber-500' : ''
                }`}
              >
                <canvas
                  ref={canvasARef}
                  aria-label={t('ఆప్షన్ A పోస్టర్ ప్రివ్యూ', 'Option A poster canvas preview')}
                  className="h-full w-full object-contain"
                />
              </div>
              <button
                type="button"
                onClick={() => handleWinnerClick('A')}
                className="font-telugu-ui min-h-[44px] w-full rounded-xl border border-[#102447] bg-white px-2.5 py-2 text-xs font-bold text-[#102447] transition hover:bg-[#102447]/5"
              >
                {t('A ఎంచుకో', 'Pick A')}
              </button>
            </div>

            <div className="flex flex-col gap-2">
              <div className="flex items-center justify-between gap-1 text-xs font-bold text-stone-800">
                <span className="rounded-md bg-amber-400 px-2 py-0.5 text-[#102447]">
                  B
                </span>
                <span className="truncate text-[11px] font-medium text-stone-600">
                  {uiLang === 'en' ? themeB.nameEn : themeB.nameTe}
                </span>
              </div>
              <div
                className={`relative w-full overflow-hidden rounded-xl bg-[#102447] shadow-md ${aspectClass} ${
                  activeVariant === 'B' ? 'ring-2 ring-amber-500' : ''
                }`}
              >
                <canvas
                  ref={canvasBRef}
                  aria-label={t('ఆప్షన్ B పోస్టర్ ప్రివ్యూ', 'Option B poster canvas preview')}
                  className="h-full w-full object-contain"
                />
              </div>
              <button
                type="button"
                onClick={() => handleWinnerClick('B')}
                className="font-telugu-ui min-h-[44px] w-full rounded-xl bg-[#102447] px-2.5 py-2 text-xs font-bold text-white transition hover:bg-[#19376d]"
              >
                {t('B ఎంచుకో', 'Pick B')}
              </button>
            </div>
          </div>
        )}
      </div>

      {activeConfig.showSafeZones && (
        <p className="font-telugu-ui mt-1.5 text-center text-[10px] text-amber-800">
          {t(
            'గమనిక: పసుపు సేఫ్-జోన్ గీతలు ప్రివ్యూలో మాత్రమే — ఎగుమతిలో రావు.',
            'Safe-zone lines are preview-only — never exported.',
          )}
        </p>
      )}

      {/* Instant 1-Tap Share & Download Actions */}
      <div className="mt-2 space-y-1.5">
        {compareView !== 'edit' && (
          <button
            type="button"
            disabled={isDownloadingBoth}
            onClick={() => void handleDownloadBothClick()}
            className="font-telugu-ui flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-950 transition hover:bg-amber-100 disabled:opacity-60"
          >
            {isDownloadingBoth ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {t('A & B రెండూ డౌన్‌లోడ్ చేయండి', 'Download Both A & B')}
            </span>
          </button>
        )}

        <button
          type="button"
          onClick={onSharePoster}
          disabled={isRendering || !artifact}
          className="font-telugu-ui flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-emerald-700 px-4 py-2 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <Share2 className="h-5 w-5" aria-hidden="true" />
          <span>{t('వాట్సాప్‌లో షేర్ చేయండి', 'Share to WhatsApp')}</span>
        </button>

        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={onDownloadPoster}
            className="font-telugu-ui flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#102447] bg-[#102447] px-3 py-1.5 text-xs font-bold text-white transition hover:bg-[#19376d]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>{t('డౌన్‌లోడ్', 'Download Image')}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleSaveDraftClick()}
            className="font-telugu-ui flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-bold text-stone-800 transition hover:bg-stone-50"
          >
            <BookmarkPlus className="h-4 w-4 text-[#102447]" aria-hidden="true" />
            <span>
              {draftSavedNotice
                ? t('సేవ్ అయింది!', 'Saved!')
                : t('డ్రాఫ్ట్ సేవ్', 'Save Draft')}
            </span>
          </button>
        </div>

        {shareFeedback && (
          <div
            role="status"
            aria-live="polite"
            className="font-telugu-ui flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-950"
          >
            <span className="min-w-0 flex-1">{shareFeedback}</span>
            <button
              type="button"
              onClick={() => void handleCopyCaptionClick()}
              className="inline-flex min-h-[28px] shrink-0 items-center gap-1 rounded-full border border-emerald-300 bg-white px-2.5 py-0.5 text-[11px] font-bold text-emerald-900 shadow-2xs transition hover:bg-emerald-100"
            >
              <Copy className="h-3 w-3" aria-hidden="true" />
              <span>{t('వాట్సాప్ క్యాప్షన్ కాపీ', 'Copy WhatsApp Caption')}</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
