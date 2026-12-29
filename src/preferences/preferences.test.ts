import { parsePreferences, resolveTheme } from './preferences';

describe('Pomodoro preferences', () => {
  it('falls back to the light theme with sound and vibration enabled', () => {
    expect(parsePreferences(null)).toEqual({
      themeMode: 'light',
      soundEnabled: true,
      vibrationEnabled: true,
      notificationsEnabled: false,
      keepAwakeEnabled: true
    });
    expect(parsePreferences('{"themeMode":"sepia"}')).toEqual({
      themeMode: 'light',
      soundEnabled: true,
      vibrationEnabled: true,
      notificationsEnabled: false,
      keepAwakeEnabled: true
    });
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
      themeMode: 'dark',
      soundEnabled: false,
      vibrationEnabled: true,
      notificationsEnabled: false,
      keepAwakeEnabled: true
    });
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
