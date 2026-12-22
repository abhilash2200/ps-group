import sharp from 'sharp';
import { mkdir, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const size = 1020;
const border = 2;

// Decode the original once per level. Two extra pixels on each edge keep
// bilinear filtering inside the tile, including across the longitude seam.
async function buildLevel(source, width, prefix, force) {
  const folder = path.join(root, 'public', prefix);
  await mkdir(folder, { recursive: true });
  const sourceTime = (await stat(source)).mtimeMs;
  const pipeline = sharp(source, { limitInputPixels: false }).flatten({ background: '#efece6' }).toColourspace('srgb');
  if (width) pipeline.resize({ width, withoutEnlargement: true });
  const { data, info } = await pipeline.raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  if (info.channels !== 3) throw new Error('Expected RGB panorama');
  for (let y = 0; y < h; y += size) {
    for (let x = 0; x < w; x += size) {
      const output = path.join(folder, (x / size) + '-' + (y / size) + '.webp');
      if (!force && (await stat(output).catch(() => null))?.mtimeMs > sourceTime) continue;
      const tw = Math.min(size, w - x) + 2 * border;
      const th = Math.min(size, h - y) + 2 * border;
      const tile = Buffer.allocUnsafe(tw * th * 3);
      for (let row = 0; row < th; row++) {
        const offset = Math.max(0, Math.min(h - 1, y + row - border)) * w;
        for (let i = 0; i < tw;) {
          const col = (x + i - border + w) % w;
          const count = Math.min(tw - i, w - col);
          data.copy(tile, (row * tw + i) * 3, (offset + col) * 3, (offset + col + count) * 3);
          i += count;
        }
      }
      await sharp(tile, { raw: { width: tw, height: th, channels: 3 } })
        .webp({ quality: 94, effort: 4, smartSubsample: true })
        .toFile(output);
    }
  }
  console.log(prefix, w, h);
  return { prefix, width: w, height: h };
}


export async function buildTiles(source, width, base, force) {
  const levels = [];
  if (width > 8192) levels.push(await buildLevel(source, 8192, base + '-tiles/8k', force));
  levels.push(await buildLevel(source, null, base + '-tiles/native', force));
  return levels;
}
