#!/usr/bin/env node
/**
 * Builds web-ready panorama tiers from the source renders.
 *
 *   raw-panoramas/<floor-id>/<day|sunset|night>.<png|jpg|jpeg|tif|tiff|webp>
 *     -> public/panoramas/<floor-id>/<time>-preview.webp   1280px  shown instantly
 *        public/panoramas/<floor-id>/<time>-medium.webp    2048px  low-memory / data-saver devices
 *        public/panoramas/<floor-id>/<time>-4k.webp        4096px  phones, tablets, ordinary screens
 *                                                                  (only made when the source is wider than 4K)
 *        public/panoramas/<floor-id>/<time>.webp           source size (max 8192px)  capable desktops
 *     -> src/config/panorama-manifest.json                 paths + sizes, read by the app
 *
 *   raw-panoramas/intro.<png|jpg|...>   opening "little planet" image
 *     -> public/panoramas/intro.webp (2560px), intro-preview.webp (480px, shown while it loads)
 *
 * Usage: npm run panoramas            (skips outputs newer than their source)
 *        npm run panoramas -- --force (rebuild everything)
 */
import { readdir, mkdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC_DIR = path.join(ROOT, 'raw-panoramas');
const OUT_DIR = path.join(ROOT, 'public', 'panoramas');
const MANIFEST = path.join(ROOT, 'src', 'config', 'panorama-manifest.json');

const TIMES = ['day', 'sunset', 'night'];
const EXTENSIONS = ['.png', '.jpg', '.jpeg', '.tif', '.tiff', '.webp'];
// Largest texture we ever ship: 8K is the practical ceiling for a single WebGL texture.
const MAX_WIDTH = 8192;

const TIERS = [
  { name: 'preview', suffix: '-preview', width: 1280, quality: 70 },
  { name: 'medium', suffix: '-medium', width: 2048, quality: 80 },
  { name: 'large', suffix: '-4k', width: 4096, quality: 82 },
  { name: 'full', suffix: '', width: MAX_WIDTH, quality: 84 },
];

const force = process.argv.includes('--force');
const mtime = (file) => stat(file).then((s) => s.mtimeMs, () => 0);

async function findSource(floorDir, time) {
  const files = await readdir(floorDir);
  return files.find((f) => path.parse(f).name.toLowerCase() === time && EXTENSIONS.includes(path.extname(f).toLowerCase()));
}

async function buildTier(srcFile, srcWidth, outFile, tier) {
  const width = Math.min(tier.width, srcWidth);
  if (!force && (await mtime(outFile)) > (await mtime(srcFile))) {
    const meta = await sharp(outFile).metadata();
    return { width: meta.width, height: meta.height, skipped: true };
  }
  const info = await sharp(srcFile, { limitInputPixels: false })
    .flatten({ background: '#efece6' }) // panoramas are opaque; drop any alpha channel
    .resize({ width, kernel: 'lanczos3', withoutEnlargement: true })
    .webp({ quality: tier.quality, effort: 5, smartSubsample: true })
    .toFile(outFile);
  return { width: info.width, height: info.height, size: info.size, skipped: false };
}

const manifest = {};
const floors = (await readdir(SRC_DIR, { withFileTypes: true }))
  .filter((d) => d.isDirectory() && d.name.startsWith('floor-'))
  .map((d) => d.name)
  .sort();

for (const floor of floors) {
  const floorDir = path.join(SRC_DIR, floor);
  const outFloorDir = path.join(OUT_DIR, floor);
  await mkdir(outFloorDir, { recursive: true });

  for (const time of TIMES) {
    const srcName = await findSource(floorDir, time);
    if (!srcName) {
      console.warn(`! ${floor}/${time}: no source image (expected ${time}.png/.jpg/...)`);
      continue;
    }
    const srcFile = path.join(floorDir, srcName);
    const { width: srcWidth, height: srcHeight } = await sharp(srcFile, { limitInputPixels: false }).metadata();
    const entry = {};

    for (const tier of TIERS) {
      // A tier that would be as big as the source is just the full image
      if (tier.name !== 'full' && tier.name !== 'preview' && srcWidth <= tier.width) continue;
      const fileName = `${time}${tier.suffix}.webp`;
      const result = await buildTier(srcFile, srcWidth, path.join(outFloorDir, fileName), tier);
      entry[tier.name] = { src: `/panoramas/${floor}/${fileName}`, width: result.width, height: result.height };
      const note = result.skipped ? 'up to date' : `${(result.size / 1024 / 1024).toFixed(2)} MB`;
      console.log(`  ${floor}/${fileName.padEnd(20)} ${result.width}x${result.height}  ${note}`);
    }
    entry.large ??= entry.full;
    entry.medium ??= entry.large;

    (manifest[floor] ??= {})[time] = entry;
    console.log(`✓ ${floor}/${time}  (source ${srcName}, ${srcWidth}x${srcHeight})`);
  }
}

// Opening animation image
const introName = (await readdir(SRC_DIR)).find(
  (f) => path.parse(f).name.toLowerCase() === 'intro' && EXTENSIONS.includes(path.extname(f).toLowerCase())
);
if (introName) {
  const srcFile = path.join(SRC_DIR, introName);
  const { width: srcWidth } = await sharp(srcFile, { limitInputPixels: false }).metadata();
  for (const tier of [
    { suffix: '-preview', width: 480, quality: 60 },
    { suffix: '', width: 2560, quality: 80 },
  ]) {
    const fileName = `intro${tier.suffix}.webp`;
    const result = await buildTier(srcFile, srcWidth, path.join(OUT_DIR, fileName), tier);
    console.log(`  ${fileName.padEnd(29)} ${result.width}x${result.height}  ${result.skipped ? 'up to date' : `${(result.size / 1024 / 1024).toFixed(2)} MB`}`);
  }
  console.log(`✓ intro  (source ${introName})`);
}

await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
console.log(`\nManifest written: ${path.relative(ROOT, MANIFEST)}`);
