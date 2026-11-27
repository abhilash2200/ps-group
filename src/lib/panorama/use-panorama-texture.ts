import { useState, useEffect, useCallback } from 'react';

// Bounded LRU texture cache (a decoded 5504x3072 image ≈ 68MB, so keep this small for phones)
const MAX_CACHE_SIZE = 3;
export const textureCache = new Map<string, HTMLImageElement>();

function cacheTexture(src: string, img: HTMLImageElement) {
  if (textureCache.has(src)) {
    textureCache.delete(src);
  } else if (textureCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = textureCache.keys().next().value;
    if (oldestKey) textureCache.delete(oldestKey);
  }
  textureCache.set(src, img);
}

export function usePanoramaTexture(imageSrc: string, enabled: boolean, onTextureLoaded: () => void) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(() => (textureCache.has(imageSrc) ? imageSrc : null));
  const [errorSrc, setErrorSrc] = useState<string | null>(null);
  const [retryNonce, setRetryNonce] = useState(0);

  const hasError = errorSrc === imageSrc;
  const isLoading = enabled && loadedSrc !== imageSrc && !hasError;

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    const cached = textureCache.get(imageSrc);
    if (cached) {
      cacheTexture(imageSrc, cached);
      queueMicrotask(() => {
        if (cancelled) return;
        setLoadedSrc(imageSrc);
        onTextureLoaded();
      });
      return () => {
        cancelled = true;
      };
    }

    const img = new Image();
    img.decoding = 'async';
    // Handlers are attached before `src`, so a fast (cached) load can never be missed
    img.onload = () => {
      // decode() keeps the main thread free; if it fails the loaded image is still usable
      img
        .decode()
        .catch(() => undefined)
        .then(() => {
          if (cancelled) return;
          cacheTexture(imageSrc, img);
          setLoadedSrc(imageSrc);
          onTextureLoaded();
        });
    };
    img.onerror = () => {
      if (!cancelled) setErrorSrc(imageSrc);
    };
    img.src = imageSrc;

    return () => {
      cancelled = true;
      img.onload = null;
      img.onerror = null;
    };
  }, [imageSrc, enabled, onTextureLoaded, retryNonce]);

  const retry = useCallback(() => {
    setErrorSrc(null);
    setRetryNonce((n) => n + 1);
  }, []);

  return { loadedSrc, isLoading, hasError, retry };
}
