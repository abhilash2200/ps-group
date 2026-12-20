#!/usr/bin/env node
/**
 * Builds web-ready map images for the amenities page from the source images.
 *
 *   raw-maps/<map-id>.<jpg|jpeg|png|webp|tif|tiff|svg>   a straight-down (top-down) image
 *     -> public/maps/<map-id>/preview.webp   1280px  shown instantly
 *        public/maps/<map-id>/medium.webp    2048px  low-memory / data-saver devices
 *        public/maps/<map-id>/4k.webp        4096px  phones, tablets, ordinary screens
 *                                                    (only made when the source is wider than 4K)
 *        public/maps/<map-id>/full.webp      source size (max 8192px)  capable desktops
 *     -> src/config/map-manifest.json       paths + sizes, read by the app
 *
 * Amenity positions are stored as fractions of the image (0–1), so a sharper
 * version of the same image keeps every pin in place.
 *
 * Usage: npm run maps            (skips outputs newer than their source)
 *        npm run maps -- --force (rebuild everything)
 */
import { readdir, mkdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const SRC_DIR = path.join(ROOT, 'raw-maps');
const OUT_DIR = path.join(ROOT, 'public', 'maps');
const MANIFEST = path.join(ROOT, 'src', 'config', 'map-manifest.json');

const EXTENSIONS = ['.png', '.jpg', '.jpeg', '.tif', '.tiff', '.webp', '.svg'];
// Largest image we ever ship: a single decoded 8K image is already ~130 MB of memory.
const MAX_WIDTH = 8192;

const TIERS = [
  { name: 'preview', file: 'preview.webp', width: 1280, quality: 70 },
  { name: 'medium', file: 'medium.webp', width: 2048, quality: 80 },
  { name: 'large', file: '4k.webp', width: 4096, quality: 82 },
  { name: 'full', file: 'full.webp', width: MAX_WIDTH, quality: 84 },
];

const force = process.argv.includes('--force');
const mtime = (file) => stat(file).then((s) => s.mtimeMs, () => 0);

/** SVGs are drawn at their own size; raster images are read as they are. */
const open = (file) => sharp(file, { limitInputPixels: false });

async function buildTier(srcFile, srcWidth, outFile, tier) {
  const width = Math.min(tier.width, srcWidth);
  if (!force && (await mtime(outFile)) > (await mtime(srcFile))) {
    const meta = await sharp(outFile).metadata();
    return { width: meta.width, height: meta.height, skipped: true };
  }
  const info = await open(srcFile)
    .flatten({ background: '#ece7de' }) // maps are opaque; drop any alpha channel
    .resize({ width, kernel: 'lanczos3', withoutEnlargement: true })
    .webp({ quality: tier.quality, effort: 5, smartSubsample: true })
    .toFile(outFile);
  return { width: info.width, height: info.height, size: info.size, skipped: false };
}

const manifest = {};
const sources = (await readdir(SRC_DIR))
  .filter((f) => EXTENSIONS.includes(path.extname(f).toLowerCase()))
  .sort();

if (sources.length === 0) console.warn(`! No map images in ${path.relative(ROOT, SRC_DIR)}/`);

for (const srcName of sources) {
  const id = path.parse(srcName).name;
  const srcFile = path.join(SRC_DIR, srcName);
  const outMapDir = path.join(OUT_DIR, id);
  await mkdir(outMapDir, { recursive: true });

  const { width: srcWidth, height: srcHeight } = await open(srcFile).metadata();
  const entry = {};
  for (const tier of TIERS) {
    // A tier that would be as big as the source is just the full image
    if (tier.name !== 'full' && tier.name !== 'preview' && srcWidth <= tier.width) continue;
    const result = await buildTier(srcFile, srcWidth, path.join(outMapDir, tier.file), tier);
    entry[tier.name] = { src: `/maps/${id}/${tier.file}`, width: result.width, height: result.height };
    const note = result.skipped ? 'up to date' : `${(result.size / 1024 / 1024).toFixed(2)} MB`;
    console.log(`  ${id}/${tier.file.padEnd(14)} ${result.width}x${result.height}  ${note}`);
  }
  entry.large ??= entry.full;
  entry.medium ??= entry.large;
  manifest[id] = entry;
  console.log(`✓ ${id}  (source ${srcName}, ${srcWidth}x${srcHeight})`);
}

await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + '\n');
console.log(`\nManifest written: ${path.relative(ROOT, MANIFEST)}`);
