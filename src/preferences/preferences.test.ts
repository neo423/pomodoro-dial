import { parsePreferences, resolveTheme } from './preferences';

describe('Pomodoro preferences', () => {
  it('falls back to the light theme with sound and vibration enabled', () => {
    expect(parsePreferences(null)).toEqual({
      themeMode: 'light',
      soundEnabled: true,
      vibrationEnabled: true
    });
    expect(parsePreferences('{"themeMode":"sepia"}')).toEqual({
      themeMode: 'light',
      soundEnabled: true,
      vibrationEnabled: true
    });
  });

  it('restores a valid stored preference set', () => {
    expect(
      parsePreferences(
        JSON.stringify({
          themeMode: 'dark',
          soundEnabled: false,
          vibrationEnabled: false
        })
      )
    ).toEqual({
      themeMode: 'dark',
      soundEnabled: false,
      vibrationEnabled: false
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
