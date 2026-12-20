/**
 * Map camera. Positions are fractions of the map image (0–1), so the camera does not
 * depend on which image size (preview, 4K, full) is on screen.
 */
export interface MapCamera {
  /** Point of the map at the centre of the screen. */
  x: number;
  y: number;
  /** 1 = the whole screen is just covered by the map (most zoomed out); larger = closer. */
  zoom: number;
}

/** Screen size in CSS pixels. */
export interface Viewport {
  width: number;
  height: number;
}

/** Map image size in pixels (its full size; smaller tiers are scaled to match). */
export interface WorldSize {
  width: number;
  height: number;
}

/** Screen space covered by panels along each edge, kept clear when framing places. */
export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

export const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };

/** Closest zoom: this many CSS pixels per pixel of the full map image. */
export const MAX_PIXEL_SCALE = 1.6;
/** Never allow less zoom-in range than this, even on a very low-resolution image. */
export const MIN_ZOOM_RANGE = 2.5;
/** Zoom the map opens at, around the tower. */
export const TOWER_ZOOM = 2.4;
/** Above this zoom every place shows its name, not just the one hovered or selected. */
export const LABELS_ZOOM = 2.8;
