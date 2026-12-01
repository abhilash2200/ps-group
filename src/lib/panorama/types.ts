export const KRPANO_CONTAINER_ID = 'krpano-viewport-container';
export const KRPANO_VIEWER_ID = 'krpano-viewer';

export const MIN_FOV = 28;      // Deep zoom in
export const MAX_FOV = 120;     // Widest overview
/** FOV that the zoom label calls "1.0x". */
export const ZOOM_REFERENCE_FOV = 80;
/** Starting / reset view: wide overview, shown as 0.7x (80 / 0.7 ≈ 114°). */
export const DEFAULT_FOV = Math.round(ZOOM_REFERENCE_FOV / 0.7);

/**
 * Vertical degrees covered by the panorama image (top edge to bottom edge).
 * Images are mapped by normalised UV, so a 5504x3072 (or any size) image is
 * treated as a full 360° x 180° sphere. Lower this for partial panoramas.
 */
export const DEFAULT_VERTICAL_COVERAGE = 180;

export interface CameraState {
  hlookat: number; // -180 to 180 degrees
  vlookat: number; // limited dynamically so the view never leaves the image
  fov: number;     // MIN_FOV to MAX_FOV, across the larger screen dimension
  /** 0 = normal (rectilinear) view, 1 = stereographic "little planet"; values between blend. WebGL only. */
  fisheye?: number;
}

export interface Dimensions {
  width: number;
  height: number;
}
