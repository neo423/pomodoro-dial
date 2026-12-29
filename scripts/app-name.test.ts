import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createPwaManifest } from '../vite.config';

describe('app name', () => {
  it('is the same in the manifest, the page title and the iOS Home Screen label', () => {
    const { name, short_name: shortName } = createPwaManifest('/');
    const html = readFileSync('index.html', 'utf8');

    expect(name).toBe('番茄轉一刻');
    expect(shortName).toBe(name);
    expect(html).toContain(`<title>${name}</title>`);
    expect(html).toContain(`<meta name="apple-mobile-web-app-title" content="${name}" />`);
  });
});
