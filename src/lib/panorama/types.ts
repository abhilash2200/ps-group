export const KRPANO_CONTAINER_ID = 'krpano-viewport-container';

export const MIN_FOV = 22;     // Deep telephoto zoom (~3.4x magnification)
export const MAX_FOV = 96;     // Expansive wide-angle panorama
export const DEFAULT_FOV = 75; // Natural human perspective

export interface CameraState {
  hlookat: number; // -180 to 180 degrees
  vlookat: number; // -50 to 50 degrees
  fov: number;     // 22 to 96 degrees
}

export interface Dimensions {
  width: number;
  height: number;
}
