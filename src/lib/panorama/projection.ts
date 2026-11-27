import { CameraState, MAX_FOV, MIN_FOV } from './types';

/**
 * Shared projection math. The renderer, gestures, physics limits and hotspot
 * overlay all use these helpers so they can never disagree about where a
 * yaw/pitch lands on screen.
 *
 * Texture mapping is done in normalised UV space (u = yaw / 360, v = pitch / verticalCoverage),
 * so an equirectangular image of ANY pixel size works (e.g. 5504x3072, 8000x4000).
 *
 * - 'rectilinear': true perspective (WebGL renderer, matches krpano).
 * - 'linear':      flat crop (Canvas2D fallback renderer).
 *
 * `fov` always describes the LARGER screen dimension (horizontal on landscape,
 * vertical on portrait), so phones don't get a stretched, ultra-tall view.
 */
export type ProjectionMode = 'rectilinear' | 'linear';

const DEG = Math.PI / 180;

export interface ViewFov {
  hfov: number;
  vfov: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
  visible: boolean;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

/** Wraps any angle into [-180, 180). */
export function wrapYaw(deg: number): number {
  return ((((deg + 180) % 360) + 360) % 360) - 180;
}

export function getViewFov(fov: number, width: number, height: number, mode: ProjectionMode): ViewFov {
  if (!width || !height) return { hfov: fov, vfov: fov };
  const ratio = Math.min(width, height) / Math.max(width, height);
  const other =
    mode === 'rectilinear' ? (2 * Math.atan(Math.tan((fov * DEG) / 2) * ratio)) / DEG : fov * ratio;
  return width >= height ? { hfov: fov, vfov: other } : { hfov: other, vfov: fov };
}

/** Largest fov whose vertical extent still fits inside the image's vertical coverage. */
export function getMaxFov(width: number, height: number, mode: ProjectionMode, coverage: number): number {
  const { vfov } = getViewFov(MAX_FOV, width, height, mode);
  const allowed = coverage - 1;
  if (vfov <= allowed) return MAX_FOV;
  return Math.max(MIN_FOV, (MAX_FOV * allowed) / vfov);
}

/** Max |vlookat| so the top/bottom edge of the view never leaves the image. */
export function getVerticalLimit(
  fov: number,
  width: number,
  height: number,
  mode: ProjectionMode,
  coverage: number
): number {
  const { vfov } = getViewFov(fov, width, height, mode);
  return Math.max(0, coverage / 2 - vfov / 2);
}

export function sphereToScreen(
  yaw: number,
  pitch: number,
  camera: CameraState,
  width: number,
  height: number,
  mode: ProjectionMode
): ScreenPoint {
  const { hfov, vfov } = getViewFov(camera.fov, width, height, mode);

  if (mode === 'linear') {
    const dYaw = wrapYaw(yaw - camera.hlookat);
    const dPitch = pitch - camera.vlookat;
    const nx = dYaw / (hfov / 2);
    const ny = dPitch / (vfov / 2);
    return {
      x: ((nx + 1) / 2) * width,
      y: ((1 - ny) / 2) * height,
      visible: Math.abs(nx) <= 1.15 && Math.abs(ny) <= 1.15,
    };
  }

  // World direction of the target
  const lon = yaw * DEG;
  const lat = pitch * DEG;
  const wx = Math.cos(lat) * Math.sin(lon);
  const wy = Math.sin(lat);
  const wz = Math.cos(lat) * Math.cos(lon);

  // Undo camera yaw (about Y)
  const cy = Math.cos(camera.hlookat * DEG);
  const sy = Math.sin(camera.hlookat * DEG);
  const px = wx * cy - wz * sy;
  const pz = wx * sy + wz * cy;

  // Undo camera pitch (about X)
  const cp = Math.cos(camera.vlookat * DEG);
  const sp = Math.sin(camera.vlookat * DEG);
  const cyy = wy * cp - pz * sp;
  const czz = wy * sp + pz * cp;

  if (czz <= 1e-4) return { x: 0, y: 0, visible: false }; // behind the camera

  const nx = px / czz / Math.tan((hfov * DEG) / 2);
  const ny = cyy / czz / Math.tan((vfov * DEG) / 2);
  return {
    x: ((nx + 1) / 2) * width,
    y: ((1 - ny) / 2) * height,
    visible: Math.abs(nx) <= 1.15 && Math.abs(ny) <= 1.15,
  };
}

export function screenToSphere(
  x: number,
  y: number,
  camera: CameraState,
  width: number,
  height: number,
  mode: ProjectionMode
): { yaw: number; pitch: number } {
  const { hfov, vfov } = getViewFov(camera.fov, width, height, mode);
  const nx = (2 * x) / width - 1;
  const ny = 1 - (2 * y) / height;

  if (mode === 'linear') {
    return {
      yaw: wrapYaw(camera.hlookat + (nx * hfov) / 2),
      pitch: camera.vlookat + (ny * vfov) / 2,
    };
  }

  let dx = nx * Math.tan((hfov * DEG) / 2);
  let dy = ny * Math.tan((vfov * DEG) / 2);
  let dz = 1;
  const len = Math.hypot(dx, dy, dz);
  dx /= len;
  dy /= len;
  dz /= len;

  const cp = Math.cos(camera.vlookat * DEG);
  const sp = Math.sin(camera.vlookat * DEG);
  const py = dy * cp + dz * sp;
  const pz = -dy * sp + dz * cp;

  const cy = Math.cos(camera.hlookat * DEG);
  const sy = Math.sin(camera.hlookat * DEG);
  const wx = dx * cy + pz * sy;
  const wz = -dx * sy + pz * cy;

  return {
    yaw: wrapYaw(Math.atan2(wx, wz) / DEG),
    pitch: Math.asin(clamp(py, -1, 1)) / DEG,
  };
}

/** True when the direction (yaw, pitch) is within 90° of where the camera is looking. */
export function isInFrontOfCamera(yaw: number, pitch: number, camera: CameraState): boolean {
  const a = pitch * DEG;
  const b = camera.vlookat * DEG;
  const cos =
    Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos((yaw - camera.hlookat) * DEG);
  return cos > 0.05;
}
