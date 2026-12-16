import { useCallback, useEffect, useState } from 'react';
import {
  getTransliterationSuggestions,
  transliteratePhraseOffline,
} from '../lib/telugu';

const ASCII_WORD_TAIL_RE = /([A-Za-z]+)$/;

/**
 * Extracts the active English/Romanized word immediately before the caret (or at end of text).
 */
export function extractActiveRomanWord(text: string, caretPos?: number | null): {
  word: string;
  start: number;
  end: number;
} | null {
  if (!text) return null;
  const cursor =
    typeof caretPos === 'number' && caretPos >= 0 && caretPos <= text.length
      ? caretPos
      : text.length;

  const beforeCaret = text.slice(0, cursor);
  const match = ASCII_WORD_TAIL_RE.exec(beforeCaret);
  if (!match) return null;

  const word = match[1];
  const start = cursor - word.length;
  return {
    word,
    start,
    end: cursor,
  };
}

/**
 * Replaces the Roman word span `[start, end)` with the selected Telugu candidate normalized to NFC.
 */
export function applyTeluguCandidateToText(
  text: string,
  start: number,
  end: number,
  candidate: string,
): { nextValue: string; nextCaret: number } {
  const cleanCandidate = candidate.normalize('NFC');
  const prefix = text.slice(0, start);
  const suffix = text.slice(end);
  const needsTrailingSpace = suffix.length === 0 || !/^\s/.test(suffix);
  const inserted = needsTrailingSpace ? `${cleanCandidate} ` : cleanCandidate;
  const nextValue = `${prefix}${inserted}${suffix}`.normalize('NFC');
  return {
    nextValue,
    nextCaret: prefix.length + inserted.length,
  };
}

/**
 * Hook providing offline-first (plus optional online) Telugu phonetic suggestions
 * and phrase conversion for the structured poster editor.
 */
export function useTeluguPhonetic(queryWord: string, allowOnline: boolean) {
  const [candidates, setCandidates] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  useEffect(() => {
    const clean = queryWord.trim();
    if (!clean) {
      setCandidates([]);
      setIsLoading(false);
      return;
    }

    let cancelled = false;
    setIsLoading(true);

    getTransliterationSuggestions(clean, allowOnline)
      .then((results) => {
        if (!cancelled) {
          setCandidates(results);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setCandidates([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [queryWord, allowOnline]);

  const convertPhrase = useCallback((phrase: string): string => {
    return transliteratePhraseOffline(phrase);
  }, []);

  return {
    candidates,
    isLoading,
    convertPhrase,
  };
}
