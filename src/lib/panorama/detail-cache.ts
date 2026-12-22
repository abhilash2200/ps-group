import manifest from '@/config/panorama-tiles.json';

interface Level { prefix: string; width: number; height: number }
const levelsByUrl: Record<string, Level[]> = manifest;
export function hasHighResolutionTiles(url: string) {
  return levelsByUrl[url]?.some(level => level.width > 8192) ?? false;
}

const SIZE = 1020;
const GRID = 32;
const CAPACITY = 16;

// Sample the same rays as the fragment shader. Sampling the viewport rather
// than a longitude interval also handles the wrap seam and views near a pole.
export function visibleTiles(level: Level, rot: Float32Array, halfX: number, halfY: number, coverage: number) {
  const distances = new Map<number, number>();
  for (let j = -12; j <= 12; j++) {
    for (let i = -12; i <= 12; i++) {
      const x = i * halfX / 12, y = j * halfY / 12;
      const wx = rot[0] * x + rot[3] * y + rot[6];
      const wy = rot[1] * x + rot[4] * y + rot[7];
      const wz = rot[2] * x + rot[5] * y + rot[8];
      const u = (Math.atan2(wx, wz) / (2 * Math.PI) + 1.5) % 1;
      const v = 0.5 - Math.atan2(wy, Math.sqrt(wx * wx + wz * wz)) / coverage;
      if (v < 0 || v >= 1) continue;
      const id = Math.floor(v * level.height / SIZE) * GRID + Math.floor(u * level.width / SIZE);
      const distance = i * i + j * j;
      if (distance < (distances.get(id) ?? Infinity)) distances.set(id, distance);
    }
  }
  return [...distances.keys()].sort((a, b) => distances.get(a)! - distances.get(b)!).slice(0, CAPACITY);
}

// A fixed 4x4 atlas keeps GPU memory independent of the source resolution.
// The tiny nearest-filtered index maps panorama cells to slots and fade weights.
export function createDetailCache(gl: WebGLRenderingContext, wake: () => void) {
  const supported = typeof createImageBitmap === 'function' && gl.getParameter(gl.MAX_TEXTURE_SIZE) >= 4096
    && !!gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT)?.precision;
  const atlas = gl.createTexture();
  const index = gl.createTexture();
  const table = new Uint8Array(GRID * GRID * 4);
  const slots = new Map<number, { slot: number; start: number }>();
  const pending = new Map<number, AbortController>();
  const ready = new Map<number, ImageBitmap>();
  const failed = new Set<number>();
  let level: Level | undefined;
  let allocated = false;
  let animating = false;

  function bind(unit: number, tex: WebGLTexture | null, size: number, filter: number) {
    gl.activeTexture(unit);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, size, size, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.activeTexture(gl.TEXTURE0);
  }
  bind(gl.TEXTURE2, atlas, 1, gl.LINEAR);
  bind(gl.TEXTURE3, index, GRID, gl.NEAREST);

  function reset() {
    pending.forEach(controller => controller.abort());
    pending.clear();
    ready.forEach(bitmap => bitmap.close());
    ready.clear();
    slots.clear();
    failed.clear();
    level = undefined;
    animating = false;
  }

  async function load(id: number, prefix: string) {
    const controller = new AbortController();
    pending.set(id, controller);
    const { signal } = controller;
    try {
      const response = await fetch(prefix + '/' + id % GRID + '-' + Math.floor(id / GRID) + '.webp', { signal });
      if (!response.ok) throw new Error('Tile unavailable');
      const bitmap = await createImageBitmap(await response.blob());
      if (signal.aborted) bitmap.close();
      else ready.set(id, bitmap);
    } catch {
      if (!signal.aborted) failed.add(id);
    } finally {
      if (!signal.aborted) {
        pending.delete(id);
        wake();
      }
    }
  }

  return {
    reset,
    busy: () => animating || ready.size > 0,
    update(url: string, fov: number, rot: Float32Array, halfX: number, halfY: number, coverage: number, now: number) {
      const levels = supported && levelsByUrl[url];
      if (!levels) return;
      const native = levels[levels.length - 1];
      const target = fov <= (level === native ? 84 : 80) ? native : levels[0];
      if (target.width > SIZE * GRID || target.height > SIZE * GRID) return;
      if (target !== level) {
        reset();
        level = target;
      }
      const wanted = visibleTiles(target, rot, halfX, halfY, coverage);
      for (const [id, controller] of pending) {
        if (!wanted.includes(id)) {
          controller.abort();
          pending.delete(id);
        }
      }
      for (const [id, bitmap] of ready) {
        if (!wanted.includes(id)) {
          bitmap.close();
          ready.delete(id);
        }
      }

      // Upload at most one decoded tile per frame. Keep other views in the
      // least recently used slots until a visible tile needs their space.
      const next = wanted.find(id => ready.has(id));
      if (next !== undefined) {
        if (!allocated) {
          bind(gl.TEXTURE2, atlas, 4096, gl.LINEAR);
          allocated = true;
        }
        let slot = slots.size;
        if (slot === CAPACITY) {
          const evict = [...slots.keys()].find(id => !wanted.includes(id))!;
          slot = slots.get(evict)!.slot;
          slots.delete(evict);
        }
        const bitmap = ready.get(next)!;
        gl.activeTexture(gl.TEXTURE2);
        gl.texSubImage2D(gl.TEXTURE_2D, 0, (slot % 4) * 1024, Math.floor(slot / 4) * 1024, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
        bitmap.close();
        ready.delete(next);
        slots.set(next, { slot, start: now });
      }

      for (const id of wanted) {
        const entry = slots.get(id);
        if (entry) {
          slots.delete(id);
          slots.set(id, entry);
        } else if (pending.size + ready.size < 3 && !pending.has(id) && !ready.has(id) && !failed.has(id)) {
          void load(id, target.prefix);
        }
      }
      animating = false;
      table.fill(0);
      for (const [id, { slot, start }] of slots) {
        const alpha = Math.min(1, (now - start) / 220);
        if (alpha < 1) animating = true;
        table[id * 4] = slot % 4;
        table[id * 4 + 1] = Math.floor(slot / 4);
        table[id * 4 + 2] = Math.round(255 * alpha);
      }
      gl.activeTexture(gl.TEXTURE3);
      gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GRID, GRID, gl.RGBA, gl.UNSIGNED_BYTE, table);
      gl.activeTexture(gl.TEXTURE0);
      return target;
    },
    dispose() {
      reset();
      gl.deleteTexture(atlas);
      gl.deleteTexture(index);
    },
  };
}
