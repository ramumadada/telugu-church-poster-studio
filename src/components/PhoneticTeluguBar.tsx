import { useState } from 'react';
import { Keyboard, Sparkles, Wand2, ChevronDown, ChevronUp } from 'lucide-react';
import {
  applyTeluguCandidateToText,
  extractActiveRomanWord,
  useTeluguPhonetic,
} from '../hooks/useTeluguPhonetic';
import { insertTranscriptAtCaret } from '../lib/telugu';
import { VoiceMicButton } from './VoiceMicButton';

export interface ActiveTeluguFieldTarget {
  id: string;
  labelTe: string;
  labelEn: string;
  value: string;
  caretPos?: number | null;
  onApplyValue: (nextValue: string, nextCaretPos?: number) => void;
}

interface PhoneticTeluguBarProps {
  activeField: ActiveTeluguFieldTarget;
  onAfterInsert?: () => void;
  t: (te: string, en: string) => string;
}

export const QUICK_CHRISTIAN_PHRASES: readonly string[] = [
  'ఆదివారం ఆరాధన',
  'ఉపవాస ప్రార్థన',
  'దైవజనులు',
  'పరిశుద్ధాత్మ',
  'శుభాకాంక్షలు',
  'ప్రభువు నందు నిద్రించిన',
  'కుటుంబ సమేతంగా రండి',
  'హల్లెలూయా',
];

export function PhoneticTeluguBar({
  activeField,
  onAfterInsert,
  t,
}: PhoneticTeluguBarProps) {
  const [isOpen, setIsOpen] = useState(true);
  const [scratchInput, setScratchInput] = useState('');
  const [allowOnline, setAllowOnline] = useState(false);

  const inlineMatch = extractActiveRomanWord(activeField.value, activeField.caretPos);
  const scratchMatch = extractActiveRomanWord(scratchInput, scratchInput.length);

  // Prefer the inline Roman word in the currently focused Telugu field;
  // fall back to the dedicated phonetic quick-typer box.
  const activeQuery = inlineMatch?.word ?? scratchMatch?.word ?? '';
  const querySource: 'inline' | 'scratch' | 'none' = inlineMatch
    ? 'inline'
    : scratchMatch
      ? 'scratch'
      : 'none';

  const { candidates, convertPhrase } = useTeluguPhonetic(activeQuery, allowOnline);

  const handleSelectCandidate = (teluguCandidate: string) => {
    const clean = teluguCandidate.normalize('NFC');
    if (querySource === 'inline' && inlineMatch) {
      const { nextValue } = applyTeluguCandidateToText(
        activeField.value,
        inlineMatch.start,
        inlineMatch.end,
        clean,
      );
      activeField.onApplyValue(nextValue);
      onAfterInsert?.();
      return;
    }

    if (querySource === 'scratch' && scratchMatch) {
      const { nextValue: nextScratch } = applyTeluguCandidateToText(
        scratchInput,
        scratchMatch.start,
        scratchMatch.end,
        clean,
      );
      const separator =
        activeField.value && !/\s$/.test(activeField.value) ? ' ' : '';
      activeField.onApplyValue(`${activeField.value}${separator}${clean}`.normalize('NFC'));
      setScratchInput(nextScratch);
      onAfterInsert?.();
      return;
    }

    const separator =
      activeField.value && !/\s$/.test(activeField.value) ? ' ' : '';
    activeField.onApplyValue(`${activeField.value}${separator}${clean}`.normalize('NFC'));
    onAfterInsert?.();
  };

  const handleInsertQuickPhrase = (phrase: string) => {
    const clean = phrase.normalize('NFC');
    if (!activeField.value.trim()) {
      activeField.onApplyValue(clean);
      onAfterInsert?.();
      return;
    }
    const separator = /\s$/.test(activeField.value) ? '' : ' ';
    activeField.onApplyValue(`${activeField.value}${separator}${clean}`.normalize('NFC'));
    onAfterInsert?.();
  };

  const handleConvertWholePhrase = () => {
    if (scratchInput.trim()) {
      const convertedScratch = convertPhrase(scratchInput.trim());
      const separator =
        activeField.value && !/\s$/.test(activeField.value) ? ' ' : '';
      activeField.onApplyValue(
        `${activeField.value}${separator}${convertedScratch}`.normalize('NFC'),
      );
      setScratchInput('');
      onAfterInsert?.();
      return;
    }
    if (activeField.value.trim()) {
      activeField.onApplyValue(convertPhrase(activeField.value));
      onAfterInsert?.();
    }
  };

  const handleVoiceTranscript = (finalText: string) => {
    const { nextValue, nextCaretPos } = insertTranscriptAtCaret(
      activeField.value,
      finalText,
      activeField.caretPos ?? null,
    );
    activeField.onApplyValue(nextValue, nextCaretPos);
    onAfterInsert?.();
  };

  return (
    <div
      aria-label={t('తెలుగు ఫొనెటిక్ టైపింగ్ సహాయకం', 'Phonetic Telugu Typing Assistant')}
      className="rounded-xl border border-amber-300/90 bg-gradient-to-br from-amber-50/90 to-stone-50 p-2.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#102447] text-amber-300">
            <Keyboard className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-telugu-ui text-xs font-bold text-[#102447] sm:text-sm">
              {t('తెలుగు ఫొనెటిక్ టైపింగ్ బార్', 'Phonetic Telugu Typing Bar')}
            </p>
            <p className="font-telugu-ui truncate text-[11px] text-stone-600">
              {t('ప్రస్తుత బాక్స్:', 'Target:')}{' '}
              <strong className="text-stone-900">
                {t(activeField.labelTe, activeField.labelEn)}
              </strong>
            </p>
          </div>
        </div>

        <button
          type="button"
          aria-expanded={isOpen}
          onClick={() => setIsOpen((prev) => !prev)}
          className="font-telugu-ui inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-xs font-semibold text-stone-800 hover:bg-amber-50"
        >
          {isOpen ? (
            <>
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
              <span>{t('కుదించు', 'Hide')}</span>
            </>
          ) : (
            <>
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
              <span>{t('తెరువు', 'Show')}</span>
            </>
          )}
        </button>
      </div>

      {isOpen && (
        <div className="mt-3 space-y-2.5">
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={scratchInput}
              onChange={(e) => setScratchInput(e.target.value)}
              aria-label={t(
                'ఇంగ్లీష్‌లో టైప్ చేసి తెలుగులోకి మార్చండి',
                'Phonetic Telugu quick typer input',
              )}
              placeholder={t(
                'ఉదా: "aadivaram" లేదా "upavasa prarthana" అని టైప్ చేయండి...',
                'Type English e.g. "aadivaram" or "upavasa prarthana"...',
              )}
              className="font-telugu-ui min-h-[44px] flex-1 rounded-xl border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 placeholder:text-stone-400 focus:border-[#102447] focus:outline-2 focus:outline-[#102447]/20"
            />
            <button
              type="button"
              onClick={handleConvertWholePhrase}
              className="font-telugu-ui inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#102447] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#19376d] sm:text-sm"
            >
              <Wand2 className="h-4 w-4 text-amber-300" aria-hidden="true" />
              <span>{t('మొత్తం మార్చు', 'Convert Phrase')}</span>
            </button>
          </div>

          <div className="rounded-xl border border-amber-200/80 bg-white/75 p-2.5">
            <VoiceMicButton onTranscript={handleVoiceTranscript} t={t} />
          </div>

          {activeQuery && (
            <div className="rounded-lg border border-amber-200 bg-white p-2">
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-medium text-stone-600">
                  {t('సూచనలు', 'Suggestions for')}{' '}
                  <code className="rounded bg-stone-100 px-1.5 py-0.5 font-semibold text-[#102447]">
                    {activeQuery}
                  </code>
                </span>
                <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs text-stone-600">
                  <input
                    type="checkbox"
                    checked={allowOnline}
                    onChange={(e) => setAllowOnline(e.target.checked)}
                    className="h-4 w-4 rounded border-stone-300 accent-[#102447]"
                  />
                  <span className="font-telugu-ui">
                    {t('ఆన్‌లైన్ సూచనలు', 'Online assist')}
                  </span>
                </label>
              </div>

              <div
                role="listbox"
                aria-label={t('తెలుగు పద సూచనలు', 'Telugu transliteration candidates')}
                className="flex flex-wrap gap-1.5"
              >
                {candidates.length > 0 ? (
                  candidates.map((candidate) => (
                    <button
                      key={candidate}
                      type="button"
                      onClick={() => handleSelectCandidate(candidate)}
                      className="font-telugu-ui min-h-[44px] rounded-lg border border-[#102447]/20 bg-[#102447]/5 px-3 py-1.5 text-sm font-semibold text-[#102447] transition hover:bg-[#102447] hover:text-white"
                    >
                      {candidate}
                    </button>
                  ))
                ) : (
                  <span className="text-xs text-stone-500">
                    {t('సూచనలు లేవు', 'No suggestions found')}
                  </span>
                )}
              </div>
            </div>
          )}

          <div>
            <div className="mb-1 flex items-center gap-1 text-[11px] font-semibold text-stone-600">
              <Sparkles className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
              <span className="font-telugu-ui">
                {t('1-ట్యాప్ చర్చి పదాలు (నొక్కితే చేర్చబడును):', '1-Tap Church Phrases:')}
              </span>
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
              {QUICK_CHRISTIAN_PHRASES.map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => handleInsertQuickPhrase(phrase)}
                  className="font-telugu-ui min-h-[44px] shrink-0 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-800 transition hover:border-amber-400 hover:bg-amber-50"
                >
                  + {phrase}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
