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
 *   public/aminets-img/                                  amenities walkthrough scenes
 *     -> public/panoramas/tour/<scene-id>[-preview|-medium|-4k].webp   same sizes as above
 *     -> src/config/tour-manifest.json                     read by tour-config.ts
 *
 * Usage: npm run panoramas            (skips outputs newer than their source)
 *        npm run panoramas -- --tour-only (build just the amenities walkthrough)
 *        npm run panoramas -- --force (rebuild everything)
 */
import { readdir, mkdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildTiles } from './build-panorama-tiles.mjs';
import sharp from 'sharp';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const SRC_DIR = path.join(ROOT, 'raw-panoramas');
const OUT_DIR = path.join(ROOT, 'public', 'panoramas');
const MANIFEST = path.join(ROOT, 'src', 'config', 'panorama-manifest.json');
const TOUR_SRC_DIR = path.join(ROOT, 'public', 'aminets-img');
const TOUR_OUT_DIR = path.join(OUT_DIR, 'tour');
const TOUR_MANIFEST = path.join(ROOT, 'src', 'config', 'tour-manifest.json');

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
const tiles = {};
// The three project-wide master JPEGs belong to Floor 40.
const masters = await readdir(SRC_DIR);
const floors = process.argv.includes('--tour-only') ? [] : (await readdir(SRC_DIR, { withFileTypes: true }))
  .filter((d) => d.isDirectory() && d.name.startsWith('floor-'))
  .map((d) => d.name)
  .sort();

for (const floor of floors) {
  const floorDir = path.join(SRC_DIR, floor);
  const outFloorDir = path.join(OUT_DIR, floor);
  await mkdir(outFloorDir, { recursive: true });

  for (const time of TIMES) {
    const master = floor === 'floor-40' && masters.find(file =>
      path.parse(file).name.toLowerCase() === time && /\.jpe?g$/i.test(file));
    const srcName = master || await findSource(floorDir, time);
    if (!srcName) {
      console.warn(`! ${floor}/${time}: no source image (expected ${time}.png/.jpg/...)`);
      continue;
    }
    const srcFile = path.join(master ? SRC_DIR : floorDir, srcName);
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
    if (srcWidth > 4096) {
      tiles[entry.large.src] = await buildTiles(srcFile, srcWidth, '/panoramas/' + floor + '/' + time, force);
    }
    entry.large ??= entry.full;
    entry.medium ??= entry.large;

    (manifest[floor] ??= {})[time] = entry;
    console.log(`✓ ${floor}/${time}  (source ${srcName}, ${srcWidth}x${srcHeight})`);
  }
}

if (floors.length) {
  await writeFile(path.join(ROOT, 'src/config/panorama-tiles.json'), JSON.stringify(tiles, null, 2) + '\n');
  await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
  console.log(`\nManifest written: ${path.relative(ROOT, MANIFEST)}`);
}

const tourManifest = {};
const sources = {
  podium: 'Podium_view.png',
  'reading-retreat': 'Reading Retreat.png',
  'garden-pod': 'Garden Pod.png',
  'kids-pool': 'Kids Pool.png',
  'lap-pool': 'Lap Pool.png',
  jacuzzi: 'jacuzzi.png',
  'waterside-cafe-deck': 'waterside cafe deck.png',
  'floating-deck': 'Floating Deck.png',
  'sunken-water-cove': 'Sunken Water Cove.png',
};
await mkdir(TOUR_OUT_DIR, { recursive: true });
const plan = path.join(TOUR_SRC_DIR, 'Podium top view_with name.png');
const planOutput = path.join(TOUR_OUT_DIR, 'plan.webp');
if (force || (await mtime(planOutput)) <= (await mtime(plan))) {
  await sharp(plan).resize({ width: 2400 }).webp({ quality: 92 }).toFile(planOutput);
}
for (const [scene, srcName] of Object.entries(sources)) {
  const srcFile = path.join(TOUR_SRC_DIR, srcName);

  const { width: srcWidth, height: srcHeight } = await sharp(srcFile, { limitInputPixels: false }).metadata();
  const entry = {};
  for (const tier of TIERS) {
    if (tier.name !== 'full' && tier.name !== 'preview' && srcWidth <= tier.width) continue;
    const fileName = `${scene}${tier.suffix}.webp`;
    const result = await buildTier(srcFile, srcWidth, path.join(TOUR_OUT_DIR, fileName), tier);
    entry[tier.name] = { src: `/panoramas/tour/${fileName}`, width: result.width, height: result.height };
    const note = result.skipped ? 'up to date' : `${(result.size / 1024 / 1024).toFixed(2)} MB`;
    console.log(`  tour/${fileName.padEnd(24)} ${result.width}x${result.height}  ${note}`);
  }
  entry.large ??= entry.full;
  entry.medium ??= entry.large;
  tourManifest[scene] = entry;
  console.log(`✓ tour/${scene}  (source ${srcName}, ${srcWidth}x${srcHeight})`);
}
if (Object.keys(tourManifest).length) await writeFile(TOUR_MANIFEST, JSON.stringify(tourManifest, null, 2) + '\n');
console.log(`Manifest written: ${path.relative(ROOT, TOUR_MANIFEST)} (${Object.keys(tourManifest).length} scenes)`);
