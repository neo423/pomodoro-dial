import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDirectory, '..');
const iconDirectory = path.join(projectRoot, 'public', 'icons');
const source = path.join(iconDirectory, 'app-icon.svg');

await mkdir(iconDirectory, { recursive: true });

const standardOutputs = [
  { filename: 'icon-192.png', size: 192 },
  { filename: 'icon-512.png', size: 512 },
  { filename: 'apple-touch-icon.png', size: 180 }
];

await Promise.all(
  standardOutputs.map(({ filename, size }) =>
    sharp(source, { density: 384 })
      .resize(size, size, { fit: 'cover' })
      .png({ compressionLevel: 9, adaptiveFiltering: true })
      .toFile(path.join(iconDirectory, filename))
  )
);

const maskableArtwork = await sharp(source, { density: 384 })
  .resize(410, 410, { fit: 'contain' })
  .png()
  .toBuffer();

await sharp({
  create: {
    width: 512,
    height: 512,
    channels: 4,
    background: '#f3f1ec'
  }
})
  .composite([{ input: maskableArtwork, left: 51, top: 51 }])
  .png({ compressionLevel: 9, adaptiveFiltering: true })
  .toFile(path.join(iconDirectory, 'icon-maskable-512.png'));

console.log(`Generated ${standardOutputs.length + 1} Pomodoro Dial icons.`);
