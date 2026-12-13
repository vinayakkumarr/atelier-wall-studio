import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { Resvg } from '@resvg/resvg-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const buildDir = path.join(rootDir, 'build');
const androidIconsDir = path.join(buildDir, 'android-icons');
const androidSplashDir = path.join(buildDir, 'android-splash');

const ICO_SIZES = [16, 24, 32, 48, 64, 128, 256];
const ANDROID_MIPMAPS = [
  { folder: 'mipmap-mdpi', launcher: 48, foreground: 108 },
  { folder: 'mipmap-hdpi', launcher: 72, foreground: 162 },
  { folder: 'mipmap-xhdpi', launcher: 96, foreground: 216 },
  { folder: 'mipmap-xxhdpi', launcher: 144, foreground: 324 },
  { folder: 'mipmap-xxxhdpi', launcher: 192, foreground: 432 },
];

const ANDROID_SPLASHES = [
  { folder: 'drawable', width: 480, height: 800 },
  { folder: 'drawable-port-mdpi', width: 320, height: 480 },
  { folder: 'drawable-port-hdpi', width: 480, height: 800 },
  { folder: 'drawable-port-xhdpi', width: 720, height: 1280 },
  { folder: 'drawable-port-xxhdpi', width: 960, height: 1600 },
  { folder: 'drawable-port-xxxhdpi', width: 1280, height: 1920 },
  { folder: 'drawable-land-mdpi', width: 480, height: 320 },
  { folder: 'drawable-land-hdpi', width: 800, height: 480 },
  { folder: 'drawable-land-xhdpi', width: 1280, height: 720 },
  { folder: 'drawable-land-xxhdpi', width: 1600, height: 960 },
  { folder: 'drawable-land-xxxhdpi', width: 1920, height: 1280 },
];

function renderSvgToPng(svgString, width) {
  const resvg = new Resvg(svgString, {
    fitTo: { mode: 'width', value: width },
    background: 'rgba(0, 0, 0, 0)',
  });
  return resvg.render().asPng();
}

function buildSplashSvg(width, height, fgSvgBody) {
  const iconSize = Math.round(Math.min(width, height) * 0.28);
  const offsetX = Math.round((width - iconSize) / 2);
  const offsetY = Math.round((height - iconSize) / 2);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" fill="none">
  <rect width="${width}" height="${height}" fill="#0b0c0f" />
  <g stroke="#1b202b" stroke-width="1.5" opacity="0.55">
    <line x1="${Math.round(width * 0.5)}" y1="0" x2="${Math.round(width * 0.5)}" y2="${height}" />
    <line x1="0" y1="${Math.round(height * 0.5)}" x2="${width}" y2="${Math.round(height * 0.5)}" />
  </g>
  <svg x="${offsetX}" y="${offsetY}" width="${iconSize}" height="${iconSize}" viewBox="0 0 120 120">
    ${fgSvgBody}
  </svg>
</svg>`;
}

/**
 * Builds a standard multi-frame Windows .ico file containing PNG-encoded frames.
 */
function buildIcoBuffer(frames) {
  const count = frames.length;
  const headerSize = 6;
  const dirEntrySize = 16;
  let offset = headerSize + count * dirEntrySize;

  const header = Buffer.alloc(headerSize);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(count, 4);

  const entries = [];
  const dataBuffers = [];

  for (const { size, png } of frames) {
    const entry = Buffer.alloc(dirEntrySize);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2);
    entry.writeUInt8(0, 3);
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);

    entries.push(entry);
    dataBuffers.push(png);
    offset += png.length;
  }

  return Buffer.concat([header, ...entries, ...dataBuffers]);
}

async function main() {
  const mainIconSvg = await fs.readFile(path.join(buildDir, 'icon.svg'), 'utf8');
  const fgIconSvg = await fs.readFile(path.join(buildDir, 'icon-foreground.svg'), 'utf8');
  const innerIconBody = mainIconSvg.replace(/^<svg[^>]*>/i, '').replace(/<\/svg>\s*$/i, '');

  // High-res PNGs for Electron, Linux/macOS/store, and splash usage
  await fs.writeFile(path.join(buildDir, 'icon.png'), renderSvgToPng(mainIconSvg, 512));
  await fs.writeFile(path.join(buildDir, 'icon-1024.png'), renderSvgToPng(mainIconSvg, 1024));

  // Multi-resolution Windows .ico
  const icoFrames = ICO_SIZES.map((size) => ({
    size,
    png: renderSvgToPng(mainIconSvg, size),
  }));
  await fs.writeFile(path.join(buildDir, 'icon.ico'), buildIcoBuffer(icoFrames));

  // Android mipmap assets staged under build/android-icons/
  for (const spec of ANDROID_MIPMAPS) {
    const targetDir = path.join(androidIconsDir, spec.folder);
    await fs.mkdir(targetDir, { recursive: true });
    await fs.writeFile(path.join(targetDir, 'ic_launcher.png'), renderSvgToPng(mainIconSvg, spec.launcher));
    await fs.writeFile(path.join(targetDir, 'ic_launcher_round.png'), renderSvgToPng(mainIconSvg, spec.launcher));
    await fs.writeFile(
      path.join(targetDir, 'ic_launcher_foreground.png'),
      renderSvgToPng(fgIconSvg, spec.foreground)
    );
  }

  // Android splash assets staged under build/android-splash/
  for (const spec of ANDROID_SPLASHES) {
    const targetDir = path.join(androidSplashDir, spec.folder);
    await fs.mkdir(targetDir, { recursive: true });
    const splashSvg = buildSplashSvg(spec.width, spec.height, innerIconBody);
    await fs.writeFile(path.join(targetDir, 'splash.png'), renderSvgToPng(splashSvg, spec.width));
  }

  console.log('Generated Atelier Wall desktop (.ico, .png) and Android icons + splash screens in build/.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
