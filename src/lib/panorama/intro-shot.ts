import { CameraState } from './types';

/**
 * Opening "little planet → landing" shot.
 *
 *  hold:  the panorama as a little planet seen from straight above (stereographic),
 *         turning slowly while the intro screen fades away
 *  land:  the camera lifts to the horizon while the projection unrolls back to a
 *         normal view and zooms in; the spin settles exactly on the start heading
 */
export const INTRO_HOLD_MS = 1100;
export const INTRO_LAND_MS = 3400;
const TOTAL_MS = INTRO_HOLD_MS + INTRO_LAND_MS;

/** Field of view of the planet shot (larger screen axis); the planet fills ~3/4 of the height. */
const PLANET_FOV = 270;
/** How far the planet turns over the whole shot. */
const SPIN_DEG = 150;
const DEG = Math.PI / 180;

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const smootherstep = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);

/**
 * Camera for the shot at `elapsedMs` (null = not started: a still planet).
 * `done` is true once the shot has landed on (endYaw, 0, endFov).
 */
export function introCamera(
  elapsedMs: number | null,
  endYaw: number,
  endFov: number
): CameraState & { done: boolean } {
  const elapsed = elapsedMs ?? 0;
  if (elapsed >= TOTAL_MS) return { hlookat: endYaw, vlookat: 0, fov: endFov, fisheye: 0, done: true };

  // Spin decelerates over the whole shot and stops exactly on the end heading
  const s = elapsed / TOTAL_MS;
  const hlookat = endYaw - SPIN_DEG * (1 - s) * (1 - s);

  const p = smootherstep(clamp01((elapsed - INTRO_HOLD_MS) / INTRO_LAND_MS));
  const fisheye = 1 - p;
  // Never wider than this projection can show (the view must stay inside the eye's horizon)
  const maxFov = (2 * 0.92 * Math.acos(-fisheye)) / DEG;
  const fov = Math.min(PLANET_FOV + (endFov - PLANET_FOV) * p, maxFov);

  return { hlookat, vlookat: -90 * (1 - p), fov, fisheye, done: false };
}
