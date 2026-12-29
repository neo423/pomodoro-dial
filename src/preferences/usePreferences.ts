import { useCallback, useEffect, useState } from 'react';
import {
  DEFAULT_PREFERENCES,
  parsePreferences,
  PREFERENCES_STORAGE_KEY,
  resolveTheme,
  THEME_COLORS
} from './preferences';
import type { PomodoroPreferences } from './preferences';

export interface PreferencesController extends PomodoroPreferences {
  setPreference: <Name extends keyof PomodoroPreferences>(
    name: Name,
    value: PomodoroPreferences[Name]
  ) => void;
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
    document.documentElement.dataset.colorway = preferences.colorway;
  }, [preferences.colorway]);

  useEffect(() => {
    const mediaQuery = window.matchMedia?.('(prefers-color-scheme: dark)');
    const applyTheme = () => {
      const theme = resolveTheme(preferences.themeMode, mediaQuery?.matches ?? false);
      document.documentElement.dataset.theme = theme;
      document.documentElement.dataset.themeMode = preferences.themeMode;
      document
        .querySelector<HTMLMetaElement>('meta[name="theme-color"]')
        ?.setAttribute('content', THEME_COLORS[theme]);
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

  const setPreference = useCallback<PreferencesController['setPreference']>((name, value) => {
    setPreferences((current) => ({ ...current, [name]: value }));
  }, []);

  return {
    ...preferences,
    setPreference
  };
}
