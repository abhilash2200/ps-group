import { CameraState } from './types';
import { getViewFov, wrapYaw } from './projection';
import { TextureSource, getSourceSize } from './use-panorama-texture';

export const PANORAMA_BG = '#EFECE6';

/**
 * Canvas2D fallback renderer (used only when WebGL is unavailable).
 * Flat ('linear') crop of the equirectangular image. Horizontal and vertical
 * pixels-per-degree are computed separately, so non-2:1 images (5504x3072)
 * are not distorted.
 */
export function renderPanoramaToCanvas(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  img: TextureSource,
  camera: CameraState,
  verticalCoverage: number,
  alpha = 1,
  fillBackground = true
): void {
  const bufferW = canvas.width;
  const bufferH = canvas.height;
  const { width: imgW, height: imgH } = getSourceSize(img);
  if (bufferW <= 0 || bufferH <= 0 || !imgW || !imgH) return;

  ctx.globalAlpha = 1;
  if (fillBackground) {
    ctx.fillStyle = PANORAMA_BG;
    ctx.fillRect(0, 0, bufferW, bufferH);
  }
  ctx.globalAlpha = alpha;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const { hfov, vfov } = getViewFov(camera.fov, bufferW, bufferH, 'linear');
  const pxPerDegX = imgW / 360;
  const pxPerDegY = imgH / verticalCoverage;

  const srcW = Math.min(imgW, hfov * pxPerDegX);
  const srcH = Math.min(imgH, vfov * pxPerDegY);

  const centerX = ((wrapYaw(camera.hlookat) + 180) / 360) * imgW;
  const centerY = (0.5 - camera.vlookat / verticalCoverage) * imgH;

  const startY = Math.max(0, Math.min(imgH - srcH, centerY - srcH / 2));
  let startX = (centerX - srcW / 2) % imgW;
  if (startX < 0) startX += imgW;

  try {
    if (startX + srcW <= imgW) {
      ctx.drawImage(img, startX, startY, srcW, srcH, 0, 0, bufferW, bufferH);
    } else {
      // Seamless wrap across the 360° seam
      const firstW = imgW - startX;
      const destW1 = (firstW / srcW) * bufferW;
      ctx.drawImage(img, startX, startY, firstW, srcH, 0, 0, destW1, bufferH);
      ctx.drawImage(img, 0, startY, srcW - firstW, srcH, destW1, 0, bufferW - destW1, bufferH);
    }
  } catch {
    // Ignore transient paint errors (e.g. image evicted mid-frame)
  }
  ctx.globalAlpha = 1;
}
