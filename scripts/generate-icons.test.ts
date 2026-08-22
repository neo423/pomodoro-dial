import { readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const iconDirectory = path.resolve('public', 'icons');

async function minimumAlpha(filename: string): Promise<number> {
  const stats = await sharp(path.join(iconDirectory, filename)).stats();
  return stats.channels[3]?.min ?? 255;
}

describe('generated PWA icon assets', () => {
  it.each([
    'icon-192.png',
    'icon-512.png',
    'icon-maskable-512.png',
    'apple-touch-icon.png'
  ])('ships %s with a completely opaque background', async (filename) => {
    expect(await minimumAlpha(filename)).toBe(255);
  });

  it('uses a distinct safe-zone composition for the maskable icon', async () => {
    const [regular, maskable] = await Promise.all([
      readFile(path.join(iconDirectory, 'icon-512.png')),
      readFile(path.join(iconDirectory, 'icon-maskable-512.png'))
    ]);

    expect(maskable.equals(regular)).toBe(false);
  });
});
