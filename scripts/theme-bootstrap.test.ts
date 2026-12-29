import { readFile } from 'node:fs/promises';
import path from 'node:path';

async function runThemeBootstrap() {
  const html = await readFile(path.resolve(process.cwd(), 'index.html'), 'utf8');
  const script = html.match(
    /<script data-theme-bootstrap>([\s\S]*?)<\/script>/
  )?.[1];

  if (!script) {
    throw new Error('Theme bootstrap script is missing from index.html');
  }

  Function(script)();
}

describe('first-paint theme bootstrap', () => {
  beforeEach(() => {
    document.head.innerHTML = '<meta name="theme-color" content="#f3f1ec">';
    delete document.documentElement.dataset.theme;
    delete document.documentElement.dataset.themeMode;
    vi.stubGlobal('matchMedia', () => ({ matches: false }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('applies a saved dark theme before the React app starts', async () => {
    window.localStorage.setItem(
      'pomodoroDial.preferences.v1',
      '{"themeMode":"dark","soundEnabled":true,"vibrationEnabled":true}'
    );

    await runThemeBootstrap();

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.dataset.themeMode).toBe('dark');
    expect(document.querySelector('meta[name="theme-color"]')).toHaveAttribute(
      'content',
      '#000000'
    );
  });

  it('resolves a saved auto theme against the current system preference', async () => {
    window.localStorage.setItem(
      'pomodoroDial.preferences.v1',
      '{"themeMode":"auto","soundEnabled":true,"vibrationEnabled":true}'
    );
    vi.stubGlobal('matchMedia', () => ({ matches: true }));

    await runThemeBootstrap();

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(document.documentElement.dataset.themeMode).toBe('auto');
  });

  it('ignores a partial preference payload instead of changing theme twice', async () => {
    window.localStorage.setItem(
      'pomodoroDial.preferences.v1',
      '{"themeMode":"dark"}'
    );

    await runThemeBootstrap();

    expect(document.documentElement.dataset.theme).toBe('light');
    expect(document.documentElement.dataset.themeMode).toBe('light');
  });
});
