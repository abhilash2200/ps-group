import { useState, useEffect } from 'react';

// Bounded texture cache to keep active textures ready without unbounded memory growth
const MAX_CACHE_SIZE = 4;
export const textureCache = new Map<string, HTMLImageElement>();

function cacheTexture(src: string, img: HTMLImageElement) {
  if (textureCache.has(src)) {
    textureCache.delete(src);
  } else if (textureCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = textureCache.keys().next().value;
    if (oldestKey) {
      textureCache.delete(oldestKey);
    }
  }
  textureCache.set(src, img);
}

export function usePanoramaTexture(imageSrc: string, onTextureLoaded: () => void) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(() => {
    return textureCache.has(imageSrc) ? imageSrc : null;
  });

  const isLoading = loadedSrc !== imageSrc;
  const imageLoaded = loadedSrc === imageSrc || textureCache.has(imageSrc);

  useEffect(() => {
    let isCurrent = true;

    if (textureCache.has(imageSrc)) {
      const cachedImg = textureCache.get(imageSrc);
      if (cachedImg) {
        cacheTexture(imageSrc, cachedImg);
      }
      queueMicrotask(() => {
        if (isCurrent) {
          setLoadedSrc(imageSrc);
          onTextureLoaded();
        }
      });
      return;
    }

    const img = new Image();
    img.src = imageSrc;

    const onImageReady = () => {
      if (!isCurrent) return;
      cacheTexture(imageSrc, img);
      setLoadedSrc(imageSrc);
      onTextureLoaded();
    };

    img
      .decode()
      .then(() => onImageReady())
      .catch(() => {
        img.onload = onImageReady;
      });

    img.onerror = () => {
      if (isCurrent) setLoadedSrc(imageSrc);
    };

    return () => {
      isCurrent = false;
      img.onload = null;
      img.onerror = null;
    };
  }, [imageSrc, onTextureLoaded]);

  return { loadedSrc, isLoading, imageLoaded, textureCache };
}
