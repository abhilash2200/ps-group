import { CameraState, Dimensions } from './types';

/**
 * High-performance canvas renderer for equirectangular 360 panoramas
 * Handles HiDPI Retina scaling, seamless horizontal 360 wrap-around, and high quality filtering
 */
export function renderPanoramaToCanvas(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  dimensions: Dimensions,
  camera: CameraState
): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2.0);
  const displayW = dimensions.width || 1280;
  const displayH = dimensions.height || 720;

  const bufferW = Math.round(displayW * dpr);
  const bufferH = Math.round(displayH * dpr);

  if (canvas.width !== bufferW || canvas.height !== bufferH) {
    canvas.width = bufferW;
    canvas.height = bufferH;
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const imgW = img.naturalWidth || 8192;
  const imgH = img.naturalHeight || 4096;

  // Normalized spherical center coordinates
  const centerNormX = ((camera.hlookat + 180) % 360) / 360;
  const centerNormY = (90 - camera.vlookat) / 180;

  // Visible degrees mapped to aspect ratio
  const visibleDegX = camera.fov;
  const visibleDegY = (camera.fov * bufferH) / bufferW;

  const srcCropW = (visibleDegX / 360) * imgW;
  const srcCropH = (visibleDegY / 180) * imgH;

  const srcCenterX = centerNormX * imgW;
  const srcCenterY = centerNormY * imgH;

  const srcStartX = srcCenterX - srcCropW / 2;
  const srcStartY = Math.max(0, Math.min(imgH - srcCropH, srcCenterY - srcCropH / 2));

  // Seamless 360 degree horizontal wrap-around
  if (srcStartX < 0) {
    const wrapSrcX = srcStartX + imgW;
    const wrapSrcW = -srcStartX;
    const destW1 = (wrapSrcW / srcCropW) * bufferW;

    ctx.drawImage(img, wrapSrcX, srcStartY, wrapSrcW, srcCropH, 0, 0, destW1, bufferH);
    ctx.drawImage(img, 0, srcStartY, srcCropW - wrapSrcW, srcCropH, destW1, 0, bufferW - destW1, bufferH);
  } else if (srcStartX + srcCropW > imgW) {
    const rightPartW = imgW - srcStartX;
    const destW1 = (rightPartW / srcCropW) * bufferW;

    ctx.drawImage(img, srcStartX, srcStartY, rightPartW, srcCropH, 0, 0, destW1, bufferH);
    ctx.drawImage(img, 0, srcStartY, srcCropW - rightPartW, srcCropH, destW1, 0, bufferW - destW1, bufferH);
  } else {
    ctx.drawImage(img, srcStartX, srcStartY, srcCropW, srcCropH, 0, 0, bufferW, bufferH);
  }
}
