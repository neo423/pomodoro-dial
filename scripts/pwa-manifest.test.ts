import { describe, expect, it } from 'vitest';
import * as viteConfigModule from '../vite.config';

type ManifestIcon = {
  src: string;
  sizes: string;
  type: string;
  purpose: string;
};

type PwaManifest = {
  start_url: string;
  scope: string;
  icons: ManifestIcon[];
};

describe('PWA icon manifest', () => {
  it.each([
    { base: '/', label: 'Cloudflare Pages' },
    { base: '/pomodoro-dial/', label: 'GitHub Pages' }
  ])('publishes all standard and maskable icons for $label', ({ base }) => {
    const createPwaManifest = (
      viteConfigModule as typeof viteConfigModule & {
        createPwaManifest?: (publicBase: string) => PwaManifest;
      }
    ).createPwaManifest;

    expect(createPwaManifest).toBeTypeOf('function');

    const manifest = createPwaManifest!(base);
    expect(manifest.start_url).toBe(base);
    expect(manifest.scope).toBe(base);
    expect(manifest.icons).toEqual([
      {
        src: 'icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any'
      },
      {
        src: 'icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any'
      },
      {
        src: 'icons/icon-maskable-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'maskable'
      },
      {
        src: 'icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable'
      }
    ]);
  });
});
