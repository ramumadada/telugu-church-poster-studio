import { AlertCircle, Mic, MicOff, X } from 'lucide-react';
import { useVoiceTyping } from '../hooks/useVoiceTyping';
import type { VoiceLanguageCode } from '../lib/telugu';

export interface VoiceMicButtonProps {
  onTranscript: (finalText: string) => void;
  t: (te: string, en: string) => string;
  initialLanguage?: VoiceLanguageCode;
  disabled?: boolean;
  className?: string;
}

export function VoiceMicButton({
  onTranscript,
  t,
  initialLanguage = 'te-IN',
  disabled = false,
  className = '',
}: VoiceMicButtonProps) {
  const {
    status,
    language,
    setLanguage,
    transliterateEnToTe,
    setTransliterateEnToTe,
    interimTranscript,
    error,
    isSupported,
    startListening,
    stopListening,
    clearError,
  } = useVoiceTyping({
    initialLanguage,
    initialTransliterateEnToTe: true,
    onFinalTranscript: onTranscript,
  });

  const isListening = status === 'listening';

  return (
    <div className={`space-y-2 ${className}`}>
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          disabled={disabled}
          aria-pressed={isListening}
          onClick={isListening ? stopListening : startListening}
          className={`font-telugu-ui inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold shadow-xs transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#102447] disabled:cursor-not-allowed disabled:opacity-50 sm:text-sm ${
            isListening
              ? 'bg-rose-600 text-white hover:bg-rose-700'
              : 'border border-[#102447] bg-white text-[#102447] hover:bg-[#102447]/5'
          }`}
        >
          {isListening ? (
            <>
              <span className="relative flex h-2.5 w-2.5" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-white opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-white" />
              </span>
              <MicOff className="h-4 w-4" aria-hidden="true" />
              <span>{t('వాయిస్ ఆపు', 'Stop Voice')}</span>
            </>
          ) : (
            <>
              <Mic className="h-4 w-4 text-amber-600" aria-hidden="true" />
              <span>{t('మాట్లాడి టైప్ చేయి', 'Start Voice Typing')}</span>
            </>
          )}
        </button>

        {/* Language Pill Selector */}
        <div
          role="group"
          aria-label={t('వాయిస్ భాష ఎంపిక', 'Voice typing language')}
          className="inline-flex rounded-xl border border-stone-200 bg-white p-0.5"
        >
          <button
            type="button"
            disabled={disabled}
            aria-pressed={language === 'te-IN'}
            onClick={() => setLanguage('te-IN')}
            className={`font-telugu-ui min-h-[44px] rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              language === 'te-IN'
                ? 'bg-[#102447] text-white'
                : 'text-stone-700 hover:bg-stone-100'
            }`}
          >
            te-IN (తెలుగు)
          </button>
          <button
            type="button"
            disabled={disabled}
            aria-pressed={language === 'en-IN'}
            onClick={() => setLanguage('en-IN')}
            className={`font-telugu-ui min-h-[44px] rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
              language === 'en-IN'
                ? 'bg-[#102447] text-white'
                : 'text-stone-700 hover:bg-stone-100'
            }`}
          >
            en-IN (EN-&gt;తె)
          </button>
        </div>

        {language === 'en-IN' && (
          <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700">
            <input
              type="checkbox"
              checked={transliterateEnToTe}
              onChange={(e) => setTransliterateEnToTe(e.target.checked)}
              className="h-4 w-4 rounded border-stone-300 accent-[#102447]"
            />
            <span className="font-telugu-ui">
              {t('తెలుగులోకి మార్చు', 'Convert EN to తెలుగు')}
            </span>
          </label>
        )}
      </div>

      {/* Live Listening & Interim Transcript Preview Pill */}
      {isListening && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-950"
        >
          <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-500 opacity-75" />
            <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-rose-600" />
          </span>
          <span className="font-telugu-ui font-bold">
            {t('వింటున్నాము... మాట్లాడండి', 'Listening... Speak now')}
          </span>
          {interimTranscript && (
            <span className="font-telugu-ui rounded-full border border-rose-200 bg-white px-2.5 py-0.5 font-medium text-stone-900">
              “{interimTranscript}”
            </span>
          )}
        </div>
      )}

      {/* Subtle support hint when Web Speech API is unavailable and no error has fired yet */}
      {!isSupported && !error && (
        <p className="font-telugu-ui text-[11px] text-stone-500">
          {t(
            'వాయిస్ టైపింగ్ కోసం Android Chrome లేదా Desktop Chrome/Edge ఉపయోగించండి.',
            'Voice typing requires Chrome or Edge browser support.',
          )}
        </p>
      )}

      {/* Friendly Bilingual Error Alert */}
      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900"
        >
          <div className="flex items-start gap-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" aria-hidden="true" />
            <span className="font-telugu-ui leading-relaxed">
              {t(error.messageTe, error.messageEn)}
            </span>
          </div>
          <button
            type="button"
            onClick={clearError}
            aria-label={t('సందేశం మూసివేయి', 'Dismiss voice error')}
            className="inline-flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-lg text-rose-700 hover:bg-rose-100"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
