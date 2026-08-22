import { describe, expect, it } from 'vitest';
import { resolvePublicBase } from '../vite.config';

describe('resolvePublicBase', () => {
  it('keeps the development server at the origin root', () => {
    expect(resolvePublicBase('serve', 'development')).toBe('/');
  });

  it('uses the repository path for the default GitHub Pages build', () => {
    expect(resolvePublicBase('build', 'production')).toBe('/pomodoro-dial/');
  });

  it('uses the origin root for a Cloudflare Pages build', () => {
    expect(resolvePublicBase('build', 'cloudflare')).toBe('/');
  });
});
