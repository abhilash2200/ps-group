import { RefObject, useEffect, useRef } from 'react';
import { MapController } from './map-controller';

/** A press that moves less than this (CSS px) is a tap, not a drag. */
const TAP_SLOP = 6;
const TAP_MAX_MS = 350;
const DOUBLE_TAP_MS = 300;
/** Only the last bit of a drag counts towards the flick speed. */
const FLICK_WINDOW_MS = 90;
const KEY_PAN_SPEED = 900; // px/s glide started by an arrow key
const BUTTON_ZOOM = 1.6;

interface GestureOptions {
  /** A tap on the map itself (not on a pin or panel), at screen position (sx, sy). */
  onTap?: (sx: number, sy: number) => void;
  /** Keyboard "0" / "r": back to the start. */
  onReset?: () => void;
}

/**
 * Pointer, wheel and keyboard input for the map: drag to pan with a flick glide,
 * pinch or wheel to zoom around the fingers / cursor, double-tap to zoom in.
 * Presses on elements marked data-map-ui (pins, panels) are left to them.
 */
export function useMapGestures(
  containerRef: RefObject<HTMLElement | null>,
  controllerRef: RefObject<MapController | null>,
  options: GestureOptions
): void {
  const optionsRef = useRef(options);
  useEffect(() => {
    optionsRef.current = options;
  });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const pointers = new Map<number, { x: number; y: number }>();
    let samples: { x: number; y: number; t: number }[] = [];
    let press: { x: number; y: number; t: number; moved: boolean } | null = null;
    let lastTap = { t: 0, x: 0, y: 0 };
    let pinch: { dist: number; mx: number; my: number } | null = null;

    const local = (e: { clientX: number; clientY: number }) => {
      const r = el.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const isUi = (target: EventTarget | null) => target instanceof Element && !!target.closest('[data-map-ui]');
    const ctl = () => controllerRef.current;

    const pinchState = () => {
      const [a, b] = [...pointers.values()];
      return { dist: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
    };

    const onPointerDown = (e: PointerEvent) => {
      if (isUi(e.target) || (e.pointerType === 'mouse' && e.button !== 0)) return;
      el.setPointerCapture(e.pointerId);
      const p = local(e);
      pointers.set(e.pointerId, p);
      ctl()?.stop();
      el.dataset.dragging = 'true';
      if (pointers.size === 1) {
        press = { ...p, t: performance.now(), moved: false };
        samples = [{ ...p, t: performance.now() }];
      } else if (pointers.size === 2) {
        press = null;
        pinch = pinchState();
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      const p = local(e);
      pointers.set(e.pointerId, p);
      const c = ctl();
      if (!c) return;

      if (pointers.size >= 2 && pinch) {
        const next = pinchState();
        c.zoomAtNow(next.dist / (pinch.dist || 1), next.mx, next.my);
        c.panBy(next.mx - pinch.mx, next.my - pinch.my);
        pinch = next;
        return;
      }

      if (press && Math.hypot(p.x - press.x, p.y - press.y) > TAP_SLOP) press.moved = true;
      c.panBy(p.x - prev.x, p.y - prev.y);
      const now = performance.now();
      samples.push({ ...p, t: now });
      samples = samples.filter((s) => now - s.t <= FLICK_WINDOW_MS);
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      const p = local(e);
      pointers.delete(e.pointerId);
      const c = ctl();

      if (pointers.size === 1) {
        // Pinch → one finger left: carry on dragging with it, without a jump
        pinch = null;
        samples = [];
        return;
      }
      if (pointers.size > 0) return;
      delete el.dataset.dragging;
      pinch = null;

      const now = performance.now();
      if (press && !press.moved && now - press.t < TAP_MAX_MS && e.type === 'pointerup') {
        const isDouble = now - lastTap.t < DOUBLE_TAP_MS && Math.hypot(p.x - lastTap.x, p.y - lastTap.y) < 30;
        if (isDouble) {
          c?.zoomAt(2, p.x, p.y);
          lastTap = { t: 0, x: 0, y: 0 };
        } else {
          lastTap = { t: now, x: p.x, y: p.y };
          optionsRef.current.onTap?.(p.x, p.y);
        }
      } else if (samples.length >= 2) {
        const first = samples[0];
        const last = samples[samples.length - 1];
        const dt = (last.t - first.t) / 1000;
        if (dt > 0 && now - last.t < 60) c?.fling((last.x - first.x) / dt, (last.y - first.y) / dt);
      }
      press = null;
      samples = [];
    };

    const onWheel = (e: WheelEvent) => {
      if (isUi(e.target)) return;
      e.preventDefault();
      const p = local(e);
      const lines = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      // Trackpad pinch arrives as a wheel event with ctrlKey and small deltas
      const sensitivity = e.ctrlKey ? 0.012 : 0.0022;
      const factor = Math.exp(-e.deltaY * lines * sensitivity);
      if (e.ctrlKey) ctl()?.zoomAtNow(factor, p.x, p.y);
      else ctl()?.zoomAt(factor, p.x, p.y);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (t && (t.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName))) return;
      const c = ctl();
      if (!c) return;
      const pans: Record<string, [number, number]> = {
        ArrowLeft: [KEY_PAN_SPEED, 0],
        ArrowRight: [-KEY_PAN_SPEED, 0],
        ArrowUp: [0, KEY_PAN_SPEED],
        ArrowDown: [0, -KEY_PAN_SPEED],
      };
      if (pans[e.key]) {
        e.preventDefault();
        c.fling(...pans[e.key]);
      } else if (e.key === '+' || e.key === '=') {
        c.zoomAt(BUTTON_ZOOM);
      } else if (e.key === '-' || e.key === '_') {
        c.zoomAt(1 / BUTTON_ZOOM);
      } else if (e.key === '0' || e.key === 'r' || e.key === 'R') {
        optionsRef.current.onReset?.();
      }
    };

    el.addEventListener('pointerdown', onPointerDown);
    el.addEventListener('pointermove', onPointerMove);
    el.addEventListener('pointerup', onPointerUp);
    el.addEventListener('pointercancel', onPointerUp);
    el.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    return () => {
      el.removeEventListener('pointerdown', onPointerDown);
      el.removeEventListener('pointermove', onPointerMove);
      el.removeEventListener('pointerup', onPointerUp);
      el.removeEventListener('pointercancel', onPointerUp);
      el.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [containerRef, controllerRef]);
}

export { BUTTON_ZOOM };
