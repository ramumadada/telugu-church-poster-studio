/**
 * Telugu & Tenglish Web Speech API voice typing utilities.
 * Provides browser support detection, transcript cleanup/polishing,
 * caret-safe insertion, bilingual error mapping, and controllable sessions.
 */

import { transliteratePhraseOffline } from './transliterate';
import { normalizeTeluguNFC } from './unicode';

export type VoiceLanguageCode = 'te-IN' | 'en-IN';
export type VoiceTypingStatus = 'idle' | 'listening' | 'error' | 'unsupported';

export interface SpeechRecognitionAlternativeLike {
  readonly transcript: string;
  readonly confidence?: number;
}

export interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
  item?(index: number): SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionResultListLike {
  readonly length: number;
  [index: number]: SpeechRecognitionResultLike;
  item?(index: number): SpeechRecognitionResultLike;
}

export interface SpeechRecognitionEventLike {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

export interface SpeechRecognitionErrorEventLike {
  readonly error: string;
  readonly message?: string;
}

export interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  maxAlternatives?: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

export type SpeechRecognitionConstructorLike = new () => SpeechRecognitionLike;

export interface BilingualSpeechError {
  readonly code: string;
  readonly messageTe: string;
  readonly messageEn: string;
}

export interface CleanVoiceTranscriptOptions {
  readonly transliterateEnToTe?: boolean;
}

export interface CaretInsertResult {
  readonly nextValue: string;
  readonly nextCaretPos: number;
}

export interface VoiceSessionOptions {
  readonly lang: VoiceLanguageCode;
  readonly continuous?: boolean;
  readonly interimResults?: boolean;
  readonly transliterateEnToTe?: boolean;
  readonly onStatusChange?: (status: VoiceTypingStatus) => void;
  readonly onInterim?: (transcript: string) => void;
  readonly onFinal?: (transcript: string) => void;
  readonly onError?: (error: BilingualSpeechError) => void;
  readonly onEnd?: () => void;
}

export interface VoiceSession {
  readonly status: VoiceTypingStatus;
  start(): void;
  stop(): void;
  abort(): void;
}

interface SpeechRecognitionWindow {
  SpeechRecognition?: unknown;
  webkitSpeechRecognition?: unknown;
}

/**
 * Light Telugu Christian & liturgical STT normalization fixes for common
 * speech-recognition spacing splits and orthographic variations.
 */
const TELUGU_STT_POLISH_RULES: readonly [RegExp, string][] = [
  [/ఆది\s+వారం/g, 'ఆదివారం'],
  [/పుట్టిన\s+రోజు/g, 'పుట్టినరోజు'],
  [/శుభ\s+వార్త/g, 'శుభవార్త'],
  [/సు\s+వార్త/g, 'సువార్త'],
  [/దైవ\s+జనులు/g, 'దైవజనులు'],
  [/పరిశుద్ద/g, 'పరిశుద్ధ'],
  [/పరిశుద్ధ\s+ఆత్మ/g, 'పరిశుద్ధాత్మ'],
  [/ప్రార్ధన/g, 'ప్రార్థన'],
  [/మధ్యహ్నం/g, 'మధ్యాహ్నం'],
  [/ఆశీర్వాదించు/g, 'ఆశీర్వదించు'],
  [/ఆమేన్/g, 'ఆమెన్'],
  [/క్రిస్తు/g, 'క్రీస్తు'],
  [/హల్లె\s+లూయా?/g, 'హల్లెలూయా'],
  [/జ్ఞాప\s+కార్థం/g, 'జ్ఞాపకార్థం'],
  [/వార్షికో\s+త్సవం/g, 'వార్షికోత్సవం'],
  [/పాఠ\s+శాల/g, 'పాఠశాల'],
];

const NO_SPACE_BEFORE_PUNCT_RE = /^[,.!?;:)\]}"'”’]/;
const NO_SPACE_AFTER_OPEN_RE = /[(\[{"'“‘]$/;

const SPEECH_ERROR_MESSAGES: Readonly<Record<string, Omit<BilingualSpeechError, 'code'>>> = {
  'not-allowed': {
    messageTe: 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. దయచేసి బ్రౌజర్ సెట్టింగ్స్‌లో మైక్రోఫోన్ అనుమతిని ఇవ్వండి.',
    messageEn:
      'Microphone permission was denied. Please allow microphone access in your browser settings.',
  },
  'service-not-allowed': {
    messageTe: 'ఈ బ్రౌజర్ లేదా పరికరంలో వాయిస్ టైపింగ్ సేవకు అనుమతి లేదు.',
    messageEn: 'Speech recognition service is not permitted on this browser or device.',
  },
  'no-speech': {
    messageTe: 'మాటలు వినిపించలేదు. దయచేసి మైక్రోఫోన్ దగ్గర స్పష్టంగా మాట్లాడి మళ్లీ ప్రయత్నించండి.',
    messageEn: 'No speech was detected. Please speak clearly near the microphone and try again.',
  },
  'audio-capture': {
    messageTe: 'మైక్రోఫోన్ కనుగొనబడలేదు. దయచేసి మీ మైక్రోఫోన్ కనెక్షన్‌ను తనిఖీ చేయండి.',
    messageEn: 'No working microphone was detected. Please check your microphone connection.',
  },
  network: {
    messageTe: 'వాయిస్ టైపింగ్ కోసం ఇంటర్నెట్ కనెక్షన్ అవసరం. దయచేసి నెట్‌వర్క్ తనిఖీ చేసి మళ్లీ ప్రయత్నించండి.',
    messageEn:
      'An internet connection is required for speech recognition. Please check your network and try again.',
  },
  aborted: {
    messageTe: 'వాయిస్ టైపింగ్ నిలిపివేయబడింది.',
    messageEn: 'Voice typing was stopped.',
  },
  unsupported: {
    messageTe: 'ఈ బ్రౌజర్ వాయిస్ టైపింగ్‌కు మద్దతు ఇవ్వదు. దయచేసి Chrome లేదా Edge ఉపయోగించండి.',
    messageEn: 'Voice typing is not supported in this browser. Please use Chrome or Edge.',
  },
};

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructorLike | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as SpeechRecognitionWindow;
  const candidate = win.SpeechRecognition || win.webkitSpeechRecognition;
  return typeof candidate === 'function'
    ? (candidate as SpeechRecognitionConstructorLike)
    : null;
}

/**
 * Checks whether the Web Speech API (`SpeechRecognition` or `webkitSpeechRecognition`)
 * is available in the current browser environment.
 */
export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionConstructor() !== null;
}

function normalizePunctuationAndSpacing(text: string): string {
  return text
    .replace(/\r\n?/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/ *\n */g, '\n')
    .replace(/\s+([,.!?;])/g, '$1')
    .replace(/([A-Za-z\u0C00-\u0C7F])\s+:/g, '$1:')
    .replace(/([,!?;])(?=[A-Za-z\u0C00-\u0C7F])/g, '$1 ')
    .replace(/([A-Za-z\u0C00-\u0C7F]),(?=\d)/g, '$1, ')
    .replace(/\.([\u0C00-\u0C7F])/g, '. $1')
    .trim();
}

function polishTeluguChurchTranscript(text: string): string {
  let polished = text;
  for (const [pattern, replacement] of TELUGU_STT_POLISH_RULES) {
    polished = polished.replace(pattern, replacement);
  }
  // Normalize clock-time meridiem markers like `9:30 am` -> `9:30 AM`
  polished = polished.replace(
    /\b(\d{1,2}(?::\d{2})?)\s*(a\.?m\.?|p\.?m\.?)(?![A-Za-z0-9])/gi,
    (_match, timePart: string, meridiem: string) => {
      const normalizedMeridiem = meridiem.replace(/\./g, '').toUpperCase();
      return `${timePart} ${normalizedMeridiem}`;
    }
  );
  return polished;
}

/**
 * Cleans raw Web Speech API output: normalizes whitespace & punctuation spacing,
 * preserves ZWJ/ZWNJ via `normalizeTeluguNFC`, optionally transliterates Tenglish
 * (`en-IN`) phrases to Telugu, and applies light Telugu church STT polish.
 */
export function cleanVoiceTranscript(
  rawText: string,
  language: VoiceLanguageCode,
  options?: CleanVoiceTranscriptOptions
): string {
  if (!rawText) return '';

  let cleaned = normalizePunctuationAndSpacing(normalizeTeluguNFC(rawText));
  if (!cleaned) return '';

  if (language === 'en-IN' && options?.transliterateEnToTe) {
    cleaned = polishTeluguChurchTranscript(cleaned);
    cleaned = transliteratePhraseOffline(cleaned);
  }

  cleaned = polishTeluguChurchTranscript(cleaned);
  cleaned = normalizePunctuationAndSpacing(cleaned);
  return normalizeTeluguNFC(cleaned);
}

/**
 * Inserts `dictatedText` into `currentValue` at `caretPos` (or at the end when `null`)
 * with smart single-space padding so adjacent words remain separated cleanly.
 */
export function insertTranscriptAtCaret(
  currentValue: string,
  dictatedText: string,
  caretPos: number | null
): CaretInsertResult {
  const safeCaret =
    caretPos === null || Number.isNaN(caretPos)
      ? currentValue.length
      : Math.max(0, Math.min(Math.trunc(caretPos), currentValue.length));

  const before = normalizeTeluguNFC(currentValue.slice(0, safeCaret));
  const after = normalizeTeluguNFC(currentValue.slice(safeCaret));
  const insert = normalizeTeluguNFC(dictatedText).trim();

  if (!insert) {
    return {
      nextValue: normalizeTeluguNFC(before + after),
      nextCaretPos: before.length,
    };
  }

  const insertStartsWithPunct = NO_SPACE_BEFORE_PUNCT_RE.test(insert);
  const needsLeadingSpace =
    before.length > 0 &&
    !/\s$/.test(before) &&
    !NO_SPACE_AFTER_OPEN_RE.test(before) &&
    !insertStartsWithPunct;

  const needsTrailingSpace =
    after.length > 0 &&
    !/^\s/.test(after) &&
    !NO_SPACE_BEFORE_PUNCT_RE.test(after);

  const leadingSpace = needsLeadingSpace ? ' ' : '';
  const trailingSpace = needsTrailingSpace ? ' ' : '';

  const committedPrefix = normalizeTeluguNFC(`${before}${leadingSpace}${insert}`);
  const nextValue = normalizeTeluguNFC(`${committedPrefix}${trailingSpace}${after}`);

  return {
    nextValue,
    nextCaretPos: committedPrefix.length,
  };
}

/**
 * Maps Web Speech API error codes into friendly bilingual Telugu & English messages.
 */
export function mapSpeechErrorToBilingualMessage(errorCode: string): BilingualSpeechError {
  const normalizedCode = errorCode.trim() || 'unknown';
  const match = SPEECH_ERROR_MESSAGES[normalizedCode];
  if (match) {
    return {
      code: normalizedCode,
      messageTe: normalizeTeluguNFC(match.messageTe),
      messageEn: match.messageEn,
    };
  }

  return {
    code: normalizedCode,
    messageTe: normalizeTeluguNFC(
      'వాయిస్ టైపింగ్‌లో ఊహించని లోపం జరిగింది. దయచేసి మళ్లీ ప్రయత్నించండి లేదా టైప్ చేయండి.'
    ),
    messageEn: 'Voice typing encountered an unexpected error. Please try again or type manually.',
  };
}

function extractResultTranscripts(event: SpeechRecognitionEventLike): {
  interimRaw: string;
  finalRaw: string;
} {
  const results = event.results;
  const startIndex = Math.max(0, event.resultIndex ?? 0);
  const interimParts: string[] = [];
  const finalParts: string[] = [];

  for (let i = startIndex; i < results.length; i += 1) {
    const result = results[i] ?? results.item?.(i);
    if (!result || result.length === 0) continue;

    const primaryAlt = result[0] ?? result.item?.(0);
    const transcript = primaryAlt?.transcript ?? '';
    if (!transcript) continue;

    if (result.isFinal) {
      finalParts.push(transcript);
    } else {
      interimParts.push(transcript);
    }
  }

  return {
    interimRaw: interimParts.join(' '),
    finalRaw: finalParts.join(' '),
  };
}

/**
 * Creates a controllable wrapper around Web Speech API `SpeechRecognition` for
 * Telugu (`te-IN`) and Tenglish (`en-IN`) live dictation.
 */
export function createVoiceSession(options: VoiceSessionOptions): VoiceSession {
  const RecognitionCtor = getSpeechRecognitionConstructor();
  let currentStatus: VoiceTypingStatus = RecognitionCtor ? 'idle' : 'unsupported';
  let recognition: SpeechRecognitionLike | null = null;

  const setStatus = (nextStatus: VoiceTypingStatus) => {
    if (currentStatus === nextStatus) return;
    currentStatus = nextStatus;
    options.onStatusChange?.(nextStatus);
  };

  const ensureRecognition = (): SpeechRecognitionLike | null => {
    if (!RecognitionCtor) return null;
    if (recognition) return recognition;

    const instance = new RecognitionCtor();
    instance.lang = options.lang;
    instance.interimResults = options.interimResults ?? true;
    instance.continuous = options.continuous ?? false;

    instance.onstart = () => {
      setStatus('listening');
    };

    instance.onresult = (event: SpeechRecognitionEventLike) => {
      const { interimRaw, finalRaw } = extractResultTranscripts(event);
      const cleanOpts: CleanVoiceTranscriptOptions = {
        transliterateEnToTe: options.transliterateEnToTe,
      };

      if (finalRaw) {
        const cleanedFinal = cleanVoiceTranscript(finalRaw, options.lang, cleanOpts);
        if (cleanedFinal) {
          options.onFinal?.(cleanedFinal);
        }
      }

      if (interimRaw) {
        const cleanedInterim = cleanVoiceTranscript(interimRaw, options.lang, cleanOpts);
        if (cleanedInterim) {
          options.onInterim?.(cleanedInterim);
        }
      }
    };

    instance.onerror = (event: SpeechRecognitionErrorEventLike) => {
      const mapped = mapSpeechErrorToBilingualMessage(event?.error ?? 'unknown');
      setStatus('error');
      options.onError?.(mapped);
    };

    instance.onend = () => {
      if (currentStatus === 'listening') {
        setStatus('idle');
      }
      options.onEnd?.();
    };

    recognition = instance;
    return recognition;
  };

  return {
    get status(): VoiceTypingStatus {
      return currentStatus;
    },

    start(): void {
      const instance = ensureRecognition();
      if (!instance) {
        setStatus('unsupported');
        options.onError?.(mapSpeechErrorToBilingualMessage('unsupported'));
        return;
      }

      if (currentStatus === 'listening') {
        return;
      }

      instance.lang = options.lang;
      instance.interimResults = options.interimResults ?? true;
      instance.continuous = options.continuous ?? false;

      try {
        setStatus('listening');
        instance.start();
      } catch {
        setStatus('error');
        options.onError?.(mapSpeechErrorToBilingualMessage('audio-capture'));
      }
    },

    stop(): void {
      if (!recognition || currentStatus !== 'listening') return;
      try {
        recognition.stop();
      } catch {
        setStatus('idle');
      }
    },

    abort(): void {
      if (!recognition || currentStatus !== 'listening') return;
      try {
        recognition.onstart = null;
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        recognition.abort();
      } catch {
        // Ignore abort errors during teardown
      } finally {
        recognition = null;
        setStatus('idle');
      }
    },
  };
}
