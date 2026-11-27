export const KRPANO_CONTAINER_ID = 'krpano-viewport-container';
export const KRPANO_VIEWER_ID = 'krpano-viewer';

export const MIN_FOV = 28;      // Deep zoom in
export const MAX_FOV = 110;     // Wide panorama overview
export const DEFAULT_FOV = 80;  // Natural immersive perspective

/**
 * Vertical degrees covered by the panorama image (top edge to bottom edge).
 * Images are mapped by normalised UV, so a 3840x2144 (or any size) image is
 * treated as a full 360° x 180° sphere. Lower this for partial panoramas.
 */
export const DEFAULT_VERTICAL_COVERAGE = 180;

export interface CameraState {
  hlookat: number; // -180 to 180 degrees
  vlookat: number; // limited dynamically so the view never leaves the image
  fov: number;     // MIN_FOV to MAX_FOV, across the larger screen dimension
}

export interface Dimensions {
  width: number;
  height: number;
}
