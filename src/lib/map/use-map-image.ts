import { useEffect, useState } from 'react';
import { PanoramaTiers } from '@/types/project';
import { pickImage } from '@/lib/panorama/image-tier';

function load(src: string): Promise<HTMLImageElement> {
  const img = new Image();
  img.decoding = 'async';
  img.src = src;
  return img.decode().then(() => img);
}

/**
 * Loads the map image: the small preview first (shown at once), then the size
 * that suits this device (see image-tier.ts). Returns whichever is ready.
 */
export function useMapImage(tiers: PanoramaTiers): HTMLImageElement | null {
  const [image, setImage] = useState<HTMLImageElement | null>(null);

  useEffect(() => {
    let cancelled = false;
    const mainSrc = pickImage(tiers).src;
    let mainShown = false;

    load(tiers.preview.src)
      .then((img) => {
        if (!cancelled && !mainShown) setImage(img);
      })
      .catch(() => {});

    load(mainSrc)
      .then((img) => {
        if (cancelled) return;
        mainShown = true;
        setImage(img);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [tiers]);

  return image;
}
