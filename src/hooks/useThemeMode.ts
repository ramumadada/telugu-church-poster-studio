import { useCallback, useEffect, useState } from 'react';

export type ThemeMode = 'light' | 'dark';

const THEME_MODE_STORAGE_KEY = 'tcps_theme_mode';

function readStoredThemeMode(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(THEME_MODE_STORAGE_KEY);
    if (saved === 'dark') {
      return 'dark';
    }
  } catch {
    // Ignore storage access errors in private browsing or restricted WebViews
  }
  return 'light';
}

/**
 * Manages the studio UI color theme (`'light' | 'dark'`), syncing the `.dark`
 * class on `document.documentElement` and persisting safely to localStorage.
 */
export function useThemeMode(initialMode?: ThemeMode) {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(
    () => initialMode ?? readStoredThemeMode(),
  );

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.classList.toggle('dark', themeMode === 'dark');
    }
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(THEME_MODE_STORAGE_KEY, themeMode);
      } catch {
        // Ignore storage write failures
      }
    }
  }, [themeMode]);

  const setThemeMode = useCallback((nextMode: ThemeMode) => {
    setThemeModeState(nextMode);
  }, []);

  const toggleThemeMode = useCallback(() => {
    setThemeModeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  return {
    themeMode,
    isDark: themeMode === 'dark',
    setThemeMode,
    toggleThemeMode,
  };
}
