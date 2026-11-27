'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Hotspot, TimeOfDay } from '@/types/project';
import { HotspotOverlay } from '@/components/panorama/HotspotOverlay';
import { ControlsPanel, ViewerControls } from '@/components/panorama/ViewerControls';
import { Compass } from '@/components/panorama/Compass';
import { ViewGuide } from '@/components/panorama/ViewGuide';
import {
  KRPANO_ENABLED,
  buildPanoramaXml,
  checkKrpanoScriptAvailable,
  embedKrpanoViewer,
  loadKrpanoPanorama,
  removeKrpanoViewer,
} from '@/lib/krpano/krpano-loader';
import { KrpanoInstance } from '@/types/panorama';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  CameraState,
  DEFAULT_FOV,
  DEFAULT_VERTICAL_COVERAGE,
  Dimensions,
  KRPANO_CONTAINER_ID,
  KRPANO_VIEWER_ID,
  MAX_FOV,
  MIN_FOV,
} from '@/lib/panorama/types';
import {
  ProjectionMode,
  ScreenPoint,
  clamp,
  getViewFov,
  isInFrontOfCamera,
  sphereToScreen,
  wrapYaw,
} from '@/lib/panorama/projection';
import { createPanoramaRenderer, PanoramaRenderer } from '@/lib/panorama/renderer';
import { PANORAMA_BG } from '@/lib/panorama/canvas-renderer';
import { textureCache, usePanoramaTexture } from '@/lib/panorama/use-panorama-texture';
import { usePanoramaPhysics } from '@/lib/panorama/use-panorama-physics';
import { usePanoramaGestures } from '@/lib/panorama/use-panorama-gestures';

interface PanoramaViewerProps {
  imageSrc: string;
  floorLabel: string;
  elevation: string;
  timeOfDay: TimeOfDay;
  hotspots: Hotspot[];
  activeHotspot: Hotspot | null;
  onSelectHotspot: (hotspot: Hotspot | null) => void;
  /** Vertical degrees the image covers (default 180 = full sphere, any image size). */
  verticalCoverage?: number;
  /** Images likely to be shown next (e.g. the other times of day) – fetched in the background. */
  preloadSrcs?: string[];
  /** Panorama yaw (degrees) that faces true north – drives the compass. */
  northYaw?: number;
  className?: string;
}

type KrpanoStatus = 'checking' | 'ready' | 'unavailable';

/** Crossfade timings (ms). Time-of-day is slower so it reads as the light changing. */
const FADE_FIRST_LOAD_MS = 700;
const FADE_TIME_OF_DAY_MS = 1600;
const FADE_FLOOR_MS = 1100;

/**
 * Caps the GPU workload on very large screens. 4K (3840x2160) so fullscreen on
 * Retina/HiDPI displays renders at native resolution instead of being upscaled.
 */
const MAX_RENDER_PIXELS = 3840 * 2160;

export const PanoramaViewer: React.FC<PanoramaViewerProps> = ({
  imageSrc,
  floorLabel,
  timeOfDay,
  hotspots,
  activeHotspot,
  onSelectHotspot,
  verticalCoverage = DEFAULT_VERTICAL_COVERAGE,
  preloadSrcs,
  northYaw = 0,
  className,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<PanoramaRenderer | null>(null);
  const [dimensions, setDimensions] = useState<Dimensions>({ width: 0, height: 0 });
  const [projection, setProjection] = useState<ProjectionMode>('rectilinear');
  const [rendererFailed, setRendererFailed] = useState(false);
  const [isAutoRotate, setIsAutoRotate] = useState(false);
  const [openPanel, setOpenPanel] = useState<ControlsPanel>(null);
  const [uiIdle, setUiIdle] = useState(false);

  // krpano state
  const [krpanoStatus, setKrpanoStatus] = useState<KrpanoStatus>(KRPANO_ENABLED ? 'checking' : 'unavailable');
  const [krpano, setKrpano] = useState<KrpanoInstance | null>(null);
  const [krCamera, setKrCamera] = useState<CameraState>({ hlookat: 0, vlookat: 0, fov: DEFAULT_FOV });
  const krPanoLoadedRef = useRef(false);
  const isCanvasMode = krpanoStatus === 'unavailable';

  const physics = usePanoramaPhysics();
  const {
    camera,
    requestRender,
    getCamera,
    step,
    syncCamera,
    wakeRef,
    projectionRef,
    coverageRef,
    viewportRef,
    isAutoRotateRef,
    targetFovRef,
    flyTo,
  } = physics;

  const { loadedSrc, isLoading, hasError, retry } = usePanoramaTexture(
    imageSrc,
    krpanoStatus !== 'ready',
    requestRender
  );

  const handleDeselectHotspot = useCallback(() => onSelectHotspot(null), [onSelectHotspot]);

  const gestures = usePanoramaGestures({
    containerRef,
    physics,
    enabled: isCanvasMode,
    onResetView: handleDeselectHotspot,
    setIsAutoRotate,
    onToggleHelp: () => setOpenPanel((p) => (p === 'help' ? null : 'help')),
  });

  // Keep physics inputs in sync with props/state
  useEffect(() => {
    isAutoRotateRef.current = isAutoRotate;
    requestRender();
  }, [isAutoRotate, isAutoRotateRef, requestRender]);

  useEffect(() => {
    coverageRef.current = verticalCoverage;
    requestRender();
  }, [verticalCoverage, coverageRef, requestRender]);

  // Track container size (ResizeObserver also catches fullscreen + layout-only changes)
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const update = () => {
      const rect = container.getBoundingClientRect();
      const canvas = canvasRef.current;
      if (canvas) {
        let dpr = Math.min(window.devicePixelRatio || 1, 2);
        const pixels = rect.width * rect.height * dpr * dpr;
        if (pixels > MAX_RENDER_PIXELS) dpr *= Math.sqrt(MAX_RENDER_PIXELS / pixels);
        const w = Math.max(1, Math.round(rect.width * dpr));
        const h = Math.max(1, Math.round(rect.height * dpr));
        if (canvas.width !== w || canvas.height !== h) {
          canvas.width = w;
          canvas.height = h;
        }
      }
      viewportRef.current = { width: rect.width, height: rect.height };
      setDimensions((prev) =>
        prev.width === rect.width && prev.height === rect.height ? prev : { width: rect.width, height: rect.height }
      );
      requestRender();
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(container);
    return () => observer.disconnect();
  }, [isCanvasMode, viewportRef, requestRender]);

  // ---------- krpano: detect, embed once, unmount cleanly ----------

  useEffect(() => {
    if (!KRPANO_ENABLED) return;
    let mounted = true;
    checkKrpanoScriptAvailable().then((available) => {
      if (!mounted) return;
      if (!available) {
        setKrpanoStatus('unavailable');
        return;
      }
      const ok = embedKrpanoViewer({
        id: KRPANO_VIEWER_ID,
        target: KRPANO_CONTAINER_ID,
        xml: null,
        html5: 'auto',
        bgcolor: PANORAMA_BG,
        mwheel: true,
        onready: (instance) => {
          if (mounted) setKrpano(instance);
        },
        onerror: () => {
          if (!mounted) return;
          removeKrpanoViewer(KRPANO_VIEWER_ID);
          setKrpano(null);
          setKrpanoStatus('unavailable');
        },
      });
      setKrpanoStatus(ok ? 'ready' : 'unavailable');
    });

    return () => {
      mounted = false;
      removeKrpanoViewer(KRPANO_VIEWER_ID);
    };
  }, []);

  // Load / switch panorama inside the existing krpano viewer (no re-embed)
  useEffect(() => {
    if (!krpano) return;
    const keepView = krPanoLoadedRef.current;
    const cam = getCamera();
    loadKrpanoPanorama(
      krpano,
      buildPanoramaXml({
        imageUrl: imageSrc,
        hlookat: cam.hlookat,
        vlookat: cam.vlookat,
        fov: cam.fov,
        minFov: MIN_FOV,
        maxFov: MAX_FOV,
        verticalCoverage,
      }),
      keepView
    );
    krPanoLoadedRef.current = true;
  }, [krpano, imageSrc, verticalCoverage, getCamera]);

  // Mirror krpano's camera into React so hotspots + zoom pill follow it
  useEffect(() => {
    if (!krpano) return;
    let raf = 0;
    let last = { h: NaN, v: NaN, f: NaN };
    const tick = () => {
      const h = Number(krpano.get('view.hlookat'));
      const v = Number(krpano.get('view.vlookat'));
      const f = Number(krpano.get('view.fov'));
      if (
        Number.isFinite(h) &&
        Number.isFinite(v) &&
        Number.isFinite(f) &&
        (Math.abs(h - last.h) > 1e-3 || Math.abs(v - last.v) > 1e-3 || Math.abs(f - last.f) > 1e-3)
      ) {
        last = { h, v, f };
        setKrCamera({ hlookat: wrapYaw(h), vlookat: v, fov: f });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [krpano]);

  useEffect(() => {
    krpano?.set('autorotate.enabled', isAutoRotate);
  }, [krpano, isAutoRotate]);

  // ---------- Built-in engine: renderer + on-demand render loop ----------

  useEffect(() => {
    if (!isCanvasMode) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = createPanoramaRenderer(canvas, requestRender);
    if (!renderer) {
      queueMicrotask(() => setRendererFailed(true));
      return;
    }
    rendererRef.current = renderer;
    projectionRef.current = renderer.projection;
    queueMicrotask(() => setProjection(renderer.projection));

    let raf = 0;
    let lastTime = 0;
    const frame = (time: number) => {
      const dt = lastTime ? Math.min(time - lastTime, 100) : 1000 / 60;
      lastTime = time;
      const active = step(dt, time);
      renderer.render(getCamera(), coverageRef.current, time);
      if (active || renderer.isTransitioning()) {
        raf = requestAnimationFrame(frame);
      } else {
        // Idle: stop the loop entirely and publish the exact final camera
        raf = 0;
        lastTime = 0;
        syncCamera(time, true);
      }
    };
    wakeRef.current = () => {
      if (!raf) raf = requestAnimationFrame(frame);
    };
    requestRender();

    return () => {
      cancelAnimationFrame(raf);
      raf = 0;
      wakeRef.current = null;
      renderer.dispose();
      rendererRef.current = null;
    };
  }, [isCanvasMode, step, syncCamera, wakeRef, projectionRef, coverageRef, getCamera, requestRender]);

  // Swap in the newly loaded texture with a crossfade. The previous view stays on
  // screen while the next one loads, then the light "shifts" into the new one.
  const shownFloorRef = useRef<string | null>(null);
  const floorPulseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!isCanvasMode || !loadedSrc || loadedSrc !== imageSrc) return;
    const img = textureCache.get(loadedSrc);
    const renderer = rendererRef.current;
    if (!img || !renderer) return;

    const previousFloor = shownFloorRef.current;
    const floorChanged = previousFloor !== null && previousFloor !== floorLabel;
    const fadeMs =
      previousFloor === null ? FADE_FIRST_LOAD_MS : floorChanged ? FADE_FLOOR_MS : FADE_TIME_OF_DAY_MS;
    renderer.setImage(img, fadeMs);
    shownFloorRef.current = floorLabel;

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (floorChanged && !reduceMotion) {
      // Subtle push-in and settle, so moving between floors feels like travelling
      const baseFov = targetFovRef.current;
      targetFovRef.current = baseFov * 0.9;
      if (floorPulseTimerRef.current) clearTimeout(floorPulseTimerRef.current);
      floorPulseTimerRef.current = setTimeout(() => {
        targetFovRef.current = baseFov;
        requestRender();
      }, FADE_FLOOR_MS * 0.45);
    }
    requestRender();
  }, [isCanvasMode, loadedSrc, imageSrc, floorLabel, targetFovRef, requestRender]);

  useEffect(
    () => () => {
      if (floorPulseTimerRef.current) clearTimeout(floorPulseTimerRef.current);
    },
    []
  );

  // Warm the HTTP cache for likely next views so switching starts fading sooner
  const preloadKey = preloadSrcs?.join('|') ?? '';
  useEffect(() => {
    if (!loadedSrc || !preloadKey) return;
    const timer = setTimeout(() => {
      for (const src of preloadKey.split('|')) {
        if (textureCache.has(src)) continue;
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [loadedSrc, preloadKey]);

  // ---------- Hotspot projection (matches whichever engine is active) ----------

  const viewCamera = krpano ? krCamera : camera;

  const project = useCallback(
    (yaw: number, pitch: number): ScreenPoint => {
      const { width, height } = dimensions;
      if (krpano) {
        if (!isInFrontOfCamera(yaw, pitch, krCamera)) return { x: 0, y: 0, visible: false };
        const p = krpano.spheretoscreen(yaw, pitch);
        const x = Number(p?.x);
        const y = Number(p?.y);
        return {
          x,
          y,
          visible: x > -0.15 * width && x < 1.15 * width && y > -0.15 * height && y < 1.15 * height,
        };
      }
      return sphereToScreen(yaw, pitch, camera, width, height, projection);
    },
    [krpano, krCamera, camera, dimensions, projection]
  );

  // ---------- Controls (routed to krpano when it is active) ----------

  const krFov = () => Number(krpano?.get('view.fov')) || DEFAULT_FOV;
  const onZoomIn = krpano
    ? () => krpano.call(`zoomto(${clamp(krFov() - 12, MIN_FOV, MAX_FOV)}, smooth())`)
    : gestures.handleZoomIn;
  const onZoomOut = krpano
    ? () => krpano.call(`zoomto(${clamp(krFov() + 12, MIN_FOV, MAX_FOV)}, smooth())`)
    : gestures.handleZoomOut;
  const onSetFov = krpano
    ? (fov: number) => krpano.set('view.fov', clamp(fov, MIN_FOV, MAX_FOV))
    : gestures.handleSetFov;
  const onResetZoom = krpano ? () => krpano.call(`zoomto(${DEFAULT_FOV}, smooth())`) : gestures.handleResetZoom;
  const onResetView = krpano
    ? () => {
        krpano.call(`lookto(0, 0, ${DEFAULT_FOV}, smooth())`);
        handleDeselectHotspot();
      }
    : gestures.handleResetView;

  /** Smooth cinematic turn to a direction (both engines). */
  const lookTo = (yaw: number, pitch: number, fov?: number) => {
    setIsAutoRotate(false);
    if (krpano) {
      krpano.call(`lookto(${yaw}, ${pitch}, ${fov ?? krFov()}, smooth())`);
    } else {
      flyTo(yaw, pitch, fov);
    }
  };

  // Selecting a landmark (pin or list) turns the camera to it
  const handleSelectHotspot = (hotspot: Hotspot | null) => {
    if (hotspot) lookTo(hotspot.yaw, hotspot.pitch, Math.min(viewCamera.fov, 60));
    onSelectHotspot(hotspot);
  };

  const handleFaceNorth = () => lookTo(northYaw, viewCamera.vlookat);

  const visibleHfov = getViewFov(
    viewCamera.fov,
    dimensions.width,
    dimensions.height,
    krpano ? 'rectilinear' : projection
  ).hfov;

  // Fullscreen: fade the controls out after a few idle seconds, back on any activity
  useEffect(() => {
    if (!gestures.isFullscreen) return;
    let timer = setTimeout(() => setUiIdle(true), 3000);
    const wake = () => {
      setUiIdle(false);
      clearTimeout(timer);
      timer = setTimeout(() => setUiIdle(true), 3000);
    };
    const events = ['pointermove', 'pointerdown', 'keydown', 'wheel'] as const;
    events.forEach((ev) => window.addEventListener(ev, wake, { passive: true }));
    return () => {
      clearTimeout(timer);
      events.forEach((ev) => window.removeEventListener(ev, wake));
    };
  }, [gestures.isFullscreen]);
  const controlsHidden = gestures.isFullscreen && uiIdle && !openPanel;

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="application"
      aria-label={`360° view from ${floorLabel}. Drag to look around, scroll or pinch to zoom, arrow keys to pan.`}
      className={cn(
        'relative w-full h-full min-h-[550px] sm:min-h-[640px] overflow-hidden bg-[#EFECE6] select-none touch-none outline-none',
        controlsHidden && 'cursor-none',
        className
      )}
      onPointerDown={gestures.handlePointerDown}
      onPointerMove={gestures.handlePointerMove}
      onPointerUp={gestures.handlePointerUp}
      onPointerCancel={gestures.handlePointerUp}
      onDoubleClick={gestures.handleDoubleClick}
    >
      <div id={KRPANO_CONTAINER_ID} className={cn('absolute inset-0 w-full h-full', isCanvasMode ? 'hidden' : 'block')} />

      {isCanvasMode && (
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing block" />
      )}

      {/* First load: full overlay. Later switches: keep the current view, show a small pill. */}
      {isLoading && !loadedSrc && (
        <div className="absolute inset-0 bg-white/70 backdrop-blur-sm z-30 flex flex-col items-center justify-center gap-3 text-stone-900 pointer-events-none">
          <Loader2 className="w-8 h-8 animate-spin text-[#9E7E52]" />
          <span className="text-xs uppercase tracking-widest font-mono text-stone-700">
            Loading {floorLabel} • {timeOfDay.toUpperCase()} view...
          </span>
        </div>
      )}
      {isLoading && loadedSrc && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30 pointer-events-none pano-fade-in">
          <div className="glass-panel rounded-full px-4 py-2 flex items-center gap-2 text-[11px] uppercase tracking-widest font-mono text-stone-700">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9E7E52]" />
            {floorLabel} • {timeOfDay}
          </div>
        </div>
      )}

      {(hasError || rendererFailed) && (
        <div
          className="absolute inset-0 bg-white/80 backdrop-blur-sm z-30 flex flex-col items-center justify-center gap-3 text-stone-900"
          data-pano-ui
        >
          <AlertTriangle className="w-8 h-8 text-[#9E7E52]" />
          <span className="text-sm text-stone-700 text-center px-6">
            {rendererFailed
              ? "Your browser can't display the 360° view."
              : `Couldn't load the ${floorLabel} ${timeOfDay} view.`}
          </span>
          {!rendererFailed && (
            <button
              onClick={retry}
              className="px-4 py-2 rounded-full bg-[#18191B] text-white text-xs uppercase tracking-widest cursor-pointer"
            >
              Try again
            </button>
          )}
        </div>
      )}

      <HotspotOverlay
        hotspots={hotspots}
        project={project}
        containerWidth={dimensions.width}
        containerHeight={dimensions.height}
        activeHotspot={activeHotspot}
        onSelectHotspot={handleSelectHotspot}
      />

      <ViewGuide />

      <div
        className={cn(
          'absolute bottom-6 sm:bottom-8 right-4 sm:right-8 z-30 flex flex-col items-end gap-3 transition-opacity duration-500',
          controlsHidden ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'
        )}
        data-pano-ui
      >
        <div className="[@media(max-height:560px)]:hidden">
          <Compass
            heading={viewCamera.hlookat}
            northYaw={northYaw}
            hfov={visibleHfov}
            hotspots={hotspots}
            activeHotspotId={activeHotspot?.id}
            onFaceNorth={handleFaceNorth}
          />
        </div>
        <ViewerControls
          fov={viewCamera.fov}
          onSetFov={onSetFov}
          onZoomIn={onZoomIn}
          onZoomOut={onZoomOut}
          onResetZoom={onResetZoom}
          onResetView={onResetView}
          isFullscreen={gestures.isFullscreen}
          onToggleFullscreen={gestures.handleToggleFullscreen}
          isAutoRotate={isAutoRotate}
          onToggleAutoRotate={() => setIsAutoRotate((prev) => !prev)}
          gyroscopeAvailable={isCanvasMode && gestures.gyroscopeAvailable}
          gyroscopeActive={gestures.gyroscopeActive}
          onToggleGyroscope={gestures.toggleGyroscope}
          hotspots={hotspots}
          activeHotspotId={activeHotspot?.id}
          onSelectLandmark={handleSelectHotspot}
          openPanel={openPanel}
          onOpenPanelChange={setOpenPanel}
        />
      </div>
    </div>
  );
};
