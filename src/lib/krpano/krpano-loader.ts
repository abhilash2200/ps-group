import { KrpanoEmbedOptions } from '@/types/panorama';

/**
 * Krpano integration layer
 * Provides safe script detection and embedding methods conforming strictly to official krpano documentation.
 *
 * Official krpano JavaScript embedding:
 * - embeds via embedpano({ xml: ..., target: ..., html5: "auto", ... })
 * - viewer script is typically served from /krpano/krpano.js
 */

export const KRPANO_SCRIPT_URL = '/krpano/krpano.js';

let scriptLoadPromise: Promise<boolean> | null = null;

export async function checkKrpanoScriptAvailable(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (typeof window.embedpano === 'function') return true;

  if (scriptLoadPromise) {
    return scriptLoadPromise;
  }

  scriptLoadPromise = new Promise<boolean>((resolve) => {
    // Check if script element already exists
    const existing = document.querySelector(`script[src="${KRPANO_SCRIPT_URL}"]`);
    if (existing) {
      if (typeof window.embedpano === 'function') {
        resolve(true);
      } else {
        existing.addEventListener('load', () => resolve(typeof window.embedpano === 'function'));
        existing.addEventListener('error', () => resolve(false));
      }
      return;
    }

    // Try loading krpano.js if placed in public/krpano/
    const script = document.createElement('script');
    script.src = KRPANO_SCRIPT_URL;
    script.async = true;
    script.onload = () => {
      resolve(typeof window.embedpano === 'function');
    };
    script.onerror = () => {
      // Graceful fallback when user hasn't added licensed krpano files yet
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

export function embedKrpanoViewer(options: KrpanoEmbedOptions): boolean {
  if (typeof window === 'undefined' || typeof window.embedpano !== 'function') {
    return false;
  }

  try {
    window.embedpano(options);
    return true;
  } catch (err) {
    console.warn('[krpano] embed error:', err);
    if (options.onerror) options.onerror(err);
    return false;
  }
}

export function removeKrpanoViewer(targetId: string): void {
  if (typeof window !== 'undefined' && typeof window.removepano === 'function') {
    try {
      window.removepano(targetId);
    } catch {
      // cleanup safety
    }
  }
}
