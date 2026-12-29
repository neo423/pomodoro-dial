import { DEFAULT_PREFERENCES, parsePreferences, resolveTheme } from './preferences';

describe('Pomodoro preferences', () => {
  it('falls back to the light theme with sound and vibration enabled', () => {
    expect(parsePreferences(null)).toEqual(DEFAULT_PREFERENCES);
    expect(DEFAULT_PREFERENCES).toMatchObject({
      themeMode: 'light',
      soundEnabled: true,
      vibrationEnabled: true
    });
    expect(parsePreferences('{"themeMode":"sepia"}')).toEqual(DEFAULT_PREFERENCES);
  });

  it('restores a valid stored preference set', () => {
    expect(
      parsePreferences(
        JSON.stringify({
          themeMode: 'dark',
          soundEnabled: false,
          vibrationEnabled: false,
          notificationsEnabled: true,
          keepAwakeEnabled: false
        })
      )
    ).toEqual({
      ...DEFAULT_PREFERENCES,
      themeMode: 'dark',
      soundEnabled: false,
      vibrationEnabled: false,
          notificationsEnabled: true,
          keepAwakeEnabled: false
    });
  });

  it('keeps v1 preferences that predate the notification and wake lock switches', () => {
    expect(
      parsePreferences('{"themeMode":"dark","soundEnabled":false,"vibrationEnabled":true}')
    ).toEqual({
      ...DEFAULT_PREFERENCES,
      themeMode: 'dark',
      soundEnabled: false,
      vibrationEnabled: true,
      notificationsEnabled: false,
      keepAwakeEnabled: true
    });
  });

  it('drops only the invalid value when a newer preference is malformed', () => {
    expect(
      parsePreferences(
        JSON.stringify({
          ...DEFAULT_PREFERENCES,
          colorway: 'neon',
          alarmSound: 'bell',
          alarmVolume: 400
        })
      )
    ).toEqual({ ...DEFAULT_PREFERENCES, alarmSound: 'bell' });
  });

  it.each([
    ['light', false, 'light'],
    ['light', true, 'light'],
    ['dark', false, 'dark'],
    ['dark', true, 'dark'],
    ['auto', false, 'light'],
    ['auto', true, 'dark']
  ] as const)('resolves %s with prefersDark=%s to %s', (mode, prefersDark, expected) => {
    expect(resolveTheme(mode, prefersDark)).toBe(expected);
  });
});
