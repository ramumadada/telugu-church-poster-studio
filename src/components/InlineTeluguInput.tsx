import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FocusEvent,
  type KeyboardEvent,
  type ReactNode,
  type SyntheticEvent,
} from 'react';
import { AlertCircle, Mic, MicOff, X } from 'lucide-react';
import {
  applyTeluguCandidateToText,
  extractActiveRomanWord,
  useTeluguPhonetic,
} from '../hooks/useTeluguPhonetic';
import { useVoiceTyping } from '../hooks/useVoiceTyping';
import { insertTranscriptAtCaret, transliterateWordOffline } from '../lib/telugu';

export interface InlineTeluguInputProps {
  id?: string;
  value: string;
  onChangeValue: (next: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  multiline?: boolean;
  rows?: number;
  className?: string;
  inputClassName?: string;
  allowClear?: boolean;
  clearAriaLabel?: string;
  onFocus?: () => void;
  onBlur?: () => void;
  enableVoice?: boolean;
  enablePhonetic?: boolean;
  t: (te: string, en: string) => string;
  extraRightAdornment?: ReactNode;
}

const ONLINE_DEBOUNCE_MS = 150;

export function InlineTeluguInput({
  id,
  value,
  onChangeValue,
  placeholder,
  ariaLabel,
  multiline = false,
  rows = 2,
  className = '',
  inputClassName = '',
  allowClear = false,
  clearAriaLabel,
  onFocus,
  onBlur,
  enableVoice = true,
  enablePhonetic = true,
  t,
  extraRightAdornment,
}: InlineTeluguInputProps) {
  const inputRef = useRef<HTMLInputElement | HTMLTextAreaElement | null>(null);
  const valueRef = useRef(value);
  const caretRef = useRef<number | null>(null);

  valueRef.current = value;

  const [isFocused, setIsFocused] = useState(false);
  const [caretPos, setCaretPos] = useState<number | null>(null);
  const [dismissedTokenKey, setDismissedTokenKey] = useState<string | null>(null);
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [loadingSeenFor, setLoadingSeenFor] = useState('');
  const [settledQuery, setSettledQuery] = useState('');

  const restoreCaret = (nextPos: number) => {
    window.requestAnimationFrame(() => {
      const el = inputRef.current;
      if (!el) return;
      el.focus({ preventScroll: true });
      try {
        el.setSelectionRange(nextPos, nextPos);
      } catch {
        // Ignore selection errors on unsupported input states
      }
    });
  };

  const handleVoiceTranscript = (finalText: string) => {
    const activeCaret =
      caretRef.current !== null && caretRef.current <= valueRef.current.length
        ? caretRef.current
        : null;
    const { nextValue, nextCaretPos } = insertTranscriptAtCaret(
      valueRef.current,
      finalText,
      activeCaret,
    );
    valueRef.current = nextValue;
    caretRef.current = nextCaretPos;
    setCaretPos(nextCaretPos);
    setDismissedTokenKey(null);
    onChangeValue(nextValue);
    restoreCaret(nextCaretPos);
  };

  const {
    status: voiceStatus,
    interimTranscript,
    error: voiceError,
    isSupported: isVoiceSupported,
    startListening,
    stopListening,
    clearError: clearVoiceError,
  } = useVoiceTyping({
    initialLanguage: 'te-IN',
    initialTransliterateEnToTe: true,
    onFinalTranscript: handleVoiceTranscript,
  });

  const isListening = voiceStatus === 'listening';

  const inlineMatch = useMemo(() => {
    if (!enablePhonetic || !isFocused) return null;
    return extractActiveRomanWord(value, caretPos);
  }, [enablePhonetic, isFocused, value, caretPos]);

  const activeLatinWord =
    inlineMatch && inlineMatch.word.length >= 2 ? inlineMatch.word : '';
  const tokenKey =
    inlineMatch && activeLatinWord
      ? `${inlineMatch.start}:${activeLatinWord}`
      : null;

  // Instant 0ms offline suggestions from the curated church dictionary & rules
  const offlineCandidates = useMemo(() => {
    if (!activeLatinWord) return [];
    return transliterateWordOffline(activeLatinWord);
  }, [activeLatinWord]);

  // Debounce silent online transliteration requests while focused
  useEffect(() => {
    if (!activeLatinWord) {
      setDebouncedQuery('');
      return;
    }
    const timer = window.setTimeout(() => {
      setDebouncedQuery(activeLatinWord);
    }, ONLINE_DEBOUNCE_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [activeLatinWord]);

  const { candidates: hookCandidates, isLoading } = useTeluguPhonetic(
    debouncedQuery,
    true,
  );

  // Guard against stale async candidates when active token changes rapidly
  useEffect(() => {
    if (!debouncedQuery) {
      setLoadingSeenFor('');
      setSettledQuery('');
      return;
    }
    if (isLoading) {
      setLoadingSeenFor(debouncedQuery);
      return;
    }
    if (loadingSeenFor === debouncedQuery) {
      setSettledQuery(debouncedQuery);
    }
  }, [debouncedQuery, isLoading, loadingSeenFor]);

  const candidates = useMemo(() => {
    if (!activeLatinWord) return [];
    if (
      debouncedQuery === activeLatinWord &&
      !isLoading &&
      settledQuery === activeLatinWord &&
      hookCandidates.length > 0
    ) {
      return hookCandidates;
    }
    return offlineCandidates;
  }, [
    activeLatinWord,
    debouncedQuery,
    isLoading,
    settledQuery,
    hookCandidates,
    offlineCandidates,
  ]);

  const showSuggestions = Boolean(
    enablePhonetic &&
      isFocused &&
      activeLatinWord.length >= 2 &&
      tokenKey !== null &&
      dismissedTokenKey !== tokenKey &&
      candidates.length > 0,
  );

  const syncCaret = (el: HTMLInputElement | HTMLTextAreaElement) => {
    const pos = el.selectionStart ?? el.value.length;
    caretRef.current = pos;
    setCaretPos(pos);
  };

  const handleFocusEvent = (
    e: FocusEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setIsFocused(true);
    setDismissedTokenKey(null);
    syncCaret(e.currentTarget);
    onFocus?.();
  };

  const handleBlurEvent = () => {
    setIsFocused(false);
    setDismissedTokenKey(null);
    onBlur?.();
  };

  const handleChangeEvent = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    const nextVal = e.currentTarget.value;
    valueRef.current = nextVal;
    onChangeValue(nextVal);
    syncCaret(e.currentTarget);
  };

  const handleSelectionEvent = (
    e: SyntheticEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    syncCaret(e.currentTarget);
  };

  const handleKeyDownEvent = (
    e: KeyboardEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    if (e.key === 'Escape' && showSuggestions && tokenKey) {
      e.preventDefault();
      e.stopPropagation();
      setDismissedTokenKey(tokenKey);
    }
  };

  const handleSelectCandidate = (candidate: string) => {
    if (!inlineMatch) return;
    const { nextValue, nextCaret } = applyTeluguCandidateToText(
      valueRef.current,
      inlineMatch.start,
      inlineMatch.end,
      candidate,
    );
    valueRef.current = nextValue;
    caretRef.current = nextCaret;
    setCaretPos(nextCaret);
    setDismissedTokenKey(null);
    onChangeValue(nextValue);
    restoreCaret(nextCaret);
  };

  const handleClear = () => {
    valueRef.current = '';
    caretRef.current = 0;
    setCaretPos(0);
    setDismissedTokenKey(null);
    onChangeValue('');
    restoreCaret(0);
  };

  const showClearBtn = Boolean(allowClear && value);
  const trailingCount =
    (showClearBtn ? 1 : 0) + (enableVoice ? 1 : 0) + (extraRightAdornment ? 1 : 0);
  const rightPaddingClass =
    trailingCount >= 3
      ? 'pr-28'
      : trailingCount === 2
        ? 'pr-20'
        : trailingCount === 1
          ? 'pr-11'
          : 'pr-3.5';

  const baseFieldClasses = [
    'font-telugu-ui w-full rounded-xl border border-stone-300 bg-white pl-3.5 py-2 text-sm leading-normal text-stone-900 placeholder:text-stone-400',
    'transition focus:border-[#102447] focus:outline-2 focus:outline-[#102447]/20',
    'dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400',
    'dark:focus:border-amber-400 dark:focus:outline-amber-400/20',
    multiline ? 'leading-relaxed' : 'min-h-[44px]',
    rightPaddingClass,
    inputClassName,
  ]
    .filter(Boolean)
    .join(' ');

  const micTooltip = voiceError
    ? t(voiceError.messageTe, voiceError.messageEn)
    : !isVoiceSupported
      ? t(
          'వాయిస్ టైపింగ్ కోసం Chrome లేదా Edge ఉపయోగించండి.',
          'Voice typing requires Chrome or Edge browser support.',
        )
      : isListening
        ? t('వాయిస్ టైపింగ్ ఆపు', 'Stop voice typing')
        : t('మాట్లాడి తెలుగులో టైప్ చేయి', 'Voice type in Telugu');

  const listboxId = id ? `${id}-suggestions` : undefined;

  return (
    <div className={`w-full ${className}`}>
      <div className="relative flex items-center">
        {multiline ? (
          <textarea
            ref={(node) => {
              inputRef.current = node;
            }}
            id={id}
            rows={rows}
            value={value}
            placeholder={placeholder}
            aria-label={ariaLabel}
            aria-autocomplete={enablePhonetic ? 'list' : undefined}
            aria-controls={showSuggestions ? listboxId : undefined}
            onFocus={handleFocusEvent}
            onBlur={handleBlurEvent}
            onChange={handleChangeEvent}
            onClick={handleSelectionEvent}
            onKeyUp={handleSelectionEvent}
            onSelect={handleSelectionEvent}
            onKeyDown={handleKeyDownEvent}
            className={baseFieldClasses}
          />
        ) : (
          <input
            ref={(node) => {
              inputRef.current = node;
            }}
            id={id}
            type="text"
            value={value}
            placeholder={placeholder}
            aria-label={ariaLabel}
            aria-autocomplete={enablePhonetic ? 'list' : undefined}
            aria-controls={showSuggestions ? listboxId : undefined}
            onFocus={handleFocusEvent}
            onBlur={handleBlurEvent}
            onChange={handleChangeEvent}
            onClick={handleSelectionEvent}
            onKeyUp={handleSelectionEvent}
            onSelect={handleSelectionEvent}
            onKeyDown={handleKeyDownEvent}
            className={baseFieldClasses}
          />
        )}

        {trailingCount > 0 && (
          <div
            className={`absolute right-1.5 flex items-center gap-0.5 ${
              multiline ? 'top-1.5' : 'top-1/2 -translate-y-1/2'
            }`}
          >
            {extraRightAdornment}

            {showClearBtn && (
              <button
                type="button"
                aria-label={clearAriaLabel ?? t('ఖాళీ చేయి', 'Clear text')}
                title={clearAriaLabel ?? t('ఖాళీ చేయి', 'Clear text')}
                onMouseDown={(e) => e.preventDefault()}
                onClick={handleClear}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-stone-400 transition hover:bg-stone-100 hover:text-stone-700 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#102447] dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-slate-100 dark:focus-visible:outline-amber-400"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}

            {enableVoice && (
              <button
                type="button"
                aria-label={
                  isListening
                    ? t('వాయిస్ టైపింగ్ ఆపు', 'Stop voice typing')
                    : t('వాయిస్ టైపింగ్', 'Voice typing')
                }
                aria-pressed={isListening}
                title={micTooltip}
                onClick={isListening ? stopListening : startListening}
                className={`relative inline-flex h-8 w-8 items-center justify-center rounded-lg transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#102447] dark:focus-visible:outline-amber-400 ${
                  isListening
                    ? 'bg-rose-600 text-white hover:bg-rose-700 dark:bg-rose-500 dark:hover:bg-rose-600'
                    : !isVoiceSupported || voiceError
                      ? 'text-stone-400 hover:bg-stone-100 hover:text-stone-600 dark:text-slate-500 dark:hover:bg-slate-700 dark:hover:text-slate-300'
                      : 'text-[#102447] hover:bg-amber-50 hover:text-amber-700 dark:text-amber-300 dark:hover:bg-slate-700 dark:hover:text-amber-200'
                }`}
              >
                {isListening ? (
                  <>
                    <span
                      className="absolute -top-0.5 -right-0.5 flex h-2.5 w-2.5"
                      aria-hidden="true"
                    >
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-85" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-500 ring-1 ring-white dark:ring-slate-800" />
                    </span>
                    <MicOff className="h-4 w-4" aria-hidden="true" />
                  </>
                ) : (
                  <Mic className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Inline Phonetic Telugu Suggestion Strip */}
      {showSuggestions && (
        <div
          id={listboxId}
          role="listbox"
          aria-label={t('తెలుగు సూచనలు', 'Telugu suggestions')}
          className="mt-1.5 flex flex-wrap items-center gap-1.5 rounded-lg border border-amber-200/90 bg-amber-50/80 px-2 py-1.5 shadow-xs dark:border-slate-600 dark:bg-slate-800/95"
        >
          <span
            aria-hidden="true"
            className="shrink-0 rounded bg-white/90 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-stone-600 ring-1 ring-amber-200/80 dark:bg-slate-700 dark:text-slate-100 dark:ring-slate-600"
          >
            {activeLatinWord}
          </span>
          {candidates.map((candidate, idx) => (
            <button
              key={candidate}
              type="button"
              role="option"
              aria-selected={idx === 0}
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => handleSelectCandidate(candidate)}
              className={`font-telugu-ui shrink-0 rounded-md border px-2.5 py-1 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#102447] dark:focus-visible:outline-amber-400 ${
                idx === 0
                  ? 'border-[#102447]/30 bg-[#102447] text-white hover:bg-[#19376d] dark:border-amber-400/60 dark:bg-amber-400 dark:text-slate-950 dark:hover:bg-amber-300'
                  : 'border-stone-200 bg-white text-stone-800 hover:border-[#102447] hover:bg-[#102447]/5 hover:text-[#102447] dark:border-slate-600 dark:bg-slate-900 dark:text-slate-100 dark:hover:border-amber-400 dark:hover:bg-slate-700 dark:hover:text-amber-200'
              }`}
            >
              {candidate}
            </button>
          ))}
        </div>
      )}

      {/* Live Inline Voice Listening Pill */}
      {enableVoice && isListening && (
        <div
          role="status"
          aria-live="polite"
          className="mt-1.5 flex flex-wrap items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-900 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200"
        >
          <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-500 opacity-75" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-600 dark:bg-rose-400" />
          </span>
          <span className="font-telugu-ui font-semibold">
            {t('వింటున్నాము... మాట్లాడండి', 'Listening... Speak Telugu')}
          </span>
          {interimTranscript && (
            <span className="font-telugu-ui rounded bg-white/90 px-1.5 py-0.5 font-medium text-stone-900 dark:bg-slate-800 dark:text-slate-100">
              “{interimTranscript}”
            </span>
          )}
        </div>
      )}

      {/* Concise Inline Voice Error Tooltip */}
      {enableVoice && voiceError && (
        <div
          role="alert"
          className="mt-1.5 flex items-start justify-between gap-2 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-900 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200"
        >
          <div className="flex items-start gap-1.5">
            <AlertCircle
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-700 dark:text-rose-400"
              aria-hidden="true"
            />
            <span className="font-telugu-ui leading-snug">
              {t(voiceError.messageTe, voiceError.messageEn)}
            </span>
          </div>
          <button
            type="button"
            onClick={clearVoiceError}
            aria-label={t('సందేశం మూసివేయి', 'Dismiss voice error')}
            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded text-rose-700 hover:bg-rose-100 dark:text-rose-300 dark:hover:bg-rose-900/60"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
