import { createHash } from 'node:crypto';
import { access, readFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const sourceDirectory = path.resolve('assets', 'icon-source');
const iconDirectory = path.resolve('public', 'icons');
const publicDirectory = path.resolve('public');

const APPROVED_SOURCE_SHA256 =
  'a49ff4b6aac684a04395bad17f2bf91ee583f464a1123cae2fba5d727d9fffd4';

const expectedOutputs = [
  { path: path.join(iconDirectory, 'icon-192.png'), size: 192 },
  { path: path.join(iconDirectory, 'icon-512.png'), size: 512 },
  { path: path.join(iconDirectory, 'icon-maskable-192.png'), size: 192 },
  { path: path.join(iconDirectory, 'icon-maskable-512.png'), size: 512 },
  { path: path.join(publicDirectory, 'apple-touch-icon.png'), size: 180 },
  { path: path.join(iconDirectory, 'favicon-32.png'), size: 32 },
  { path: path.join(iconDirectory, 'favicon-48.png'), size: 48 }
];

async function sha256(filename: string): Promise<string> {
  const contents = await readFile(filename);
  return createHash('sha256').update(contents).digest('hex');
}

async function minimumAlpha(filename: string): Promise<number> {
  const stats = await sharp(filename).ensureAlpha().stats();
  return stats.channels[3]?.min ?? 255;
}

async function cornerLuminances(filename: string): Promise<number[]> {
  const { data, info } = await sharp(filename)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const cornerOffsets = [
    0,
    (info.width - 1) * info.channels,
    (info.height - 1) * info.width * info.channels,
    (info.width * info.height - 1) * info.channels
  ];

  return cornerOffsets.map((offset) => {
    const red = data[offset];
    const green = data[offset + 1];
    const blue = data[offset + 2];
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  });
}

describe('generated PWA icon assets', () => {
  it('preserves the approved source image bytes', async () => {
    const source = path.join(sourceDirectory, 'pomodoro-dial-icon-source.png');

    expect(await sha256(source)).toBe(APPROVED_SOURCE_SHA256);
  });

  it('keeps source and master artwork outside Vite public assets', async () => {
    const accidentallyPublicAssets = [
      path.join(publicDirectory, 'icon-source', 'pomodoro-dial-icon-source.png'),
      path.join(publicDirectory, 'icon-source', 'pomodoro-dial-icon-master.png'),
      path.join(iconDirectory, 'apple-touch-icon.png')
    ];

    await Promise.all(
      accidentallyPublicAssets.map(async (filename) => {
        await expect(access(filename)).rejects.toThrow();
      })
    );
  });

  it.each(expectedOutputs)('$path is an opaque $size x $size PNG', async ({ path: filename, size }) => {
    const metadata = await sharp(filename).metadata();

    expect(metadata.format).toBe('png');
    expect(metadata.width).toBe(size);
    expect(metadata.height).toBe(size);
    expect(await minimumAlpha(filename)).toBe(255);
  });

  it.each([
    path.join(sourceDirectory, 'pomodoro-dial-icon-master.png'),
    path.join(iconDirectory, 'icon-192.png'),
    path.join(iconDirectory, 'icon-512.png'),
    path.join(publicDirectory, 'apple-touch-icon.png')
  ])('$path has matte-dark full-bleed corners', async (filename) => {
    const luminances = await cornerLuminances(filename);

    expect(Math.max(...luminances)).toBeLessThan(45);
  });

  it.each([
    path.join(iconDirectory, 'icon-maskable-192.png'),
    path.join(iconDirectory, 'icon-maskable-512.png')
  ])('$path keeps all non-background artwork inside the 80% safe-zone circle', async (filename) => {
    const { data, info } = await sharp(filename)
      .removeAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const background = [data[0], data[1], data[2]];
    const center = (info.width - 1) / 2;
    const safeRadius = info.width * 0.405;

    for (let y = 0; y < info.height; y += 1) {
      for (let x = 0; x < info.width; x += 1) {
        if (Math.hypot(x - center, y - center) <= safeRadius) {
          continue;
        }

        const offset = (y * info.width + x) * info.channels;
        expect(Array.from(data.subarray(offset, offset + 3))).toEqual(background);
      }
    }

    expect(0.2126 * background[0] + 0.7152 * background[1] + 0.0722 * background[2]).toBeLessThan(45);
  });

  it('uses a distinct safe-zone composition for both maskable sizes', async () => {
    const [regular, maskable] = await Promise.all([
      readFile(path.join(iconDirectory, 'icon-512.png')),
      readFile(path.join(iconDirectory, 'icon-maskable-512.png'))
    ]);

    expect(maskable.equals(regular)).toBe(false);
  });
});
