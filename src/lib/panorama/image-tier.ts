import { PanoramaImage, PanoramaTiers } from '@/types/project';

export type ImageTier = 'medium' | 'large' | 'full';

interface NavigatorHints {
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string };
}

let cachedTier: ImageTier | null = null;

/**
 * Picks how big a panorama this device should load. Decoded images cost
 * width × height × 4 bytes (8K ≈ 134 MB), so only capable desktops get the full size:
 *
 * - medium (2K): data saver on, a slow connection, or ≤ 2 GB of memory
 * - large  (≤4K): phones, tablets and ordinary screens
 * - full   (≤8K): fine pointer, ≥ 8 GB of memory (or unknown, as on Safari/Firefox)
 *                 and a screen at least 2560 device pixels wide
 */
export function getImageTier(): ImageTier {
  if (cachedTier) return cachedTier;
  if (typeof window === 'undefined') return 'large';

  const nav = navigator as Navigator & NavigatorHints;
  const memory = nav.deviceMemory; // Chromium only, rounded, capped at 8
  const connection = nav.connection;

  let tier: ImageTier;
  if (connection?.saveData || /(^|-)2g$|^3g$/.test(connection?.effectiveType ?? '') || (memory !== undefined && memory <= 2)) {
    tier = 'medium';
  } else {
    const finePointer = window.matchMedia?.('(pointer: fine)').matches ?? false;
    const screenPx = Math.max(window.screen.width, window.screen.height) * (window.devicePixelRatio || 1);
    tier = finePointer && (memory ?? 8) >= 8 && screenPx >= 2560 ? 'full' : 'large';
  }
  cachedTier = tier;
  return tier;
}

export function pickImage(tiers: PanoramaTiers, tier: ImageTier = getImageTier()): PanoramaImage {
  return tiers[tier];
}
