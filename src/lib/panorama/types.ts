export const KRPANO_CONTAINER_ID = 'krpano-viewport-container';

export const MIN_FOV = 28;      // ~2.85x deep zoom in
export const MAX_FOV = 110;     // Wide panorama overview
export const DEFAULT_FOV = 80;  // Natural immersive 360° perspective

export interface CameraState {
  hlookat: number; // -180 to 180 degrees
  vlookat: number; // -50 to 50 degrees
  fov: number;     // 22 to 96 degrees
}

export interface Dimensions {
  width: number;
  height: number;
}
