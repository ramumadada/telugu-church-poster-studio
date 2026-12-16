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
  const [conceptText, setConceptText] = useState<string>('');
  const [caretPos, setCaretPos] = useState<number | null>(null);
  const [formatId, setFormatId] = useState<ExportFormatId>(currentFormatId);
  const [fetchOnlineBackdrop, setFetchOnlineBackdrop] = useState<boolean>(true);
  const [includeEnglishVerse, setIncludeEnglishVerse] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    if (!isOpen) {
      abortRef.current?.abort();
      abortRef.current = null;
      setIsGenerating(false);
      return;
    }
    setFormatId(currentFormatId);
    setErrorMsg(null);
  }, [isOpen, currentFormatId]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  if (!isOpen) {
    return null;
  }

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
      onClose();
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return;
      setErrorMsg(
        err instanceof Error
          ? err.message
          : t(
              'ఆలోచన నుండి పోస్టర్ తయారీలో సమస్య వచ్చింది. దయచేసి మళ్లీ ప్రయత్నించండి.',
              'Unable to generate posters from this concept right now. Please try again.',
            ),
      );
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="concept-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-0 sm:items-center sm:p-4"
    >
      <div className="flex max-h-[94vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl sm:rounded-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-200 bg-[#102447] px-4 py-3 text-white sm:px-5">
          <div className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-amber-300" aria-hidden="true" />
            <h2 id="concept-modal-title" className="font-telugu-ui text-base font-bold sm:text-lg">
              {t('ఆలోచన → పోస్టర్ స్టూడియో (ఉచిత APIs)', 'Concept → Poster Studio (Free APIs)')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('మూసివేయి', 'Close Concept to Poster Studio')}
            className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-white/90 hover:bg-white/10"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(e) => void handleGenerate(e)} className="flex flex-1 flex-col overflow-hidden">
          <div className="flex-1 space-y-4 overflow-y-auto p-4 sm:p-5">
            {/* Free API & Offline Summary */}
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50/75 px-3 py-2.5 text-xs text-amber-950">
              {isOnline ? (
                <Globe className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              ) : (
                <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" aria-hidden="true" />
              )}
              <p className="font-telugu-ui leading-relaxed">
                {isOnline
                  ? t(
                      'తెలుగు, తెంగ్లిష్ లేదా ఇంగ్లీష్‌లో మీ కూడిక ఆలోచన రాయండి లేదా మాట్లాడండి. ఉచిత MyMemory, Datamuse, Wikimedia/Picsum & 66-పుస్తకాల IRV బైబిల్ ద్వారా A & B పోస్టర్లు తయారవుతాయి.',
                      'Type or dictate any church concept in Telugu, Tenglish, or English. Generates Option A & B using zero-key MyMemory, Datamuse, Wikimedia/Picsum, and our local 66-book IRV Telugu + KJV Bible.',
                    )
                  : t(
                      'ఆఫ్‌లైన్ మోడ్: తెలుగు నియమాలు, 66-పుస్తకాల IRV బైబిల్ & ఆఫ్‌లైన్ సీనిక్ దృశ్యాలతో పోస్టర్లు తయారవుతాయి.',
                      'Offline Mode: Generating A & B posters locally with built-in Telugu rules, 66-book IRV Bible, and offline scenic backdrops.',
                    )}
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-800"
              >
                {errorMsg}
              </div>
            )}

            {/* Concept Textarea + Voice Mic */}
            <div className="space-y-2.5 rounded-2xl border border-stone-200 bg-stone-50/60 p-3.5">
              <label
                htmlFor="concept-prompt-input"
                className="font-telugu-ui block text-sm font-bold text-stone-900"
              >
                {t(
                  'మీ కూడిక ఆలోచన / ప్రసంగ అంశం (వాక్యం సూచనతో సహా రాయవచ్చు)',
                  'Your Poster Concept / Sermon Topic (Optional verse e.g. John 3:16)',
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
                  'ఉదా: "Youth Revival Fire" లేదా "కుటుంబ ఆశీర్వాద ఉపవాస ప్రార్థన కీర్తనలు 23"...',
                  'e.g. "Youth Revival Fire", "Upavasa Prarthana", or "Sunday Worship Psalm 23"...',
                )}
                className="font-telugu-ui w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#102447] focus:outline-2 focus:outline-[#102447]/20"
              />

              <VoiceMicButton
                onTranscript={handleVoiceTranscript}
                t={t}
                disabled={isGenerating}
              />
            </div>

            {/* 12 Quick Presets */}
            <div>
              <p className="font-telugu-ui mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-stone-600">
                <Sparkles className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                <span>{t('12 శీఘ్ర ఆలోచనలు (1-ట్యాప్)', '12 Quick Church Concepts')}</span>
              </p>
              <div
                role="group"
                aria-label={t('శీఘ్ర ఆలోచనలు', 'Concept Quick Presets')}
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
                          ? 'border-[#102447] bg-[#102447] text-white shadow-xs'
                          : 'border-stone-200 bg-stone-50 text-stone-800 hover:border-amber-400 hover:bg-amber-50'
                      }`}
                    >
                      <span>{uiLang === 'en' ? preset.labelEn : preset.labelTe}</span>
                      {uiLang === 'bilingual' && (
                        <span
                          className={`ml-1 text-[11px] font-normal ${
                            selected ? 'text-amber-200' : 'text-stone-500'
                          }`}
                        >
                          ({preset.labelEn})
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Format Pills */}
            <div>
              <p className="font-telugu-ui mb-2 text-xs font-bold uppercase tracking-wide text-stone-600">
                {t('పోస్టర్ పరిమాణం', 'Poster Size / Format')}
              </p>
              <div
                role="group"
                aria-label={t('పోస్టర్ పరిమాణం ఎంపిక', 'Concept output format')}
                className="grid grid-cols-1 gap-2 sm:grid-cols-3"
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
                          ? 'border-[#102447] bg-[#102447] text-white shadow-xs'
                          : 'border-stone-200 bg-stone-50 text-stone-800 hover:bg-white'
                      }`}
                    >
                      <span className="text-xs font-bold">
                        {uiLang === 'en' ? fmt.labelEn : fmt.labelTe}
                      </span>
                      <span
                        className={`text-[11px] ${
                          active ? 'text-amber-200' : 'text-stone-500'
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
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-medium text-stone-800">
                <input
                  type="checkbox"
                  checked={fetchOnlineBackdrop}
                  disabled={isGenerating}
                  onChange={(e) => setFetchOnlineBackdrop(e.target.checked)}
                  className="h-4 w-4 rounded border-stone-300 accent-[#102447]"
                />
                <span className="font-telugu-ui">
                  {t(
                    'అంశానికి తగిన ఉచిత ఫోటో తెచ్చు (Wikimedia / Picsum)',
                    'Fetch topic-matched free photo (Wikimedia / Picsum)',
                  )}
                </span>
              </label>

              <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs font-medium text-stone-800">
                <input
                  type="checkbox"
                  checked={includeEnglishVerse}
                  disabled={isGenerating}
                  onChange={(e) => setIncludeEnglishVerse(e.target.checked)}
                  className="h-4 w-4 rounded border-stone-300 accent-[#102447]"
                />
                <span className="font-telugu-ui">
                  {t(
                    'పోస్టర్‌లో ఆంగ్ల వాక్యం (KJV) కూడా చేర్చు',
                    'Include parallel English verse (KJV)',
                  )}
                </span>
              </label>
            </div>
          </div>

          {/* Footer */}
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-stone-200 bg-stone-50 px-4 py-3 sm:px-5">
            <button
              type="button"
              onClick={onClose}
              className="font-telugu-ui min-h-[44px] rounded-xl border border-stone-300 bg-white px-4 py-2 text-xs font-semibold text-stone-800 hover:bg-stone-100 sm:text-sm"
            >
              {t('రద్దు చేయి', 'Cancel')}
            </button>
            <button
              type="submit"
              disabled={!conceptText.trim() || isGenerating}
              className="font-telugu-ui inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#102447] px-5 py-2 text-xs font-bold text-white shadow-sm transition hover:bg-[#19376d] disabled:cursor-not-allowed disabled:opacity-55 sm:text-sm"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-amber-300" aria-hidden="true" />
                  <span>{t('పోస్టర్లు తయారవుతున్నాయి...', 'Generating Poster A & B...')}</span>
                </>
              ) : (
                <>
                  <Wand2 className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  <span>{t('పోస్టర్ A & B తయారుచేయి', 'Generate Poster A & B')}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
