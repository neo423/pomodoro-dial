import { DEFAULT_TONE, isAlarmSoundId } from '../timer/sounds';
import type { AlarmSoundId } from '../timer/sounds';

export type ThemeMode = 'light' | 'dark' | 'auto';
export type ResolvedTheme = 'light' | 'dark';
export type Colorway = 'tomato' | 'ocean' | 'amber' | 'plum';

export interface PomodoroPreferences {
  themeMode: ThemeMode;
  colorway: Colorway;
  soundEnabled: boolean;
  alarmSound: AlarmSoundId;
  alarmVolume: number;
  ignoreSilentMode: boolean;
  vibrationEnabled: boolean;
  notificationsEnabled: boolean;
  keepAwakeEnabled: boolean;
}

export const PREFERENCES_STORAGE_KEY = 'pomodoroDial.preferences.v1';

export const COLORWAYS: ReadonlyArray<{ id: Colorway; label: string }> = [
  { id: 'tomato', label: '番茄紅' },
  { id: 'ocean', label: '深海藍' },
  { id: 'amber', label: '琥珀' },
  { id: 'plum', label: '梅紫' }
];

export const THEME_COLORS: Record<ResolvedTheme, string> = { light: '#f3f1ec', dark: '#000000' };

export const DEFAULT_PREFERENCES: PomodoroPreferences = {
  themeMode: 'light',
  colorway: 'tomato',
  soundEnabled: true,
  alarmSound: DEFAULT_TONE.sound,
  alarmVolume: DEFAULT_TONE.volume,
  ignoreSilentMode: DEFAULT_TONE.ignoreSilentMode,
  vibrationEnabled: true,
  notificationsEnabled: false,
  keepAwakeEnabled: true
};

function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark' || value === 'auto';
}

const isBoolean = (value: unknown) => typeof value === 'boolean';

/** Preferences added after v1 shipped; a missing or invalid one falls back on its own. */
const LATER_PREFERENCES: Partial<
  Record<keyof PomodoroPreferences, (value: unknown) => boolean>
> = {
  colorway: (value) => COLORWAYS.some(({ id }) => id === value),
  alarmSound: isAlarmSoundId,
  alarmVolume: (value) => typeof value === 'number' && value >= 0 && value <= 100,
  ignoreSilentMode: isBoolean,
  notificationsEnabled: isBoolean,
  keepAwakeEnabled: isBoolean
};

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

    const later = Object.entries(LATER_PREFERENCES)
      .map(([key, isValid]) => [key, parsed[key as keyof PomodoroPreferences], isValid] as const)
      .filter(([, candidate, isValid]) => isValid(candidate))
      .map(([key, candidate]) => [key, candidate]);

    return {
      ...DEFAULT_PREFERENCES,
      ...Object.fromEntries(later),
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
