import { MapPoint } from '@/types/amenity';
import { MapCamera, Viewport, WorldSize } from './types';
import { anchorCamera, clampCamera, scaleOf, toMap } from './map-projection';
import { MapCameraStore } from './map-camera-store';

/** Flick glide: speed left after one second (lower stops sooner). */
const FRICTION_PER_SECOND = 0.012;
/** Below this speed (CSS px/s) a glide stops. */
const MIN_GLIDE_SPEED = 12;
/** How quickly an eased zoom (wheel, buttons) closes on its target, per second. */
const ZOOM_EASE_RATE = 14;

interface Flight {
  from: MapCamera;
  to: MapCamera;
  start: number;
  duration: number;
  /** Extra zoom-out in the middle of a long flight (log scale), so you see where you are going. */
  dip: number;
  resolve?: () => void;
}

interface ZoomEase {
  target: number;
  /** Screen point that stays still while zooming. */
  sx: number;
  sy: number;
}

const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/**
 * Owns the map camera and its motion: dragging, flick glides, eased zoom and
 * Google-Maps-style flights between places. Runs a requestAnimationFrame loop only
 * while something moves, and calls `onFrame` after every camera change.
 */
export class MapController {
  private cam: MapCamera;
  private view: Viewport = { width: 1, height: 1 };
  private world: WorldSize;
  private raf = 0;
  private lastTime = 0;
  private velocity = { x: 0, y: 0 }; // CSS px per second, screen space
  private zoomEase: ZoomEase | null = null;
  private flight: Flight | null = null;
  private extraFrames = false;

  constructor(
    initial: MapCamera,
    world: WorldSize,
    private readonly store: MapCameraStore,
    private readonly onFrame: (cam: MapCamera, now: number) => void
  ) {
    this.cam = initial;
    this.world = world;
  }

  get camera(): MapCamera {
    return this.cam;
  }

  get viewport(): Viewport {
    return this.view;
  }

  get worldSize(): WorldSize {
    return this.world;
  }

  get isMoving(): boolean {
    return this.raf !== 0;
  }

  setViewport(view: Viewport): void {
    this.view = view;
    this.commit(this.cam);
  }

  /** Points on screen (CSS px) → map. */
  screenToMap(sx: number, sy: number): MapPoint {
    return toMap(sx, sy, this.cam, this.view, this.world);
  }

  /** Stop every motion (a new drag or pinch takes over). */
  stop(): void {
    this.velocity = { x: 0, y: 0 };
    this.zoomEase = null;
    this.endFlight();
  }

  /** Move the map with the finger: dx, dy in CSS px. */
  panBy(dx: number, dy: number): void {
    this.endFlight();
    const s = scaleOf(this.cam, this.view, this.world);
    this.commit({
      ...this.cam,
      x: this.cam.x - dx / (this.world.width * s),
      y: this.cam.y - dy / (this.world.height * s),
    });
  }

  /** Glide on after a flick, at vx, vy CSS px per second. */
  fling(vx: number, vy: number): void {
    this.velocity = { x: vx, y: vy };
    this.request();
  }

  /** Zoom by `factor` around screen point (sx, sy) at once (pinch). */
  zoomAtNow(factor: number, sx: number, sy: number): void {
    this.endFlight();
    this.zoomEase = null;
    this.commit(this.zoomedAround(this.cam, this.cam.zoom * factor, sx, sy));
  }

  /** Zoom by `factor` around screen point (sx, sy), eased (wheel, buttons, double-tap). */
  zoomAt(factor: number, sx = this.view.width / 2, sy = this.view.height / 2): void {
    this.endFlight();
    const from = this.zoomEase?.target ?? this.cam.zoom;
    const target = clampCamera({ ...this.cam, zoom: from * factor }, this.view, this.world).zoom;
    this.zoomEase = { target, sx, sy };
    this.request();
  }

  /** Jump straight to a camera. */
  jumpTo(cam: MapCamera): void {
    this.stop();
    this.commit(cam);
  }

  /**
   * Fly to a camera: zooms out on the way when the trip is long, like a map app.
   * Resolves when it lands (or is interrupted).
   */
  flyTo(target: MapCamera, opts: { duration?: number; instant?: boolean } = {}): Promise<void> {
    this.stop();
    const to = clampCamera(target, this.view, this.world);
    if (opts.instant) {
      this.commit(to);
      return Promise.resolve();
    }
    const from = this.cam;
    // Distance in screens, measured at the more zoomed-out end
    const s = scaleOf({ ...from, zoom: Math.min(from.zoom, to.zoom) }, this.view, this.world);
    const screens =
      Math.hypot((to.x - from.x) * this.world.width * s, (to.y - from.y) * this.world.height * s) /
      Math.max(this.view.width, this.view.height);
    const dip = Math.min(Math.log(1 + screens * 0.9), Math.log(Math.max(from.zoom, to.zoom)));
    const duration = opts.duration ?? Math.min(2200, 700 + 520 * Math.log(1 + screens * 2));

    return new Promise((resolve) => {
      this.flight = { from, to, start: performance.now(), duration, dip: Math.max(0, dip), resolve };
      this.request();
    });
  }

  /** Keep drawing frames (e.g. while a route draws itself in), until set false. */
  setAnimating(on: boolean): void {
    this.extraFrames = on;
    if (on) this.request();
  }

  /** Draw one frame without moving (e.g. new image loaded). */
  invalidate(): void {
    this.request();
  }

  destroy(): void {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.endFlight();
  }

  // --- internals ---

  private zoomedAround(cam: MapCamera, zoom: number, sx: number, sy: number): MapCamera {
    const p = toMap(sx, sy, cam, this.view, this.world);
    const z = clampCamera({ ...cam, zoom }, this.view, this.world).zoom;
    return anchorCamera({ ...cam, zoom: z }, p, sx, sy, this.view, this.world);
  }

  private endFlight(): void {
    const resolve = this.flight?.resolve;
    this.flight = null;
    resolve?.();
  }

  private commit(cam: MapCamera): void {
    this.cam = clampCamera(cam, this.view, this.world);
    this.request();
  }

  private request(): void {
    if (this.raf) return;
    this.raf = requestAnimationFrame(this.tick);
  }

  private tick = (now: number): void => {
    this.raf = 0;
    const dt = this.lastTime ? Math.min(0.05, (now - this.lastTime) / 1000) : 1 / 60;
    this.lastTime = now;
    let moving = false;

    if (this.flight) {
      const f = this.flight;
      const t = Math.min(1, (now - f.start) / f.duration);
      const e = easeInOut(t);
      const logZoom = Math.log(f.from.zoom) + (Math.log(f.to.zoom) - Math.log(f.from.zoom)) * e - f.dip * Math.sin(Math.PI * t);
      this.cam = clampCamera(
        { x: f.from.x + (f.to.x - f.from.x) * e, y: f.from.y + (f.to.y - f.from.y) * e, zoom: Math.exp(logZoom) },
        this.view,
        this.world
      );
      if (t >= 1) this.endFlight();
      else moving = true;
    }

    if (this.zoomEase) {
      const { target, sx, sy } = this.zoomEase;
      const k = 1 - Math.exp(-ZOOM_EASE_RATE * dt);
      const next = this.cam.zoom + (target - this.cam.zoom) * k;
      const done = Math.abs(target - next) < target * 0.002;
      this.cam = clampCamera(this.zoomedAround(this.cam, done ? target : next, sx, sy), this.view, this.world);
      if (done) this.zoomEase = null;
      else moving = true;
    }

    const speed = Math.hypot(this.velocity.x, this.velocity.y);
    if (speed > MIN_GLIDE_SPEED) {
      const before = this.cam;
      const s = scaleOf(this.cam, this.view, this.world);
      this.cam = clampCamera(
        {
          ...this.cam,
          x: this.cam.x - (this.velocity.x * dt) / (this.world.width * s),
          y: this.cam.y - (this.velocity.y * dt) / (this.world.height * s),
        },
        this.view,
        this.world
      );
      const decay = Math.pow(FRICTION_PER_SECOND, dt);
      // Hitting an edge stops the glide along that axis
      this.velocity = {
        x: this.cam.x === before.x ? 0 : this.velocity.x * decay,
        y: this.cam.y === before.y ? 0 : this.velocity.y * decay,
      };
      moving = true;
    } else {
      this.velocity = { x: 0, y: 0 };
    }

    this.store.set(this.cam);
    this.onFrame(this.cam, now);
    if (moving || this.extraFrames) this.raf = requestAnimationFrame(this.tick);
    else this.lastTime = 0; // the next motion starts fresh, not with a long gap as its first step
  };
}
