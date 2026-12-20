import { MapPoint } from '@/types/amenity';
import { MapCamera, Viewport, WorldSize } from './types';
import { scaleOf, toScreen } from './map-projection';

export const MAP_BG = '#ECE7DE';

export interface RouteDrawing {
  points: MapPoint[];
  color: string;
  /** 0–1: how much of the route is drawn (it draws itself in from the tower). */
  progress: number;
}

/**
 * Draws the visible part of the map image onto the canvas (the context is already
 * scaled to CSS pixels). Only the on-screen crop is drawn, so the full image is
 * never scaled as a whole.
 */
export function renderMap(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement | null,
  cam: MapCamera,
  view: Viewport,
  world: WorldSize
): void {
  ctx.fillStyle = MAP_BG;
  ctx.fillRect(0, 0, view.width, view.height);
  if (!image || !image.naturalWidth) return;

  const s = scaleOf(cam, view, world);
  // Visible part of the map, as fractions of the image
  const left = cam.x - view.width / (2 * world.width * s);
  const top = cam.y - view.height / (2 * world.height * s);
  const right = cam.x + view.width / (2 * world.width * s);
  const bottom = cam.y + view.height / (2 * world.height * s);

  const x0 = Math.max(0, left), y0 = Math.max(0, top);
  const x1 = Math.min(1, right), y1 = Math.min(1, bottom);
  if (x1 <= x0 || y1 <= y0) return;

  const iw = image.naturalWidth, ih = image.naturalHeight;
  const dx = ((x0 - left) / (right - left)) * view.width;
  const dy = ((y0 - top) / (bottom - top)) * view.height;
  const dw = ((x1 - x0) / (right - left)) * view.width;
  const dh = ((y1 - y0) / (bottom - top)) * view.height;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  try {
    ctx.drawImage(image, x0 * iw, y0 * ih, (x1 - x0) * iw, (y1 - y0) * ih, dx, dy, dw, dh);
  } catch {
    // Ignore transient paint errors (e.g. image evicted mid-frame)
  }
}

/** Draws a route as a road-style line: white casing, coloured core, then a dashed centre. */
export function renderRoute(
  ctx: CanvasRenderingContext2D,
  route: RouteDrawing,
  cam: MapCamera,
  view: Viewport,
  world: WorldSize
): void {
  const pts = route.points.map((p) => toScreen(p, cam, view, world));
  if (pts.length < 2 || route.progress <= 0) return;

  // Cut the line at `progress` of its length
  const lengths = pts.slice(1).map((p, i) => Math.hypot(p.x - pts[i].x, p.y - pts[i].y));
  let remaining = lengths.reduce((a, b) => a + b, 0) * Math.min(1, route.progress);
  const drawn = [pts[0]];
  for (let i = 0; i < lengths.length && remaining > 0; i++) {
    const a = pts[i], b = pts[i + 1];
    const t = Math.min(1, remaining / (lengths[i] || 1));
    drawn.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
    remaining -= lengths[i];
  }

  const path = new Path2D();
  path.moveTo(drawn[0].x, drawn[0].y);
  for (const p of drawn.slice(1)) path.lineTo(p.x, p.y);

  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.shadowColor = 'rgba(0,0,0,0.25)';
  ctx.shadowBlur = 8;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 11;
  ctx.stroke(path);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = route.color;
  ctx.lineWidth = 6;
  ctx.stroke(path);
  ctx.setLineDash([2, 9]);
  ctx.strokeStyle = 'rgba(255,255,255,0.9)';
  ctx.lineWidth = 2.5;
  ctx.stroke(path);
  ctx.restore();
}
