export type ThemeMode = 'light' | 'dark' | 'auto';
export type ResolvedTheme = 'light' | 'dark';

export interface PomodoroPreferences {
  themeMode: ThemeMode;
  soundEnabled: boolean;
  vibrationEnabled: boolean;
}

export const PREFERENCES_STORAGE_KEY = 'pomodoroDial.preferences.v1';

export const DEFAULT_PREFERENCES: PomodoroPreferences = {
  themeMode: 'light',
  soundEnabled: true,
  vibrationEnabled: true
};

function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'auto';
}

export function parsePreferences(value: string | null): PomodoroPreferences {
  if (!value) {
    return DEFAULT_PREFERENCES;
  }

  try {
    const parsed = JSON.parse(value) as Partial<PomodoroPreferences>;
    if (
      !isThemeMode(parsed.themeMode) ||
      typeof parsed.soundEnabled !== 'boolean' ||
      typeof parsed.vibrationEnabled !== 'boolean'
    ) {
      return DEFAULT_PREFERENCES;
    }

    return {
      themeMode: parsed.themeMode,
      soundEnabled: parsed.soundEnabled,
      vibrationEnabled: parsed.vibrationEnabled
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function resolveTheme(mode: ThemeMode, prefersDark: boolean): ResolvedTheme {
  if (mode === 'auto') {
    return prefersDark ? 'dark' : 'light';
  }
  return mode;
}
