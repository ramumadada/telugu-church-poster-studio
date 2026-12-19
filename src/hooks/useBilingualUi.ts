import { useCallback, useEffect, useState } from 'react';
import type { UiLanguage } from '../types/poster';

const UI_LANG_STORAGE_KEY = 'tcps_ui_lang';

function readStoredUiLanguage(): UiLanguage {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = window.localStorage.getItem(UI_LANG_STORAGE_KEY);
    if (saved === 'te') {
      return 'te';
    }
    if (saved === 'en' || saved === 'bilingual') {
      return 'en';
    }
  } catch {
    // Ignore storage access errors in private browsing or restricted WebViews
  }
  return 'en';
}

export interface BilingualLabelPair {
  primary: string;
  secondary?: string;
}

/**
 * Manages the UI display language (`en` | `te`) with safe localStorage
 * persistence and text formatting helpers. Legacy `'bilingual'` values fall
 * back cleanly to `'en'`.
 */
export function useBilingualUi(initialLanguage?: UiLanguage) {
  const [uiLang, setUiLangState] = useState<UiLanguage>(
    () => initialLanguage ?? readStoredUiLanguage(),
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(UI_LANG_STORAGE_KEY, uiLang);
    } catch {
      // Ignore storage write failures
    }
  }, [uiLang]);

  const setUiLang = useCallback((nextLang: UiLanguage) => {
    setUiLangState(nextLang);
  }, []);

  const t = useCallback(
    (te: string, en: string): string => (uiLang === 'te' ? te : en),
    [uiLang],
  );

  const pair = useCallback(
    (te: string, en: string): BilingualLabelPair => ({
      primary: uiLang === 'te' ? te : en,
    }),
    [uiLang],
  );

  return {
    uiLang,
    setUiLang,
    t,
    pair,
  };
}
