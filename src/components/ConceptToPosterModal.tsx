import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  Globe,
  Loader2,
  Sparkles,
  Wand2,
  WifiOff,
  X,
} from 'lucide-react';
import {
  CONCEPT_QUICK_PRESETS,
  generatePosterFromConcept,
  type ConceptGenerationResult,
} from '../lib/concepts';
import { EXPORT_FORMAT_LIST } from '../lib/poster';
import { insertTranscriptAtCaret, normalizeTeluguNFC } from '../lib/telugu';
import type {
  ChurchBrandProfile,
  ExportFormatId,
  UiLanguage,
} from '../types/poster';
import { VoiceMicButton } from './VoiceMicButton';

export interface ConceptToPosterPanelProps {
  currentFormatId: ExportFormatId;
  brand: ChurchBrandProfile | null;
  uiLang: UiLanguage;
  isOnline: boolean;
  onApplyGenerated: (result: ConceptGenerationResult) => void;
  t: (te: string, en: string) => string;
  compact?: boolean;
  isActive?: boolean;
  onCancel?: () => void;
  onAfterApply?: () => void;
}

export function ConceptToPosterPanel({
  currentFormatId,
  brand,
  uiLang,
  isOnline,
  onApplyGenerated,
  t,
  compact = false,
  isActive = true,
  onCancel,
  onAfterApply,
}: ConceptToPosterPanelProps) {
  const [conceptText, setConceptText] = useState<string>('');
  const [caretPos, setCaretPos] = useState<number | null>(null);
  const [formatId, setFormatId] = useState<ExportFormatId>(currentFormatId);
  const [fetchOnlineBackdrop, setFetchOnlineBackdrop] = useState<boolean>(true);
  const [includeEnglishVerse, setIncludeEnglishVerse] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isActive) {
      abortRef.current?.abort();
      abortRef.current = null;
      setIsGenerating(false);
      return;
    }
    setFormatId(currentFormatId);
    setErrorMsg(null);
  }, [isActive, currentFormatId]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  const handleVoiceTranscript = (finalText: string) => {
    const { nextValue, nextCaretPos } = insertTranscriptAtCaret(
      conceptText,
      finalText,
      caretPos,
    );
    setConceptText(nextValue);
    setCaretPos(nextCaretPos);
    setErrorMsg(null);
  };

  const handlePresetSelect = (presetConcept: string, suggestedFormat: ExportFormatId) => {
    const normalized = normalizeTeluguNFC(presetConcept);
    setConceptText(normalized);
    setCaretPos(normalized.length);
    setFormatId(suggestedFormat);
    setErrorMsg(null);
  };

  const handleGenerate = async (e?: FormEvent) => {
    e?.preventDefault();
    const cleanConcept = conceptText.trim();
    if (!cleanConcept || isGenerating) return;

    abortRef.current?.abort();
    const controller =
      typeof AbortController !== 'undefined' ? new AbortController() : null;
    abortRef.current = controller;

    setIsGenerating(true);
    setErrorMsg(null);

    try {
      const result = await generatePosterFromConcept(
        {
          conceptText: cleanConcept,
          formatId,
          includeEnglishVerse,
          fetchOnlineBackdrop,
          brand,
        },
        {
          signal: controller?.signal,
        },
      );
      if (controller?.signal.aborted) return;
      onApplyGenerated(result);
      onAfterApply?.();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setErrorMsg(
        err instanceof Error
          ? err.message
          : t(
              'ఆలోచన నుండి పోస్టర్ తయారీలో సమస్య వచ్చింది. దయచేసి మళ్లీ ప్రయత్నించండి.',
              'Unable to create poster options right now. Please try again.',
            ),
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <form
      onSubmit={(e) => void handleGenerate(e)}
      className={compact ? 'flex flex-col space-y-4' : 'flex flex-1 flex-col overflow-hidden'}
    >
      <div
        className={
          compact
            ? 'space-y-4'
            : 'flex-1 space-y-4 overflow-y-auto p-4 sm:p-5'
        }
      >
        {/* Friendly Summary Banner */}
        <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/75 px-3 py-2.5 text-xs text-amber-950 dark:border-amber-500/40 dark:bg-amber-950/35 dark:text-amber-100">
          {isOnline ? (
            <Globe
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300"
              aria-hidden="true"
            />
          ) : (
            <WifiOff
              className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300"
              aria-hidden="true"
            />
          )}
          <p className="font-telugu-ui leading-relaxed">
            {isOnline
              ? t(
                  'ఏదైనా చర్చి కూడిక గురించి టైప్ చేయండి లేదా మాట్లాడండి — ఒక్క ట్యాప్‌లో రెండు సిద్ధమైన డిజైన్లు అందిస్తాం.',
                  "Type or speak any church event — we'll design two ready options in one tap.",
                )
              : t(
                  'ఆఫ్‌లైన్ మోడ్: మీ ఫోన్‌లోని బైబిల్ వాక్యాలు & సీనిక్ బ్యాక్‌గ్రౌండ్స్‌తో రెండు సిద్ధమైన డిజైన్లు తయారవుతాయి.',
                  'Offline Mode: Ready designs are created right on your device with built-in verses and scenic backdrops.',
                )}
          </p>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800 dark:border-rose-500/40 dark:bg-rose-950/40 dark:text-rose-200"
          >
            {errorMsg}
          </div>
        )}

        {/* Concept Textarea + Voice Mic */}
        <div className="space-y-2.5 rounded-2xl border border-stone-200 bg-stone-50/60 p-3.5 dark:border-slate-700 dark:bg-slate-800/50">
          <label
            htmlFor="concept-prompt-input"
            className="font-telugu-ui block text-sm font-bold text-stone-900 dark:text-slate-100"
          >
            {t(
              'మీ కూడిక ఆలోచన / ప్రసంగ అంశం (వాక్యం సూచన కూడా రాయవచ్చు)',
              'Your church event or sermon topic (optional verse e.g. John 3:16)',
            )}
          </label>
          <textarea
            id="concept-prompt-input"
            rows={3}
            value={conceptText}
            onFocus={(e) => setCaretPos(e.currentTarget.selectionStart)}
            onClick={(e) => setCaretPos(e.currentTarget.selectionStart)}
            onKeyUp={(e) => setCaretPos(e.currentTarget.selectionStart)}
            onChange={(e) => {
              setConceptText(normalizeTeluguNFC(e.currentTarget.value));
              setCaretPos(e.currentTarget.selectionStart);
              setErrorMsg(null);
            }}
            placeholder={t(
              'ఉదా: "యువజన ఉజ్జీవ కూడిక" లేదా "కుటుంబ ఆశీర్వాద ఉపవాస ప్రార్థన కీర్తనలు 23"...',
              'e.g. "Youth Revival Fire", "Upavasa Prarthana", or "Sunday Worship Psalm 23"...',
            )}
            className="font-telugu-ui w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#102447] focus:outline-2 focus:outline-[#102447]/20 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-400 dark:focus:border-amber-400 dark:focus:outline-amber-400/25"
          />

          <VoiceMicButton
            onTranscript={handleVoiceTranscript}
            t={t}
            disabled={isGenerating}
          />
        </div>

        {/* 12 Quick Presets */}
        <div>
          <p className="font-telugu-ui mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-stone-600 dark:text-slate-300">
            <Sparkles
              className="h-3.5 w-3.5 text-amber-600 dark:text-amber-300"
              aria-hidden="true"
            />
            <span>{t('శీఘ్ర ఆలోచనలు (1-ట్యాప్)', 'Quick Event Ideas')}</span>
          </p>
          <div
            role="group"
            aria-label={t('శీఘ్ర ఆలోచనలు', 'Quick Event Ideas')}
            className="flex flex-wrap gap-1.5"
          >
            {CONCEPT_QUICK_PRESETS.map((preset) => {
              const selected =
                conceptText.trim().toLowerCase() === preset.conceptText.trim().toLowerCase();
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={selected}
                  disabled={isGenerating}
                  onClick={() =>
                    handlePresetSelect(preset.conceptText, preset.suggestedFormatId)
                  }
                  className={`font-telugu-ui min-h-[44px] rounded-xl border px-3 py-1.5 text-left text-xs font-semibold transition ${
                    selected
                      ? 'border-[#102447] bg-[#102447] text-white shadow-xs dark:border-amber-400 dark:bg-[#1e3a6e] dark:text-white'
                      : 'border-stone-200 bg-stone-50 text-stone-800 hover:border-amber-400 hover:bg-amber-50 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:border-amber-400 dark:hover:bg-slate-800'
                  }`}
                >
                  <span>{uiLang === 'en' ? preset.labelEn : preset.labelTe}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Format Pills */}
        <div>
          <p className="font-telugu-ui mb-2 text-xs font-bold uppercase tracking-wide text-stone-600 dark:text-slate-300">
            {t('పోస్టర్ పరిమాణం', 'Poster Size / Format')}
          </p>
          <div
            role="group"
            aria-label={t('పోస్టర్ పరిమాణం ఎంపిక', 'Concept output format')}
            className={
              compact
                ? 'grid grid-cols-1 gap-2'
                : 'grid grid-cols-1 gap-2 sm:grid-cols-3'
            }
          >
            {EXPORT_FORMAT_LIST.map((fmt) => {
              const active = formatId === fmt.id;
              return (
                <button
                  key={fmt.id}
                  type="button"
                  aria-pressed={active}
                  disabled={isGenerating}
                  onClick={() => setFormatId(fmt.id)}
                  className={`font-telugu-ui flex min-h-[48px] flex-col items-start justify-center rounded-xl border px-3 py-1.5 text-left transition ${
                    active
                      ? 'border-[#102447] bg-[#102447] text-white shadow-xs dark:border-amber-400 dark:bg-[#1e3a6e] dark:text-white'
                      : 'border-stone-200 bg-stone-50 text-stone-800 hover:bg-white dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className="text-xs font-bold">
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
        </div>

        {/* Options Checkboxes */}
        <div
          className={
            compact ? 'grid grid-cols-1 gap-2' : 'grid grid-cols-1 gap-2 sm:grid-cols-2'
          }
        >
          <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-medium text-stone-800 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
            <input
              type="checkbox"
              checked={fetchOnlineBackdrop}
              disabled={isGenerating}
              onChange={(e) => setFetchOnlineBackdrop(e.target.checked)}
              className="h-4 w-4 shrink-0 rounded border-stone-300 accent-[#102447] dark:border-slate-600 dark:accent-amber-400"
            />
            <span className="font-telugu-ui">
              {t(
                'సందర్భానికి తగిన ఫోటో జోడించు',
                'Include a matching background photo',
              )}
            </span>
          </label>

          <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-medium text-stone-800 dark:border-slate-700 dark:bg-slate-800/70 dark:text-slate-200">
            <input
              type="checkbox"
              checked={includeEnglishVerse}
              disabled={isGenerating}
              onChange={(e) => setIncludeEnglishVerse(e.target.checked)}
              className="h-4 w-4 shrink-0 rounded border-stone-300 accent-[#102447] dark:border-slate-600 dark:accent-amber-400"
            />
            <span className="font-telugu-ui">
              {t('ఆంగ్ల బైబిల్ వాక్యం కూడా చేర్చు', 'Include English Bible verse')}
            </span>
          </label>
        </div>
      </div>

      {/* Footer */}
      <div
        className={
          compact
            ? 'flex flex-wrap items-center justify-end gap-2 pt-1'
            : 'flex flex-wrap items-center justify-end gap-2 border-t border-stone-200 bg-stone-50 px-4 py-3 sm:px-5 dark:border-slate-700 dark:bg-slate-950/90'
        }
      >
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="font-telugu-ui min-h-[44px] rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 transition hover:bg-stone-100 sm:text-sm dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700"
          >
            {t('రద్దు చేయి', 'Cancel')}
          </button>
        )}
        <button
          type="submit"
          disabled={!conceptText.trim() || isGenerating}
          className={`font-telugu-ui inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#102447] px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#19376d] disabled:cursor-not-allowed disabled:opacity-55 sm:text-sm dark:bg-amber-400 dark:text-[#102447] dark:hover:bg-amber-300 ${
            compact ? 'w-full' : ''
          }`}
        >
          {isGenerating ? (
            <>
              <Loader2
                className="h-4 w-4 animate-spin text-amber-300 dark:text-[#102447]"
                aria-hidden="true"
              />
              <span>{t('డిజైన్లు తయారవుతున్నాయి...', 'Creating designs...')}</span>
            </>
          ) : (
            <>
              <Wand2
                className="h-4 w-4 text-amber-300 dark:text-[#102447]"
                aria-hidden="true"
              />
              <span>{t('పోస్టర్ A & B తయారుచేయి', 'Generate Poster A & B')}</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}

export interface ConceptToPosterModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentFormatId: ExportFormatId;
  brand: ChurchBrandProfile | null;
  uiLang: UiLanguage;
  isOnline: boolean;
  onApplyGenerated: (result: ConceptGenerationResult) => void;
  t: (te: string, en: string) => string;
}

export function ConceptToPosterModal({
  isOpen,
  onClose,
  currentFormatId,
  brand,
  uiLang,
  isOnline,
  onApplyGenerated,
  t,
}: ConceptToPosterModalProps) {
  if (!isOpen) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="concept-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4"
    >
      <div className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl dark:border dark:border-slate-700 dark:bg-slate-900">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 bg-[#102447] px-4 py-3 text-white sm:px-5 dark:border-slate-700 dark:bg-slate-950">
          <div className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-amber-300" aria-hidden="true" />
            <h2
              id="concept-modal-title"
              className="font-telugu-ui text-base font-bold sm:text-lg"
            >
              {t('త్వరిత ఆలోచనలు', 'Quick Ideas')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('మూసివేయి', 'Close Quick Ideas')}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-white/90 hover:bg-white/10"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <ConceptToPosterPanel
          currentFormatId={currentFormatId}
          brand={brand}
          uiLang={uiLang}
          isOnline={isOnline}
          onApplyGenerated={onApplyGenerated}
          onCancel={onClose}
          onAfterApply={onClose}
          isActive={isOpen}
          t={t}
        />
      </div>
    </div>
  );
}
