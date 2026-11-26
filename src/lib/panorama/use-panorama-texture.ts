import { useState, useEffect } from 'react';

// In-memory texture cache to prevent re-fetching and re-decoding across views
export const textureCache = new Map<string, HTMLImageElement>();

export function usePanoramaTexture(imageSrc: string, onTextureLoaded: () => void) {
  const [loadedSrc, setLoadedSrc] = useState<string | null>(() => {
    return textureCache.has(imageSrc) ? imageSrc : null;
  });

  const isLoading = loadedSrc !== imageSrc;
  const imageLoaded = loadedSrc === imageSrc || textureCache.has(imageSrc);

  useEffect(() => {
    let isCurrent = true;

    if (textureCache.has(imageSrc)) {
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
      textureCache.set(imageSrc, img);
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
