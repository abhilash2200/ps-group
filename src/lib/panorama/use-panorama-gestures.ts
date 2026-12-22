import React, { useRef, useState, useEffect, useCallback } from 'react';
import { DEFAULT_FOV } from './types';
import { getViewFov, screenToSphere } from './projection';
import type { PanoramaPhysics } from './use-panorama-physics';

interface GestureOptions {
  containerRef: React.RefObject<HTMLDivElement | null>;
  physics: PanoramaPhysics;
  /** false while krpano owns input (it has its own mouse/touch/keyboard handling) */
  enabled: boolean;
  onResetView?: () => void;
  setIsAutoRotate: React.Dispatch<React.SetStateAction<boolean>>;
  /** '?' key */
  onToggleHelp?: () => void;
  /** 'H' key */
  onToggleHotspots?: () => void;
}

interface PointerInfo {
  x: number;
  y: number;
}

type DeviceOrientationEventWithPermission = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>;
};

type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
};
type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

const DEG = Math.PI / 180;
const VIEW_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-', '_', '0', 'r', 'R'];
const EXTRA_KEYS = ['f', 'F', ' ', '?', 'h', 'H'];

/** Elements marked data-pano-ui (hotspot pins, cards, controls) never start a drag. */
const isUiTarget = (target: EventTarget | null) =>
  target instanceof Element && !!target.closest('[data-pano-ui], button, a, input, select, textarea');

const isEditableTarget = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName));

const getFullscreenElement = () => {
  const doc = document as FullscreenDocument;
  return document.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
};

/**
 * Device orientation (intrinsic Z-X'-Y'' Euler angles) -> the yaw/pitch the
 * back camera is pointing at. Independent of screen orientation.
 */
function orientationToLook(alpha: number, beta: number, gamma: number) {
  const a = alpha * DEG;
  const b = beta * DEG;
  const g = gamma * DEG;
  const x1 = -Math.sin(g);
  const y1 = Math.cos(g) * Math.sin(b);
  const z1 = -Math.cos(g) * Math.cos(b);
  const x = x1 * Math.cos(a) - y1 * Math.sin(a);
  const y = x1 * Math.sin(a) + y1 * Math.cos(a);
  return {
    yaw: Math.atan2(x, y) / DEG,
    pitch: Math.asin(Math.max(-1, Math.min(1, z1))) / DEG,
  };
}

export function usePanoramaGestures({
  containerRef,
  physics,
  enabled,
  onResetView,
  setIsAutoRotate,
  onToggleHelp,
  onToggleHotspots,
}: GestureOptions) {
  const {
    targetHlookatRef,
    targetVlookatRef,
    targetFovRef,
    currentFovRef,
    velocityRef,
    isDraggingRef,
    viewportRef,
    projectionRef,
    getCamera,
    requestRender,
    cancelFlight,
  } = physics;

  const pointersRef = useRef(new Map<number, PointerInfo>());
  const lastMoveRef = useRef({ x: 0, y: 0, time: 0 });
  const pinchRef = useRef<{ dist: number; fov: number } | null>(null);

  const [gyroscopeAvailable, setGyroscopeAvailable] = useState(false);
  const [gyroscopeActive, setGyroscopeActive] = useState(false);
  const gyroActiveRef = useRef(false);
  const gyroOffsetRef = useRef<number | null>(null);

  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [pseudoFullscreen, setPseudoFullscreen] = useState(false);
  const isFullscreen = nativeFullscreen || pseudoFullscreen;

  const onResetViewRef = useRef(onResetView);
  const onToggleHelpRef = useRef(onToggleHelp);
  const onToggleHotspotsRef = useRef(onToggleHotspots);
  useEffect(() => {
    onResetViewRef.current = onResetView;
    onToggleHelpRef.current = onToggleHelp;
    onToggleHotspotsRef.current = onToggleHotspots;
  });

  // ---------- Pointer: drag (1 pointer) + pinch (2 pointers) ----------

  const pinchDistance = () => {
    const [a, b] = Array.from(pointersRef.current.values());
    return Math.hypot(a.x - b.x, a.y - b.y) || 1;
  };

  const beginDrag = (x: number, y: number) => {
    isDraggingRef.current = true;
    lastMoveRef.current = { x, y, time: performance.now() };
    velocityRef.current = { x: 0, y: 0 };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!enabled || isUiTarget(e.target)) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // pointer may already be gone
    }
    e.currentTarget.focus({ preventScroll: true });
    cancelFlight();
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    setIsAutoRotate(false);

    if (pointersRef.current.size === 1) {
      beginDrag(e.clientX, e.clientY);
    } else if (pointersRef.current.size === 2) {
      // Second finger: switch from drag to pinch
      isDraggingRef.current = false;
      velocityRef.current = { x: 0, y: 0 };
      pinchRef.current = { dist: pinchDistance(), fov: targetFovRef.current };
    }
    requestRender();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const pointer = pointersRef.current.get(e.pointerId);
    if (!pointer) return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;

    if (pointersRef.current.size >= 2 && pinchRef.current) {
      targetFovRef.current = pinchRef.current.fov * (pinchRef.current.dist / pinchDistance());
      requestRender();
      return;
    }
    if (!isDraggingRef.current) return;

    const { width, height } = viewportRef.current;
    if (!width || !height) return;
    const now = performance.now();
    const last = lastMoveRef.current;
    const dx = e.clientX - last.x;
    const dy = e.clientY - last.y;
    const dt = Math.max(1, now - last.time);
    lastMoveRef.current = { x: e.clientX, y: e.clientY, time: now };

    const { hfov, vfov } = getViewFov(currentFovRef.current, width, height, projectionRef.current);
    const degX = -(dx / width) * hfov;
    const degY = (dy / height) * vfov;

    if (gyroActiveRef.current) {
      // In gyro mode, horizontal drag re-centres the heading; pitch follows the device
      gyroOffsetRef.current = (gyroOffsetRef.current ?? 0) + degX;
      targetHlookatRef.current += degX;
    } else {
      targetHlookatRef.current += degX;
      targetVlookatRef.current += degY;
      // Smoothed release velocity (deg/ms), same sign as the movement
      const v = velocityRef.current;
      v.x = v.x * 0.4 + (degX / dt) * 0.75 * 0.6;
      v.y = v.y * 0.4 + (degY / dt) * 0.75 * 0.6;
    }
    requestRender();
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.delete(e.pointerId);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // already released
    }

    if (pointersRef.current.size === 1) {
      // Pinch ended with one finger still down: continue dragging from it
      pinchRef.current = null;
      const [remaining] = Array.from(pointersRef.current.values());
      beginDrag(remaining.x, remaining.y);
    } else if (pointersRef.current.size === 0) {
      pinchRef.current = null;
      isDraggingRef.current = false;
      // Pointer held still before release, or gyro mode: no inertia fling
      if (performance.now() - lastMoveRef.current.time > 80 || gyroActiveRef.current) {
        velocityRef.current = { x: 0, y: 0 };
      }
    }
    requestRender();
  };

  // ---------- Double click: zoom into the clicked point ----------

  const handleDoubleClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!enabled || isUiTarget(e.target)) return;
    cancelFlight();
    if (targetFovRef.current <= 45) {
      targetFovRef.current = DEFAULT_FOV;
    } else {
      const rect = e.currentTarget.getBoundingClientRect();
      const { width, height } = viewportRef.current;
      if (width && height) {
        const point = screenToSphere(
          e.clientX - rect.left,
          e.clientY - rect.top,
          getCamera(),
          width,
          height,
          projectionRef.current
        );
        targetHlookatRef.current = point.yaw;
        targetVlookatRef.current = point.pitch;
      }
      targetFovRef.current = 32;
    }
    velocityRef.current = { x: 0, y: 0 };
    requestRender();
  };

  // ---------- Wheel (native, non-passive so the page doesn't scroll) ----------

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !enabled) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      cancelFlight();
      setIsAutoRotate(false);
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      const delta = Math.max(-150, Math.min(150, e.deltaY * unit));
      targetFovRef.current *= Math.exp(delta * 0.0015);
      requestRender();
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, [containerRef, enabled, targetFovRef, requestRender, cancelFlight, setIsAutoRotate]);

  // ---------- Buttons ----------

  const handleZoomIn = useCallback(() => {
    cancelFlight();
    setIsAutoRotate(false);
    targetFovRef.current -= Math.min(12, targetFovRef.current * 0.25);
    requestRender();
  }, [targetFovRef, requestRender, cancelFlight, setIsAutoRotate]);

  const handleZoomOut = useCallback(() => {
    cancelFlight();
    setIsAutoRotate(false);
    targetFovRef.current += Math.min(12, targetFovRef.current / 3);
    requestRender();
  }, [targetFovRef, requestRender, cancelFlight, setIsAutoRotate]);

  /** Absolute zoom (zoom slider). */
  const handleSetFov = useCallback(
    (fov: number) => {
      cancelFlight();
      targetFovRef.current = fov;
      requestRender();
    },
    [targetFovRef, requestRender, cancelFlight]
  );

  const handleResetView = useCallback(() => {
    cancelFlight();
    targetHlookatRef.current = 0;
    targetVlookatRef.current = 0;
    targetFovRef.current = DEFAULT_FOV;
    velocityRef.current = { x: 0, y: 0 };
    if (gyroActiveRef.current) gyroOffsetRef.current = null; // re-anchor heading
    onResetViewRef.current?.();
    requestRender();
  }, [targetHlookatRef, targetVlookatRef, targetFovRef, velocityRef, requestRender, cancelFlight]);

  /** Arrow buttons: nudge the view by degrees (positive = right / up). */
  const handlePan = useCallback(
    (dYaw: number, dPitch: number) => {
      cancelFlight();
      setIsAutoRotate(false);
      velocityRef.current = { x: 0, y: 0 };
      targetHlookatRef.current += dYaw;
      if (gyroActiveRef.current) {
        gyroOffsetRef.current = (gyroOffsetRef.current ?? 0) + dYaw; // pitch follows the device
      } else {
        targetVlookatRef.current += dPitch;
      }
      requestRender();
    },
    [targetHlookatRef, targetVlookatRef, velocityRef, requestRender, cancelFlight, setIsAutoRotate]
  );

  const handleResetZoom = useCallback(() => {
    cancelFlight();
    targetFovRef.current = DEFAULT_FOV;
    requestRender();
  }, [targetFovRef, requestRender, cancelFlight]);

  // ---------- Fullscreen (native, webkit, or CSS fallback for iPhone) ----------

  useEffect(() => {
    const onChange = () => {
      setNativeFullscreen(!!getFullscreenElement());
      requestRender();
    };
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange);
    };
  }, [requestRender]);

  useEffect(() => {
    if (!pseudoFullscreen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPseudoFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [pseudoFullscreen]);

  // Fullscreen the whole page (not just the canvas) so the floor / time-of-day bar stays usable
  const handleToggleFullscreen = useCallback(() => {
    const el = document.documentElement as FullscreenElement;
    const doc = document as FullscreenDocument;

    if (nativeFullscreen) {
      const exit = document.exitFullscreen?.bind(document) ?? doc.webkitExitFullscreen?.bind(doc);
      Promise.resolve(exit?.()).catch(() => {});
      return;
    }
    if (pseudoFullscreen) {
      setPseudoFullscreen(false);
      return;
    }
    const request = el.requestFullscreen?.bind(el) ?? el.webkitRequestFullscreen?.bind(el);
    if (!request) {
      setPseudoFullscreen(true);
      return;
    }
    Promise.resolve(request()).catch(() => setPseudoFullscreen(true));
  }, [nativeFullscreen, pseudoFullscreen]);

  // ---------- Keyboard (only while the viewer has focus) ----------

  useEffect(() => {
    const el = containerRef.current;
    if (!el || !enabled) return;
    const onKeyDown = (e: KeyboardEvent) => {
      // Leave browser shortcuts (Cmd/Ctrl +/-/0) and form fields alone
      if (e.metaKey || e.ctrlKey || e.altKey || isEditableTarget(e.target)) return;
      // Space/Enter on a focused button or slider should activate that control
      if (isUiTarget(e.target) && (e.key === ' ' || e.key === 'Enter')) return;
      if (EXTRA_KEYS.includes(e.key)) {
        e.preventDefault();
        if (e.key === 'f' || e.key === 'F') handleToggleFullscreen();
        else if (e.key === ' ') setIsAutoRotate((prev) => !prev);
        else if (e.key === 'h' || e.key === 'H') onToggleHotspotsRef.current?.();
        else onToggleHelpRef.current?.();
        return;
      }
      if (!VIEW_KEYS.includes(e.key)) return;
      e.preventDefault();
      cancelFlight();
      setIsAutoRotate(false);
      switch (e.key) {
        case 'ArrowLeft':
          targetHlookatRef.current -= 8;
          break;
        case 'ArrowRight':
          targetHlookatRef.current += 8;
          break;
        case 'ArrowUp':
          targetVlookatRef.current += 6;
          break;
        case 'ArrowDown':
          targetVlookatRef.current -= 6;
          break;
        case '+':
        case '=':
          targetFovRef.current -= Math.min(8, targetFovRef.current * 0.2);
          break;
        case '-':
        case '_':
          targetFovRef.current += Math.min(8, targetFovRef.current / 4);
          break;
        default:
          handleResetView();
          return;
      }
      requestRender();
    };
    el.addEventListener('keydown', onKeyDown);
    return () => el.removeEventListener('keydown', onKeyDown);
  }, [
    containerRef,
    enabled,
    targetHlookatRef,
    targetVlookatRef,
    targetFovRef,
    handleResetView,
    handleToggleFullscreen,
    requestRender,
    setIsAutoRotate,
    cancelFlight,
  ]);

  // ---------- Gyroscope ----------

  useEffect(() => {
    // Only offer gyro on touch devices; desktop browsers expose the API without a sensor
    const timer = setTimeout(() => {
      const coarse = window.matchMedia?.('(pointer: coarse)').matches;
      setGyroscopeAvailable(enabled && !!coarse && 'DeviceOrientationEvent' in window);
    }, 0);
    return () => clearTimeout(timer);
  }, [enabled]);

  const toggleGyroscope = useCallback(async () => {
    if (gyroscopeActive) {
      setGyroscopeActive(false);
      return;
    }
    // iOS 13+ requires an explicit permission request from a user gesture
    const DOE = window.DeviceOrientationEvent as DeviceOrientationEventWithPermission | undefined;
    if (DOE && typeof DOE.requestPermission === 'function') {
      try {
        if ((await DOE.requestPermission()) !== 'granted') return;
      } catch {
        return;
      }
    }
    setGyroscopeActive(true);
  }, [gyroscopeActive]);

  useEffect(() => {
    if (!gyroscopeActive || !enabled) return;
    gyroActiveRef.current = true;
    gyroOffsetRef.current = null;
    velocityRef.current = { x: 0, y: 0 };
    setIsAutoRotate(false);
    let received = false;

    const onOrientation = (e: DeviceOrientationEvent) => {
      if (e.alpha == null || e.beta == null || e.gamma == null) return;
      received = true;
      cancelFlight();
      const { yaw, pitch } = orientationToLook(e.alpha, e.beta, e.gamma);
      if (gyroOffsetRef.current === null) {
        // Anchor: keep the current heading when gyro is switched on
        gyroOffsetRef.current = getCamera().hlookat - yaw;
      }
      targetHlookatRef.current = yaw + gyroOffsetRef.current;
      targetVlookatRef.current = pitch;
      requestRender();
    };

    window.addEventListener('deviceorientation', onOrientation);
    // No sensor data arriving -> the device has no gyroscope; turn the mode back off
    const timeout = setTimeout(() => {
      if (!received) setGyroscopeActive(false);
    }, 1500);

    return () => {
      gyroActiveRef.current = false;
      clearTimeout(timeout);
      window.removeEventListener('deviceorientation', onOrientation);
    };
  }, [
    gyroscopeActive,
    enabled,
    getCamera,
    targetHlookatRef,
    targetVlookatRef,
    velocityRef,
    requestRender,
    setIsAutoRotate,
    cancelFlight,
  ]);

  return {
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleDoubleClick,
    handleZoomIn,
    handleZoomOut,
    handleResetView,
    handleResetZoom,
    handleSetFov,
    handlePan,
    handleToggleFullscreen,
    gyroscopeAvailable,
    gyroscopeActive: gyroscopeActive && enabled,
    toggleGyroscope,
    isFullscreen,
  };
}
