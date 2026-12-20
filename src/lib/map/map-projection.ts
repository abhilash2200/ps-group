import { MapPoint } from '@/types/amenity';
import { Insets, MapCamera, MAX_PIXEL_SCALE, MIN_ZOOM_RANGE, NO_INSETS, Viewport, WorldSize } from './types';

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v));

/** CSS pixels per map pixel at zoom 1: the map just covers the screen. */
export function baseScale(view: Viewport, world: WorldSize): number {
  if (!world.width || !world.height) return 1;
  return Math.max(view.width / world.width, view.height / world.height);
}

/** CSS pixels per map pixel at this camera. */
export function scaleOf(cam: MapCamera, view: Viewport, world: WorldSize): number {
  return baseScale(view, world) * cam.zoom;
}

export function maxZoom(view: Viewport, world: WorldSize): number {
  return Math.max(MIN_ZOOM_RANGE, MAX_PIXEL_SCALE / baseScale(view, world));
}

export function toScreen(p: MapPoint, cam: MapCamera, view: Viewport, world: WorldSize): { x: number; y: number } {
  const s = scaleOf(cam, view, world);
  return {
    x: (p.x - cam.x) * world.width * s + view.width / 2,
    y: (p.y - cam.y) * world.height * s + view.height / 2,
  };
}

export function toMap(sx: number, sy: number, cam: MapCamera, view: Viewport, world: WorldSize): MapPoint {
  const s = scaleOf(cam, view, world);
  return {
    x: cam.x + (sx - view.width / 2) / (world.width * s),
    y: cam.y + (sy - view.height / 2) / (world.height * s),
  };
}

/** Keeps the zoom in range and the screen inside the map (no empty edges). */
export function clampCamera(cam: MapCamera, view: Viewport, world: WorldSize): MapCamera {
  const zoom = clamp(cam.zoom, 1, maxZoom(view, world));
  const s = baseScale(view, world) * zoom;
  const halfW = view.width / (2 * world.width * s);
  const halfH = view.height / (2 * world.height * s);
  return {
    zoom,
    x: halfW >= 0.5 ? 0.5 : clamp(cam.x, halfW, 1 - halfW),
    y: halfH >= 0.5 ? 0.5 : clamp(cam.y, halfH, 1 - halfH),
  };
}

/** Camera that moves `cam` so the map point `p` sits at screen position (sx, sy). */
export function anchorCamera(cam: MapCamera, p: MapPoint, sx: number, sy: number, view: Viewport, world: WorldSize): MapCamera {
  const s = scaleOf(cam, view, world);
  return {
    zoom: cam.zoom,
    x: p.x - (sx - view.width / 2) / (world.width * s),
    y: p.y - (sy - view.height / 2) / (world.height * s),
  };
}

/**
 * Camera that frames all `points` in the part of the screen not covered by panels,
 * with `padding` CSS pixels around them, zoomed in no further than `maxFrameZoom`.
 */
export function frameCamera(
  points: MapPoint[],
  view: Viewport,
  world: WorldSize,
  insets: Insets = NO_INSETS,
  padding = 64,
  maxFrameZoom = Infinity
): MapCamera {
  const xs = points.map((p) => p.x);
  const ys = points.map((p) => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);

  const areaW = Math.max(80, view.width - insets.left - insets.right - padding * 2);
  const areaH = Math.max(80, view.height - insets.top - insets.bottom - padding * 2);
  const spanW = Math.max((maxX - minX) * world.width, 1);
  const spanH = Math.max((maxY - minY) * world.height, 1);
  const s = Math.min(areaW / spanW, areaH / spanH);
  const zoom = clamp(s / baseScale(view, world), 1, Math.min(maxFrameZoom, maxZoom(view, world)));

  // Centre the points in the clear area, which is off-centre when panels cover one side
  const areaCx = insets.left + (view.width - insets.left - insets.right) / 2;
  const areaCy = insets.top + (view.height - insets.top - insets.bottom) / 2;
  const cam = { zoom, x: (minX + maxX) / 2, y: (minY + maxY) / 2 };
  return clampCamera(anchorCamera(cam, cam, areaCx, areaCy, view, world), view, world);
}
