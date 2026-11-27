import { KrpanoEmbedOptions, KrpanoInstance } from '@/types/panorama';

/**
 * Krpano integration layer.
 *
 * Flow: checkKrpanoScriptAvailable() -> embedKrpanoViewer({ xml: null, onready })
 *       -> loadKrpanoPanorama(krpano, buildPanoramaXml(...)) for every image change
 *       -> removeKrpanoViewer(viewerId) on unmount.
 */

export const KRPANO_SCRIPT_URL = '/krpano/krpano.js';

/**
 * krpano is opt-in: set NEXT_PUBLIC_KRPANO_ENABLED=true (e.g. in .env.local) once the
 * licensed krpano.js is in public/krpano/. When off, no request is made (no 404) and
 * the built-in WebGL engine is used straight away.
 */
export const KRPANO_ENABLED = process.env.NEXT_PUBLIC_KRPANO_ENABLED === 'true';

let scriptLoadPromise: Promise<boolean> | null = null;

export async function checkKrpanoScriptAvailable(): Promise<boolean> {
  if (typeof window === 'undefined') return false;
  if (typeof window.embedpano === 'function') return true;
  if (!KRPANO_ENABLED) return false;
  if (scriptLoadPromise) return scriptLoadPromise;

  scriptLoadPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector(`script[src="${KRPANO_SCRIPT_URL}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(typeof window.embedpano === 'function'));
      existing.addEventListener('error', () => resolve(false));
      return;
    }

    const script = document.createElement('script');
    script.src = KRPANO_SCRIPT_URL;
    script.async = true;
    script.onload = () => resolve(typeof window.embedpano === 'function');
    // Graceful fallback when the licensed krpano files haven't been added yet
    script.onerror = () => {
      script.remove();
      resolve(false);
    };
    document.head.appendChild(script);
  });

  return scriptLoadPromise;
}

export function embedKrpanoViewer(options: KrpanoEmbedOptions): boolean {
  if (typeof window === 'undefined' || typeof window.embedpano !== 'function') return false;
  try {
    window.embedpano(options);
    return true;
  } catch (err) {
    console.warn('[krpano] embed error:', err);
    options.onerror?.(err);
    return false;
  }
}

/** `viewerId` is the `id` passed to embedpano (not the target container id). */
export function removeKrpanoViewer(viewerId: string): void {
  if (typeof window === 'undefined' || typeof window.removepano !== 'function') return;
  try {
    window.removepano(viewerId);
  } catch {
    // cleanup safety
  }
}

const escapeAttr = (value: string | number) =>
  String(value).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export interface PanoramaXmlOptions {
  imageUrl: string;
  hlookat: number;
  vlookat: number;
  fov: number;
  minFov: number;
  maxFov: number;
  /** Vertical degrees covered by the image. Set explicitly so non-2:1 images (5504x3072) map to a full sphere. */
  verticalCoverage: number;
}

export function buildPanoramaXml(o: PanoramaXmlOptions): string {
  return `<krpano>
  <view hlookat="${escapeAttr(o.hlookat)}" vlookat="${escapeAttr(o.vlookat)}" fov="${escapeAttr(o.fov)}" fovtype="MFOV" fovmin="${escapeAttr(o.minFov)}" fovmax="${escapeAttr(o.maxFov)}" limitview="auto" />
  <image hfov="360" vfov="${escapeAttr(o.verticalCoverage)}" voffset="0">
    <sphere url="${escapeAttr(o.imageUrl)}" />
  </image>
  <autorotate enabled="false" waittime="0" speed="4.8" />
</krpano>`;
}

/**
 * Loads a panorama into a running krpano viewer.
 * keepView = true keeps the current camera when switching floors / time of day.
 */
export function loadKrpanoPanorama(krpano: KrpanoInstance, xml: string, keepView: boolean): void {
  try {
    const flags = keepView ? 'KEEPVIEW' : 'null';
    krpano.call(`loadxml(${escape(xml)}, null, ${flags}, BLEND(0.5));`);
  } catch (err) {
    console.warn('[krpano] loadxml error:', err);
  }
}
