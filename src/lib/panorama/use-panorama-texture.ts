import { useState, useEffect, useCallback } from 'react';

/** Anything WebGL / Canvas2D can draw. ImageBitmap is preferred (decoded off the main thread). */
export type TextureSource = ImageBitmap | HTMLImageElement;

export function getSourceSize(src: TextureSource): { width: number; height: number } {
  return src instanceof HTMLImageElement
    ? { width: src.naturalWidth, height: src.naturalHeight }
    : { width: src.width, height: src.height };
}

/** Decoded size in bytes (RGBA). */
const textureBytes = (tex: TextureSource) => {
  const { width, height } = getSourceSize(tex);
  return width * height * 4;
};

/**
 * LRU bounded by decoded memory, not image count: three 4K images fit where
 * a single 8K one might. Always keeps the newest image even if it alone is
 * over budget. Frees ImageBitmap memory immediately on eviction.
 */
class TextureCache {
  private map = new Map<string, TextureSource>();
  private bytes = 0;
  constructor(private readonly maxBytes: number) {}
  get(url: string) {
    return this.map.get(url);
  }
  has(url: string) {
    return this.map.has(url);
  }
  set(url: string, tex: TextureSource) {
    const existing = this.map.get(url);
    if (existing) {
      this.map.delete(url);
      this.bytes -= textureBytes(existing);
    }
    const size = textureBytes(tex);
    while (this.map.size > 0 && this.bytes + size > this.maxBytes) {
      const oldest = this.map.keys().next().value as string;
      const evicted = this.map.get(oldest)!;
      this.map.delete(oldest);
      this.bytes -= textureBytes(evicted);
      if (evicted !== tex && !(evicted instanceof HTMLImageElement)) evicted.close();
    }
    this.map.set(url, tex);
    this.bytes += size;
  }
  touch(url: string) {
    const tex = this.map.get(url);
    if (tex) this.set(url, tex);
  }
}

const MB = 1024 * 1024;
// Decoded 4K ≈ 33 MB, 8K ≈ 134 MB. Low-memory devices keep about one big image.
const deviceMemory = typeof navigator === 'undefined' ? undefined : (navigator as { deviceMemory?: number }).deviceMemory;
const fullCache = new TextureCache(deviceMemory !== undefined && deviceMemory <= 4 ? 80 * MB : 280 * MB);
const previewCache = new TextureCache(40 * MB);

export function getTexture(url: string): TextureSource | undefined {
  return fullCache.get(url) ?? previewCache.get(url);
}

export function hasFullTexture(url: string): boolean {
  return fullCache.has(url);
}

class HttpError extends Error {}

function loadViaImageElement(url: string, signal: AbortSignal): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    const cleanup = () => {
      img.onload = null;
      img.onerror = null;
      signal.removeEventListener('abort', onAbort);
    };
    const onAbort = () => {
      cleanup();
      img.src = '';
      reject(new DOMException('Aborted', 'AbortError'));
    };
    img.onload = () => {
      cleanup();
      img
        .decode()
        .catch(() => undefined)
        .then(() => resolve(img));
    };
    img.onerror = () => {
      cleanup();
      reject(new HttpError(`Failed to load ${url}`));
    };
    signal.addEventListener('abort', onAbort);
    img.src = url;
  });
}

/**
 * fetch + createImageBitmap: download and decode happen entirely off the main
 * thread. Falls back to <img> + decode() on browsers without createImageBitmap.
 */
async function decodeTexture(url: string, signal: AbortSignal): Promise<TextureSource> {
  if (typeof createImageBitmap === 'function') {
    let blob: Blob | null = null;
    try {
      const res = await fetch(url, { signal });
      if (!res.ok) throw new HttpError(`HTTP ${res.status} for ${url}`);
      blob = await res.blob();
    } catch (err) {
      if (signal.aborted || err instanceof HttpError) throw err;
      // network-level failure: let the <img> path try once
    }
    if (blob) {
      try {
        return await createImageBitmap(blob);
      } catch {
        // decoder refused (very old Safari): fall back below
      }
    }
  }
  return loadViaImageElement(url, signal);
}

interface TextureOptions {
  src: string;
  /** Tiny version shown first on the very first load, then replaced by `src`. */
  previewSrc?: string;
  previewOnSwitch?: boolean;
  enabled: boolean;
  onLoaded: () => void;
}

export function usePanoramaTexture({ src, previewSrc, previewOnSwitch, enabled, onLoaded }: TextureOptions) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(() => (fullCache.has(src) ? src : null));
  const [previewReady, setPreviewReady] = useState<string | null>(null);
  const [errorSrc, setErrorSrc] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  const hasError = errorSrc === src;
  const isLoading = enabled && loadedSrc !== src && !hasError;
  // Tour previews are warmed in advance and can cover slower scene downloads.
  const wantPreview = enabled && !!previewSrc && (loadedSrc === null || (!!previewOnSwitch && loadedSrc !== src && !fullCache.has(src)));

  // Full-resolution texture
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();

    if (fullCache.has(src)) {
      fullCache.touch(src);
      queueMicrotask(() => {
        if (controller.signal.aborted) return;
        setLoadedSrc(src);
        onLoaded();
      });
      return () => controller.abort();
    }

    decodeTexture(src, controller.signal)
      .then((tex) => {
        if (controller.signal.aborted) {
          if (!(tex instanceof HTMLImageElement)) tex.close();
          return;
        }
        fullCache.set(src, tex);
        setLoadedSrc(src);
        onLoaded();
      })
      .catch(() => {
        if (!controller.signal.aborted) setErrorSrc(src);
      });

    // Abort in-flight downloads when the user switches away quickly
    return () => controller.abort();
  }, [src, enabled, onLoaded, retryNonce]);

  // Preview texture (first load only)
  useEffect(() => {
    if (!wantPreview || !previewSrc) return;
    const controller = new AbortController();
    if (previewCache.has(previewSrc)) {
      queueMicrotask(() => {
        if (controller.signal.aborted) return;
        setPreviewReady(previewSrc);
        onLoaded();
      });
      return () => controller.abort();
    }
    decodeTexture(previewSrc, controller.signal)
      .then((tex) => {
        if (controller.signal.aborted) return;
        previewCache.set(previewSrc, tex);
        setPreviewReady(previewSrc);
        onLoaded();
      })
      .catch(() => {
        // A missing preview is harmless: the full image still loads
      });
    return () => controller.abort();
  }, [wantPreview, previewSrc, onLoaded]);

  const retry = useCallback(() => {
    setErrorSrc(null);
    setRetryNonce((n) => n + 1);
  }, []);

  // What should be on screen right now
  const displayUrl =
    loadedSrc === src ? src : wantPreview && previewReady === previewSrc ? previewSrc ?? null : null;
  const displayIsPreview = displayUrl !== null && displayUrl !== src;

  return { loadedSrc, isLoading, hasError, retry, displayUrl, displayIsPreview };
}
