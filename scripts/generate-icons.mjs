import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';

const scriptDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(scriptDirectory, '..');
const publicDirectory = path.join(projectRoot, 'public');
const sourceDirectory = path.join(projectRoot, 'assets', 'icon-source');
const iconDirectory = path.join(publicDirectory, 'icons');
const source = path.join(sourceDirectory, 'pomodoro-dial-icon-source.png');
const master = path.join(sourceDirectory, 'pomodoro-dial-icon-master.png');
const matteCharcoal = { r: 23, g: 23, b: 22, alpha: 1 };

await Promise.all([
  mkdir(sourceDirectory, { recursive: true }),
  mkdir(iconDirectory, { recursive: true })
]);

function isEdgeBackground(red, green, blue) {
  const maximum = Math.max(red, green, blue);
  const minimum = Math.min(red, green, blue);
  const luminance = 0.2126 * red + 0.7152 * green + 0.0722 * blue;

  return luminance >= 80 && maximum - minimum <= 28;
}

async function createFullBleedMaster() {
  const { data, info } = await sharp(source)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  if (info.width !== info.height) {
    throw new Error(`App icon source must be square, received ${info.width}x${info.height}.`);
  }

  const pixelCount = info.width * info.height;
  const visited = new Uint8Array(pixelCount);
  const queue = new Int32Array(pixelCount);
  let queueHead = 0;
  let queueTail = 0;

  const enqueueIfBackground = (pixelIndex) => {
    if (visited[pixelIndex]) {
      return;
    }

    visited[pixelIndex] = 1;
    const offset = pixelIndex * info.channels;
    if (isEdgeBackground(data[offset], data[offset + 1], data[offset + 2])) {
      queue[queueTail] = pixelIndex;
      queueTail += 1;
    }
  };

  for (let x = 0; x < info.width; x += 1) {
    enqueueIfBackground(x);
    enqueueIfBackground((info.height - 1) * info.width + x);
  }
  for (let y = 1; y < info.height - 1; y += 1) {
    enqueueIfBackground(y * info.width);
    enqueueIfBackground(y * info.width + info.width - 1);
  }

  while (queueHead < queueTail) {
    const pixelIndex = queue[queueHead];
    queueHead += 1;
    const offset = pixelIndex * info.channels;
    data[offset] = matteCharcoal.r;
    data[offset + 1] = matteCharcoal.g;
    data[offset + 2] = matteCharcoal.b;
    data[offset + 3] = 255;

    const x = pixelIndex % info.width;
    const y = Math.floor(pixelIndex / info.width);
    if (x > 0) enqueueIfBackground(pixelIndex - 1);
    if (x < info.width - 1) enqueueIfBackground(pixelIndex + 1);
    if (y > 0) enqueueIfBackground(pixelIndex - info.width);
    if (y < info.height - 1) enqueueIfBackground(pixelIndex + info.width);
  }

  const masterBuffer = await sharp(data, {
    raw: {
      width: info.width,
      height: info.height,
      channels: info.channels
    }
  })
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toBuffer();

  await sharp(masterBuffer).toFile(master);
  return { masterBuffer, size: info.width };
}

async function writeStandardIcon(masterBuffer, filename, size) {
  await sharp(masterBuffer)
    .resize(size, size, {
      fit: 'cover',
      kernel: sharp.kernel.lanczos3
    })
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toFile(filename);
}

async function writeMaskableIcon(masterBuffer, sourceSize, filename, size) {
  const cropInset = Math.round(sourceSize * 0.045);
  const cropSize = sourceSize - cropInset * 2;
  const artworkSize = Math.round(size * 0.78);
  const artworkOffset = Math.floor((size - artworkSize) / 2);
  const circleMask = Buffer.from(
    `<svg width="${artworkSize}" height="${artworkSize}" viewBox="0 0 ${artworkSize} ${artworkSize}"><circle cx="${artworkSize / 2}" cy="${artworkSize / 2}" r="${artworkSize / 2}" fill="white"/></svg>`
  );

  const artwork = await sharp(masterBuffer)
    .extract({
      left: cropInset,
      top: cropInset,
      width: cropSize,
      height: cropSize
    })
    .resize(artworkSize, artworkSize, {
      fit: 'cover',
      kernel: sharp.kernel.lanczos3
    })
    .composite([{ input: circleMask, blend: 'dest-in' }])
    .png()
    .toBuffer();

  await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: matteCharcoal
    }
  })
    .composite([{ input: artwork, left: artworkOffset, top: artworkOffset }])
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toFile(filename);
}

const { masterBuffer, size: sourceSize } = await createFullBleedMaster();

const standardOutputs = [
  { filename: path.join(iconDirectory, 'icon-192.png'), size: 192 },
  { filename: path.join(iconDirectory, 'icon-512.png'), size: 512 },
  { filename: path.join(publicDirectory, 'apple-touch-icon.png'), size: 180 },
  { filename: path.join(iconDirectory, 'favicon-32.png'), size: 32 },
  { filename: path.join(iconDirectory, 'favicon-48.png'), size: 48 }
];
const maskableOutputs = [
  { filename: path.join(iconDirectory, 'icon-maskable-192.png'), size: 192 },
  { filename: path.join(iconDirectory, 'icon-maskable-512.png'), size: 512 }
];

await Promise.all([
  ...standardOutputs.map(({ filename, size }) =>
    writeStandardIcon(masterBuffer, filename, size)
  ),
  ...maskableOutputs.map(({ filename, size }) =>
    writeMaskableIcon(masterBuffer, sourceSize, filename, size)
  )
]);

console.log(
  `Generated full-bleed master and ${standardOutputs.length + maskableOutputs.length} Pomodoro Dial icons.`
);
