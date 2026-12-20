'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AmenitiesMapConfig, Amenity, MapPoint } from '@/types/amenity';
import { createMapCameraStore } from '@/lib/map/map-camera-store';
import { MapController } from '@/lib/map/map-controller';
import { frameCamera, toScreen } from '@/lib/map/map-projection';
import { renderMap, renderRoute } from '@/lib/map/map-renderer';
import { measureInsets } from '@/lib/map/map-insets';
import { useMapImage } from '@/lib/map/use-map-image';
import { BUTTON_ZOOM, useMapGestures } from '@/lib/map/use-map-gestures';
import { LABELS_ZOOM, MapCamera, TOWER_ZOOM } from '@/lib/map/types';
import { MapPinOverlay, TOWER_PIN_ID } from './MapPinOverlay';
import { MapControls } from './MapControls';
import { MapPicker, PickedMapPoint, useMapPickMode } from './MapPicker';
import { cn } from '@/lib/utils';

/** Route draws itself in over this long once the camera lands. */
const ROUTE_DRAW_MS = 900;
/** Closest the camera goes when framing a place and its route. */
const FRAME_MAX_ZOOM = 4.5;
const START_CAMERA: MapCamera = { x: 0.5, y: 0.5, zoom: 1 };
/** Pins stand above their point; keep this much extra room at the top when framing. */
const PIN_HEIGHT = 56;

interface MapViewerProps {
  config: AmenitiesMapConfig;
  /** Places to show (after category filters). */
  amenities: Amenity[];
  activeAmenity: Amenity | null;
  onSelect: (amenity: Amenity | null) => void;
  /** Called once the opening flight has landed on the tower. */
  onIntroDone?: () => void;
  className?: string;
}

const reducedMotion = () =>
  typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Full route for a place: tower → turns along the road → the place. */
export function routeOf(config: AmenitiesMapConfig, amenity: Amenity): MapPoint[] {
  return [config.tower, ...(amenity.route ?? []), amenity];
}

/**
 * The amenities map: our own engine, built like the 360° viewer. A canvas draws the
 * visible crop of the map image, pins are DOM elements moved every frame, and a
 * MapController handles drag, glide, zoom and flights between places.
 */
export const MapViewer: React.FC<MapViewerProps> = ({ config, amenities, activeAmenity, onSelect, onIntroDone, className }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const controllerRef = useRef<MapController | null>(null);
  const [store] = useState(() => createMapCameraStore(START_CAMERA));
  const image = useMapImage(config.image);
  const pickMode = useMapPickMode();
  const [picks, setPicks] = useState<PickedMapPoint[]>([]);
  const [viewportReady, setViewportReady] = useState(false);

  // Everything the render loop reads, kept in refs so the loop never needs React
  const imageRef = useRef<HTMLImageElement | null>(null);
  const pinEls = useRef(new Map<string, HTMLDivElement>());
  const pinPoints = useRef(new Map<string, MapPoint>());
  const routeRef = useRef<{ points: MapPoint[]; color: string; start: number } | null>(null);

  const world = { width: config.image.full.width, height: config.image.full.height };
  const worldRef = useRef(world);

  // Points for every pin the loop positions: tower, places, picker marks
  useEffect(() => {
    const points = new Map<string, MapPoint>([[TOWER_PIN_ID, config.tower]]);
    config.amenities.forEach((a) => points.set(a.id, a));
    picks.forEach((p) => points.set(p.id, p));
    pinPoints.current = points;
    controllerRef.current?.invalidate();
  }, [config, picks]);

  const drawFrame = useCallback((cam: MapCamera, now: number) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const ctl = controllerRef.current;
    if (!canvas || !ctx || !ctl) return;
    const view = ctl.viewport;
    const dpr = canvas.width / Math.max(1, view.width);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    renderMap(ctx, imageRef.current, cam, view, worldRef.current);

    const route = routeRef.current;
    if (route) {
      const t = Math.min(1, (now - route.start) / ROUTE_DRAW_MS);
      const progress = route.start > now ? 0 : 1 - Math.pow(1 - t, 3);
      renderRoute(ctx, { points: route.points, color: route.color, progress }, cam, view, worldRef.current);
      if (t >= 1) ctl.setAnimating(false);
    }

    // Move the pins with the map
    pinEls.current.forEach((el, id) => {
      const p = pinPoints.current.get(id);
      if (!p) return;
      const s = toScreen(p, cam, view, worldRef.current);
      const visible = s.x > -80 && s.x < view.width + 80 && s.y > -80 && s.y < view.height + 80;
      el.dataset.visible = visible ? 'true' : 'false';
      if (visible) el.style.transform = `translate3d(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px, 0)`;
    });
    if (overlayRef.current) overlayRef.current.dataset.labels = cam.zoom >= LABELS_ZOOM ? 'true' : 'false';
  }, []);

  // Controller + canvas sizing
  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctl = new MapController(START_CAMERA, worldRef.current, store, (cam, now) => drawFrame(cam, now));
    controllerRef.current = ctl;

    const resize = () => {
      const { width, height } = container.getBoundingClientRect();
      if (!width || !height) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctl.setViewport({ width, height });
      setViewportReady(true);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(container);
    return () => {
      observer.disconnect();
      ctl.destroy();
      controllerRef.current = null;
    };
  }, [store, drawFrame]);

  // New image size loaded: redraw
  useEffect(() => {
    imageRef.current = image;
    controllerRef.current?.invalidate();
  }, [image]);

  const towerCamera = useCallback((): MapCamera | null => {
    const ctl = controllerRef.current;
    const container = containerRef.current;
    if (!ctl || !container) return null;
    return frameCamera([config.tower], ctl.viewport, worldRef.current, measureInsets(container), 0, TOWER_ZOOM);
  }, [config.tower]);

  // Opening shot: the whole map, then a flight down to the tower
  const introStarted = useRef(false);
  const onIntroDoneRef = useRef(onIntroDone);
  useEffect(() => {
    onIntroDoneRef.current = onIntroDone;
  });
  // Depends on "an image is ready", not which one: the sharper image arriving must not cancel the flight
  const hasImage = image !== null;
  useEffect(() => {
    if (introStarted.current || !hasImage || !viewportReady) return;
    introStarted.current = true;
    const ctl = controllerRef.current;
    const target = towerCamera();
    if (!ctl || !target) return;
    if (reducedMotion()) {
      ctl.jumpTo(target);
      onIntroDoneRef.current?.();
      return;
    }
    ctl.jumpTo(START_CAMERA);
    let flying = false;
    const timer = setTimeout(() => {
      flying = true;
      ctl.flyTo(target, { duration: 2400 }).then(() => onIntroDoneRef.current?.());
    }, 350);
    return () => {
      clearTimeout(timer);
      // Cancelled before take-off (e.g. dev Strict Mode): let the next run start it again
      if (!flying) introStarted.current = false;
    };
  }, [hasImage, viewportReady, towerCamera]);

  // Selecting a place: fly to frame it with the tower, then draw the route in
  const activeId = activeAmenity?.id ?? null;
  useEffect(() => {
    const ctl = controllerRef.current;
    const container = containerRef.current;
    routeRef.current = null;
    ctl?.setAnimating(false);
    ctl?.invalidate();
    if (!activeAmenity || !ctl || !container) return;

    const points = routeOf(config, activeAmenity);
    const color = config.categories.find((c) => c.id === activeAmenity.category)?.color ?? '#18191B';
    const insets = measureInsets(container);
    insets.top += PIN_HEIGHT;
    const target = frameCamera(points, ctl.viewport, worldRef.current, insets, 72, FRAME_MAX_ZOOM);
    let cancelled = false;
    // Draw the route as soon as the camera has mostly arrived
    routeRef.current = { points, color, start: Infinity };
    ctl.flyTo(target, { instant: reducedMotion() }).then(() => {
      if (cancelled || !routeRef.current) return;
      routeRef.current.start = reducedMotion() ? -ROUTE_DRAW_MS : performance.now();
      ctl.setAnimating(true);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refly only when the selected place changes
  }, [activeId]);

  const registerPin = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) {
      pinEls.current.set(id, el);
      controllerRef.current?.invalidate();
    } else {
      pinEls.current.delete(id);
    }
  }, []);

  const recenter = useCallback(() => {
    const target = towerCamera();
    if (target) controllerRef.current?.flyTo(target, { instant: reducedMotion() });
  }, [towerCamera]);

  const onTap = useCallback(
    (sx: number, sy: number) => {
      const ctl = controllerRef.current;
      if (!ctl) return;
      if (pickMode) {
        const p = ctl.screenToMap(sx, sy);
        setPicks((prev) => [...prev, { id: `pick-${Date.now()}`, x: p.x, y: p.y }]);
      } else {
        onSelect(null);
      }
    },
    [pickMode, onSelect]
  );

  useMapGestures(containerRef, controllerRef, { onTap, onReset: recenter });

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative h-full w-full overflow-hidden bg-[#ECE7DE] touch-none select-none',
        pickMode ? 'cursor-crosshair' : 'cursor-grab data-[dragging=true]:cursor-grabbing',
        className
      )}
      role="application"
      aria-label="Map of amenities around the tower. Drag to move, scroll or pinch to zoom."
    >
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />

      <MapPinOverlay
        tower={config.tower}
        amenities={amenities}
        categories={config.categories}
        activeId={activeId}
        onSelect={onSelect}
        onTowerClick={recenter}
        registerPin={registerPin}
        containerRef={overlayRef}
      />

      {pickMode && (
        <MapPicker
          store={store}
          picks={picks}
          onRemove={(id) => setPicks((prev) => prev.filter((p) => p.id !== id))}
          onClear={() => setPicks([])}
          registerPin={registerPin}
        />
      )}

      <MapControls
        onZoomIn={() => controllerRef.current?.zoomAt(BUTTON_ZOOM)}
        onZoomOut={() => controllerRef.current?.zoomAt(1 / BUTTON_ZOOM)}
        onRecenter={recenter}
        className="absolute right-3 top-3 z-30 sm:right-6 sm:top-6"
      />
    </div>
  );
};
