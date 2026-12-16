import { useCallback, useEffect, useState } from 'react';
import type { UiLanguage } from '../types/poster';

const UI_LANG_STORAGE_KEY = 'tcps_ui_lang';

function readStoredUiLanguage(): UiLanguage {
  if (typeof window === 'undefined') return 'bilingual';
  try {
    const saved = window.localStorage.getItem(UI_LANG_STORAGE_KEY);
    if (saved === 'bilingual' || saved === 'te' || saved === 'en') {
      return saved;
    }
  } catch {
    // Ignore storage access errors in private browsing or restricted WebViews
  }
  return 'bilingual';
}

export interface BilingualLabelPair {
  primary: string;
  secondary?: string;
}

/**
 * Manages the bilingual UI display mode (`తెలుగు + EN`, `తెలుగు`, `English`)
 * with safe localStorage persistence and text formatting helpers.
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
    (te: string, en: string): string => {
      if (uiLang === 'te') return te || en;
      if (uiLang === 'en') return en || te;
      if (te && en && te !== en) {
        return `${te} • ${en}`;
      }
      return te || en;
    },
    [uiLang],
  );

  const pair = useCallback(
    (te: string, en: string): BilingualLabelPair => {
      if (uiLang === 'te') return { primary: te || en };
      if (uiLang === 'en') return { primary: en || te };
      if (te && en && te !== en) {
        return { primary: te, secondary: en };
      }
      return { primary: te || en };
    },
    [uiLang],
  );

  return {
    uiLang,
    setUiLang,
    t,
    pair,
  };
}
