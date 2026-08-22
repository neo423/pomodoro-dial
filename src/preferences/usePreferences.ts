import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_PREFERENCES,
  parsePreferences,
  PREFERENCES_STORAGE_KEY,
  resolveTheme
} from './preferences';
import type { PomodoroPreferences, ThemeMode } from './preferences';

export interface PreferencesController extends PomodoroPreferences {
  setThemeMode: (mode: ThemeMode) => void;
  toggleSound: () => void;
  toggleVibration: () => void;
}

function createInitialPreferences(): PomodoroPreferences {
  if (typeof window === 'undefined') {
    return DEFAULT_PREFERENCES;
  }

  try {
    return parsePreferences(window.localStorage.getItem(PREFERENCES_STORAGE_KEY));
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function usePreferences(): PreferencesController {
  const [preferences, setPreferences] = useState(createInitialPreferences);

  useEffect(() => {
    try {
      window.localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(preferences));
    } catch {
      // Preferences remain available for this session when storage is blocked.
    }
  }, [preferences]);

  useEffect(() => {
    const mediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const theme = resolveTheme(preferences.themeMode, mediaQuery?.matches ?? false);
      document.documentElement.dataset.theme = theme;
      document.documentElement.dataset.themeMode = preferences.themeMode;
      document
        .querySelector<HTMLMetaElement>('meta[name="theme-color"]')
        ?.setAttribute('content', theme === 'dark' ? '#1e1d1a' : '#f3f1ec');
    };

    applyTheme();
    if (preferences.themeMode !== 'auto' || !mediaQuery) {
      return;
    }

    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', applyTheme);
      return () => mediaQuery.removeEventListener('change', applyTheme);
    }

    mediaQuery.addListener(applyTheme);
    return () => mediaQuery.removeListener(applyTheme);
  }, [preferences.themeMode]);

  const setThemeMode = useCallback((themeMode: ThemeMode) => {
    setPreferences((current) => ({ ...current, themeMode }));
  }, []);

  const toggleSound = useCallback(() => {
    setPreferences((current) => ({ ...current, soundEnabled: !current.soundEnabled }));
  }, []);

  const toggleVibration = useCallback(() => {
    setPreferences((current) => ({
      ...current,
      vibrationEnabled: !current.vibrationEnabled
    }));
  }, []);

  return {
    ...preferences,
    setThemeMode,
    toggleSound,
    toggleVibration
  };
}
