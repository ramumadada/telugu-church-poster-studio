import { useCallback, useEffect, useRef, useState } from 'react';
import {
  cleanVoiceTranscript,
  createVoiceSession,
  isSpeechRecognitionSupported,
  mapSpeechErrorToBilingualMessage,
  type BilingualSpeechError,
  type VoiceLanguageCode,
  type VoiceSession,
  type VoiceTypingStatus,
} from '../lib/telugu';

export interface UseVoiceTypingOptions {
  initialLanguage?: VoiceLanguageCode;
  initialTransliterateEnToTe?: boolean;
  continuous?: boolean;
  interimResults?: boolean;
  onFinalTranscript?: (transcript: string) => void;
}

export interface UseVoiceTypingResult {
  status: VoiceTypingStatus;
  language: VoiceLanguageCode;
  setLanguage: (lang: VoiceLanguageCode) => void;
  transliterateEnToTe: boolean;
  setTransliterateEnToTe: (enabled: boolean) => void;
  interimTranscript: string;
  error: BilingualSpeechError | null;
  isSupported: boolean;
  startListening: () => void;
  stopListening: () => void;
  clearError: () => void;
}

/**
 * React hook wrapping Web Speech API voice recognition for Telugu (`te-IN`)
 * and Tenglish (`en-IN`) dictation with clean unmount abort handling.
 */
export function useVoiceTyping(
  options?: UseVoiceTypingOptions,
): UseVoiceTypingResult {
  const [isSupported, setIsSupported] = useState<boolean>(() =>
    isSpeechRecognitionSupported(),
  );
  const [language, setLanguageState] = useState<VoiceLanguageCode>(
    options?.initialLanguage ?? 'te-IN',
  );
  const [transliterateEnToTe, setTransliterateEnToTeState] = useState<boolean>(
    options?.initialTransliterateEnToTe ?? true,
  );
  const [status, setStatus] = useState<VoiceTypingStatus>(() =>
    isSpeechRecognitionSupported() ? 'idle' : 'unsupported',
  );
  const [interimTranscript, setInterimTranscript] = useState<string>('');
  const [error, setError] = useState<BilingualSpeechError | null>(null);

  const sessionRef = useRef<VoiceSession | null>(null);
  const isUnmountedRef = useRef<boolean>(false);
  const onFinalRef = useRef<((transcript: string) => void) | undefined>(
    options?.onFinalTranscript,
  );
  onFinalRef.current = options?.onFinalTranscript;

  const continuous = options?.continuous ?? false;
  const interimResults = options?.interimResults ?? true;

  useEffect(() => {
    isUnmountedRef.current = false;
    return () => {
      isUnmountedRef.current = true;
      sessionRef.current?.abort();
      sessionRef.current = null;
    };
  }, []);

  const abortActiveSession = useCallback(() => {
    if (sessionRef.current) {
      sessionRef.current.abort();
      sessionRef.current = null;
    }
    if (!isUnmountedRef.current) {
      setInterimTranscript('');
    }
  }, []);

  const setLanguage = useCallback(
    (nextLang: VoiceLanguageCode) => {
      if (nextLang === language) return;
      abortActiveSession();
      setLanguageState(nextLang);
      setError(null);
      setStatus(isSpeechRecognitionSupported() ? 'idle' : 'unsupported');
    },
    [language, abortActiveSession],
  );

  const setTransliterateEnToTe = useCallback(
    (enabled: boolean) => {
      if (enabled === transliterateEnToTe) return;
      abortActiveSession();
      setTransliterateEnToTeState(enabled);
    },
    [transliterateEnToTe, abortActiveSession],
  );

  const clearError = useCallback(() => {
    setError(null);
    setStatus((prev) => {
      if (prev !== 'error') return prev;
      return isSpeechRecognitionSupported() ? 'idle' : 'unsupported';
    });
  }, []);

  const stopListening = useCallback(() => {
    if (sessionRef.current) {
      sessionRef.current.stop();
    }
    setInterimTranscript('');
  }, []);

  const startListening = useCallback(() => {
    const supported = isSpeechRecognitionSupported();
    setIsSupported(supported);

    if (!supported) {
      setStatus('unsupported');
      setError(mapSpeechErrorToBilingualMessage('unsupported'));
      return;
    }

    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setStatus('error');
      setError(mapSpeechErrorToBilingualMessage('network'));
      return;
    }

    if (sessionRef.current?.status === 'listening') {
      return;
    }

    setError(null);
    setInterimTranscript('');

    const activeLang = language;
    const shouldTransliterate = transliterateEnToTe;

    const session = createVoiceSession({
      lang: activeLang,
      continuous,
      interimResults,
      transliterateEnToTe: shouldTransliterate,
      onStatusChange: (nextStatus) => {
        if (isUnmountedRef.current) return;
        setStatus(nextStatus);
        if (nextStatus !== 'listening') {
          setInterimTranscript('');
        }
      },
      onInterim: (transcript) => {
        if (isUnmountedRef.current) return;
        const polished = cleanVoiceTranscript(transcript, activeLang, {
          transliterateEnToTe: shouldTransliterate,
        });
        setInterimTranscript(polished || transcript);
      },
      onFinal: (transcript) => {
        if (isUnmountedRef.current) return;
        setInterimTranscript('');
        const polished = cleanVoiceTranscript(transcript, activeLang, {
          transliterateEnToTe: shouldTransliterate,
        });
        if (polished) {
          onFinalRef.current?.(polished);
        }
      },
      onError: (speechErr) => {
        if (isUnmountedRef.current) return;
        setInterimTranscript('');
        setError(speechErr);
      },
      onEnd: () => {
        if (isUnmountedRef.current) return;
        setInterimTranscript('');
      },
    });

    sessionRef.current = session;
    session.start();
  }, [language, transliterateEnToTe, continuous, interimResults]);

  return {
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
  };
}
