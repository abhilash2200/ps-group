import { CameraState, Dimensions } from './types';

/**
 * High-performance, crash-safe canvas renderer for equirectangular 360 panoramas
 * Handles HiDPI Retina scaling, seamless horizontal 360 wrap-around, and strict integer bounds clamping
 */
export function renderPanoramaToCanvas(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  img: HTMLImageElement,
  dimensions: Dimensions,
  camera: CameraState
): void {
  // Prevent rendering if container or image dimensions are not ready
  if (!dimensions.width || !dimensions.height || !img.naturalWidth || !img.naturalHeight) {
    return;
  }

  const bufferW = canvas.width;
  const bufferH = canvas.height;
  if (bufferW <= 0 || bufferH <= 0) return;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const imgW = img.naturalWidth;
  const imgH = img.naturalHeight;

  // Visible horizontal degrees mapped to field of view for authentic 360 immersion
  const visibleDegX = camera.fov;
  const srcCropW = Math.max(10, Math.min(imgW, (visibleDegX / 360) * imgW));
  const srcCropH = Math.max(10, Math.min(imgH, srcCropW * (bufferH / bufferW)));

  const safeCropW = Math.floor(Math.max(10, Math.min(imgW, srcCropW)));
  const safeCropH = Math.floor(Math.max(10, Math.min(imgH, srcCropH)));

  // Normalized spherical center coordinates
  let centerNormX = ((camera.hlookat + 180) % 360) / 360;
  if (centerNormX < 0) centerNormX += 1;
  const centerNormY = Math.max(0, Math.min(1, (90 - camera.vlookat) / 180));

  const srcCenterX = centerNormX * imgW;
  const srcCenterY = centerNormY * imgH;

  const srcStartX = Math.floor(srcCenterX - safeCropW / 2);
  const safeStartY = Math.floor(Math.max(0, Math.min(imgH - safeCropH, srcCenterY - safeCropH / 2)));

  try {
    // Seamless 360 degree horizontal wrap-around with strict integer pixel boundary clamping
    if (srcStartX < 0) {
      const wrapSrcX = Math.floor(Math.max(0, srcStartX + imgW));
      const wrapSrcW = Math.floor(Math.min(imgW - wrapSrcX, -srcStartX));
      const destW1 = Math.floor((wrapSrcW / safeCropW) * bufferW);

      if (wrapSrcW > 0 && destW1 > 0) {
        ctx.drawImage(img, wrapSrcX, safeStartY, wrapSrcW, safeCropH, 0, 0, destW1, bufferH);
      }
      const remSrcW = Math.floor(Math.min(imgW, safeCropW - wrapSrcW));
      const remDestW = bufferW - destW1;
      if (remSrcW > 0 && remDestW > 0) {
        ctx.drawImage(img, 0, safeStartY, remSrcW, safeCropH, destW1, 0, remDestW, bufferH);
      }
    } else if (srcStartX + safeCropW > imgW) {
      const rightPartW = Math.floor(Math.max(0, imgW - srcStartX));
      const destW1 = Math.floor((rightPartW / safeCropW) * bufferW);

      if (rightPartW > 0 && destW1 > 0) {
        ctx.drawImage(img, srcStartX, safeStartY, rightPartW, safeCropH, 0, 0, destW1, bufferH);
      }
      const remSrcW = Math.floor(Math.min(imgW, safeCropW - rightPartW));
      const remDestW = bufferW - destW1;
      if (remSrcW > 0 && remDestW > 0) {
        ctx.drawImage(img, 0, safeStartY, remSrcW, safeCropH, destW1, 0, remDestW, bufferH);
      }
    } else {
      const safeStartX = Math.floor(Math.max(0, Math.min(imgW - safeCropW, srcStartX)));
      ctx.drawImage(img, safeStartX, safeStartY, safeCropW, safeCropH, 0, 0, bufferW, bufferH);
    }
  } catch {
    // Catch any transient canvas paint issue without interrupting the render loop
  }
}
