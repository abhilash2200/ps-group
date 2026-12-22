import { useRef, useState, useCallback } from 'react';
import { createCameraStore } from './camera-store';
import { CameraState, DEFAULT_FOV, DEFAULT_VERTICAL_COVERAGE, Dimensions, MIN_FOV } from './types';
import { ProjectionMode, clamp, getMaxFov, getVerticalLimit, wrapYaw } from './projection';

const FRAME_MS = 1000 / 60;
const LOOK_EASE = 0.16;          // per 60Hz frame
const FOV_EASE = 0.14;           // per 60Hz frame
const INERTIA_DECAY = 0.93;      // per 60Hz frame
const AUTO_ROTATE_DEG = 0.025;   // per 60Hz frame (~1.5°/s, one turn in ~4 min)
const MIN_VELOCITY = 0.0003;     // deg/ms
const SYNC_INTERVAL_MS = 33; // compass / zoom label refresh (~30fps); pins update every frame

/** Converts a per-60Hz-frame easing factor into one for an arbitrary frame length. */
const ease = (perFrame: number, k: number) => 1 - Math.pow(1 - perFrame, k);
const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

interface Flight {
  fromH: number;
  deltaH: number;
  fromV: number;
  toV: number;
  fromFov: number;
  toFov: number;
  start: number; // -1 until the first frame
  duration: number;
}

export function usePanoramaPhysics() {
  // React state for UI (hotspots, zoom pill) – throttled, always settles on the final value
  // Published camera for UI (compass, zoom). Not React state, so the viewer doesn't re-render per frame.
  const [cameraStore] = useState(() => createCameraStore({ hlookat: 0, vlookat: 0, fov: DEFAULT_FOV }));

  const currentHlookatRef = useRef(0);
  const targetHlookatRef = useRef(0);
  const currentVlookatRef = useRef(0);
  const targetVlookatRef = useRef(0);
  const minFovRef = useRef(MIN_FOV);
  const currentFovRef = useRef(DEFAULT_FOV);
  const targetFovRef = useRef(DEFAULT_FOV);

  /** Inertia velocity in degrees per millisecond, same sign convention as the targets. */
  const velocityRef = useRef({ x: 0, y: 0 });
  const isDraggingRef = useRef(false);
  const isAutoRotateRef = useRef(false);
  const isDirtyRef = useRef(true);

  const viewportRef = useRef<Dimensions>({ width: 0, height: 0 });
  const projectionRef = useRef<ProjectionMode>('rectilinear');
  const coverageRef = useRef(DEFAULT_VERTICAL_COVERAGE);

  /** Set by the render loop owner; starts the rAF loop if it is idle. */
  const wakeRef = useRef<(() => void) | null>(null);
  const lastSyncRef = useRef({ time: -Infinity, h: NaN, v: NaN, fov: NaN });
  const flightRef = useRef<Flight | null>(null);

  const requestRender = useCallback(() => {
    isDirtyRef.current = true;
    wakeRef.current?.();
  }, []);

  const getCamera = useCallback(
    (): CameraState => ({
      hlookat: currentHlookatRef.current,
      vlookat: currentVlookatRef.current,
      fov: currentFovRef.current,
    }),
    []
  );

  const syncCamera = useCallback((now: number, force: boolean) => {
    const last = lastSyncRef.current;
    if (!force && now - last.time < SYNC_INTERVAL_MS) return;
    const h = currentHlookatRef.current;
    const v = currentVlookatRef.current;
    const fov = currentFovRef.current;
    if (Math.abs(h - last.h) < 1e-4 && Math.abs(v - last.v) < 1e-4 && Math.abs(fov - last.fov) < 1e-4) return;
    lastSyncRef.current = { time: now, h, v, fov };
    cameraStore.set({ hlookat: h, vlookat: v, fov });
  }, [cameraStore]);

  /** Cinematic camera move (eased, duration scaled by distance unless given). Cancelled by any user input. */
  const flyTo = useCallback(
    (hlookat: number, vlookat: number, fov?: number, durationMs?: number) => {
      const fromH = currentHlookatRef.current;
      const deltaH = wrapYaw(hlookat - fromH);
      const toFov = fov ?? currentFovRef.current;
      const distance = Math.hypot(deltaH, vlookat - currentVlookatRef.current);
      flightRef.current = {
        fromH,
        deltaH,
        fromV: currentVlookatRef.current,
        toV: vlookat,
        fromFov: currentFovRef.current,
        toFov,
        start: -1,
        duration: durationMs ?? clamp(650 + distance * 5, 700, 1600),
      };
      velocityRef.current = { x: 0, y: 0 };
      requestRender();
    },
    [requestRender]
  );

  /** Instant camera move (no easing), e.g. to set up an opening shot. */
  const jumpTo = useCallback(
    (hlookat: number, vlookat: number, fov: number) => {
      flightRef.current = null;
      velocityRef.current = { x: 0, y: 0 };
      currentHlookatRef.current = targetHlookatRef.current = wrapYaw(hlookat);
      currentVlookatRef.current = targetVlookatRef.current = vlookat;
      currentFovRef.current = targetFovRef.current = fov;
      requestRender();
    },
    [requestRender]
  );

  const cancelFlight = useCallback(() => {
    flightRef.current = null;
  }, []);

  /** Advances the camera by `dt` ms. Returns true while anything is still moving. */
  const step = useCallback(
    (dt: number, now: number): boolean => {
      const k = dt / FRAME_MS;

      const flight = flightRef.current;
      if (flight) {
        if (flight.start < 0) flight.start = now;
        const t = Math.min(1, (now - flight.start) / flight.duration);
        const e = easeInOutCubic(t);
        // Write both current and target so the normal easing below is a no-op
        targetHlookatRef.current = flight.fromH + flight.deltaH * e;
        currentHlookatRef.current = targetHlookatRef.current;
        targetVlookatRef.current = flight.fromV + (flight.toV - flight.fromV) * e;
        currentVlookatRef.current = targetVlookatRef.current;
        targetFovRef.current = flight.fromFov + (flight.toFov - flight.fromFov) * e;
        currentFovRef.current = targetFovRef.current;
        if (t >= 1) flightRef.current = null;
        isDirtyRef.current = true;
      }

      const dragging = isDraggingRef.current;
      const autoRotate = isAutoRotateRef.current;
      const vel = velocityRef.current;
      const hasVelocity = !dragging && (Math.abs(vel.x) > MIN_VELOCITY || Math.abs(vel.y) > MIN_VELOCITY);

      if (!dragging) {
        if (autoRotate) targetHlookatRef.current += AUTO_ROTATE_DEG * k;
        if (hasVelocity) {
          targetHlookatRef.current += vel.x * dt;
          targetVlookatRef.current += vel.y * dt;
          const decay = Math.pow(INERTIA_DECAY, k);
          vel.x *= decay;
          vel.y *= decay;
        } else if (vel.x || vel.y) {
          vel.x = 0;
          vel.y = 0;
        }
      }

      const { width, height } = viewportRef.current;
      const mode = projectionRef.current;
      const coverage = coverageRef.current;

      // FOV
      targetFovRef.current = clamp(targetFovRef.current, minFovRef.current, getMaxFov(width, height, mode, coverage));
      const fovDiff = targetFovRef.current - currentFovRef.current;
      const isFovAnimating = Math.abs(fovDiff) > 0.01;
      currentFovRef.current = isFovAnimating
        ? currentFovRef.current + fovDiff * ease(FOV_EASE, k)
        : targetFovRef.current;

      // Yaw (shortest path across the ±180 seam)
      targetHlookatRef.current = wrapYaw(targetHlookatRef.current);
      const hDiff = wrapYaw(targetHlookatRef.current - currentHlookatRef.current);
      const isHAnimating = Math.abs(hDiff) > 0.01;
      currentHlookatRef.current = wrapYaw(
        isHAnimating ? currentHlookatRef.current + hDiff * ease(LOOK_EASE, k) : targetHlookatRef.current
      );

      // Pitch, limited so the view never shows past the image's top/bottom edge
      const vLimit = getVerticalLimit(currentFovRef.current, width, height, mode, coverage);
      targetVlookatRef.current = clamp(targetVlookatRef.current, -vLimit, vLimit);
      const vDiff = targetVlookatRef.current - currentVlookatRef.current;
      const isVAnimating = Math.abs(vDiff) > 0.01;
      currentVlookatRef.current = clamp(
        isVAnimating ? currentVlookatRef.current + vDiff * ease(LOOK_EASE, k) : targetVlookatRef.current,
        -vLimit,
        vLimit
      );

      const active =
        isDirtyRef.current || dragging || autoRotate || hasVelocity || isFovAnimating || isHAnimating || isVAnimating;
      isDirtyRef.current = false;
      syncCamera(now, false);
      return active;
    },
    [syncCamera]
  );

  return {
    cameraStore,
    getCamera,
    currentHlookatRef,
    targetHlookatRef,
    currentVlookatRef,
    targetVlookatRef,
    minFovRef,
    currentFovRef,
    targetFovRef,
    velocityRef,
    isDraggingRef,
    isAutoRotateRef,
    viewportRef,
    projectionRef,
    coverageRef,
    wakeRef,
    requestRender,
    syncCamera,
    step,
    flyTo,
    jumpTo,
    cancelFlight,
  };
}

export type PanoramaPhysics = ReturnType<typeof usePanoramaPhysics>;
