'use client';

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Hotspot, TimeOfDay } from '@/types/project';
import { HotspotOverlay } from '@/components/panorama/HotspotOverlay';
import { ControlsPanel, ViewerControls } from '@/components/panorama/ViewerControls';
import { ViewGuide } from '@/components/panorama/ViewGuide';
import { HotspotPicker, PickedPoint, usePickMode } from '@/components/panorama/HotspotPicker';
import { SceneLinkOverlay, ViewerLink } from '@/components/panorama/SceneLinkOverlay';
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
  type CameraState,
  DEFAULT_FOV,
  DEFAULT_VERTICAL_COVERAGE,
  KRPANO_CONTAINER_ID,
  KRPANO_VIEWER_ID,
  MAX_FOV,
  MIN_FOV,
  ZOOM_REFERENCE_FOV,
} from '@/lib/panorama/types';
import {
  ScreenPoint,
  clamp,
  isInFrontOfCamera,
  screenToSphere,
  sphereToScreen,
  wrapYaw,
} from '@/lib/panorama/projection';
import { createPanoramaRenderer, PanoramaRenderer } from '@/lib/panorama/renderer';
import { PANORAMA_BG } from '@/lib/panorama/canvas-renderer';
import { getTexture, hasFullTexture, usePanoramaTexture } from '@/lib/panorama/use-panorama-texture';
import { usePanoramaPhysics } from '@/lib/panorama/use-panorama-physics';
import { usePanoramaGestures } from '@/lib/panorama/use-panorama-gestures';
import { hasHighResolutionTiles } from '@/lib/panorama/detail-cache';
import { introCamera } from '@/lib/panorama/intro-shot';

interface PanoramaViewerProps {
  imageSrc: string;
  /** Small (~50KB) version of imageSrc, shown instantly on first load. */
  previewSrc?: string;
  /** Name of the place shown (floor or tour scene). A new name crossfades like moving to a new place. */
  floorLabel: string;
  elevation?: string;
  /** Time of day of the floor views; leave out for tour scenes. */
  timeOfDay?: TimeOfDay;
  hotspots: Hotspot[];
  activeHotspot: Hotspot | null;
  onSelectHotspot: (hotspot: Hotspot | null) => void;
  /** Vertical degrees the image covers (default 180 = full sphere, any image size). */
  verticalCoverage?: number;
  /** Images likely to be shown next (e.g. the other times of day) – fetched in the background. */
  preloadSrcs?: string[];
  /**
   * Opening shot (see intro-shot.ts), read on first render. 'hold': wait as a still
   * little planet. 'play': it turns, then lands in the normal view.
   */
  intro?: 'hold' | 'play';
  /** Called once the first image (preview or full) has been handed to the renderer. */
  onFirstImage?: () => void;
  /** Called when the opening shot has landed. */
  onIntroDone?: () => void;
  /** Hide the zoom/rotate controls (e.g. during the opening shot). */
  hideControls?: boolean;
  tourView?: { camera: CameraState; podium: boolean };
  /** Walk arrows to other 360° scenes (tours). */
  links?: ViewerLink[];
  /** A walk arrow was followed: show the scene `id` next. */
  onFollowLink?: (id: string) => void;
  className?: string;
}

type KrpanoStatus = 'checking' | 'ready' | 'unavailable';

const NO_LINKS: ViewerLink[] = [];
/** Walking to another scene: turn and step towards the arrow for this long, then switch. */
const WALK_MS = 650;
/** How far the view narrows while stepping forward (fraction of the current field of view). */
const WALK_ZOOM = 0.72;

/** Crossfade timings (ms). Time-of-day is slower so it reads as the light changing. */
/** A landmark's name shows while its pin is within this fraction of the screen width from the centre. */
const FOCUS_ENTER = 0.17;
const FOCUS_EXIT = 0.23;

const FADE_FIRST_LOAD_MS = 700;
const FADE_FIRST_LOAD_INTRO_MS = 1200; // the opening planet fades in more gently
const FADE_TIME_OF_DAY_MS = 1600;
const FADE_FLOOR_MS = 1100;
const FADE_SHARPEN_MS = 450; // preview -> full resolution of the same view

/**
 * Caps the GPU workload on very large screens. 4K (3840x2160) so fullscreen on
 * Retina/HiDPI displays renders at native resolution instead of being upscaled.
 */
const MAX_RENDER_PIXELS = 3840 * 2160;

export const PanoramaViewer: React.FC<PanoramaViewerProps> = ({
  imageSrc,
  previewSrc,
  floorLabel,
  timeOfDay,
  hotspots,
  activeHotspot,
  onSelectHotspot,
  tourView,
  links = NO_LINKS,
  onFollowLink,
  verticalCoverage = DEFAULT_VERTICAL_COVERAGE,
  preloadSrcs,
  intro,
  onFirstImage,
  onIntroDone,
  hideControls = false,
  className,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<PanoramaRenderer | null>(null);
  const [rendererFailed, setRendererFailed] = useState(false);
  const [isAutoRotate, setIsAutoRotate] = useState(false);
  const [openPanel, setOpenPanel] = useState<ControlsPanel>(null);
  const [uiIdle, setUiIdle] = useState(false);
  const [hotspotsVisible, setHotspotsVisible] = useState(true);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);

  // krpano state
  const useKrpanoEngine = KRPANO_ENABLED && !intro && !tourView;
  const [krpanoStatus, setKrpanoStatus] = useState<KrpanoStatus>(useKrpanoEngine ? 'checking' : 'unavailable');
  const [krpano, setKrpano] = useState<KrpanoInstance | null>(null);
  const krPanoLoadedRef = useRef(false);
  const isCanvasMode = krpanoStatus === 'unavailable';

  const physics = usePanoramaPhysics();
  const {
    cameraStore,
    requestRender,
    getCamera,
    step,
    syncCamera,
    wakeRef,
    projectionRef,
    coverageRef,
    viewportRef,
    isAutoRotateRef,
    minFovRef,
    targetFovRef,
    flyTo,
    jumpTo,
  } = physics;

  const { loadedSrc, isLoading, hasError, retry, displayUrl, displayIsPreview } = usePanoramaTexture({
    src: imageSrc,
    previewSrc,
    previewOnSwitch: !!tourView,
    enabled: krpanoStatus !== 'ready',
    onLoaded: requestRender,
  });

  /** A walk to another scene in progress (see handleFollowLink): save the camera before moving. */
  const walkRef = useRef<{ timer: ReturnType<typeof setTimeout>; origin: CameraState } | null>(null);
  const podiumCamera = useRef<CameraState | null>(null);
  const wasPodium = useRef(false);

  // ---------- Hotspot pins: positioned imperatively, every frame ----------

  const pinElsRef = useRef(new Map<string, HTMLDivElement>());
  const hotspotsRef = useRef(hotspots);
  const pinsDirtyRef = useRef(true);
  const registerPin = useCallback((id: string, el: HTMLDivElement | null) => {
    if (el) pinElsRef.current.set(id, el);
    else pinElsRef.current.delete(id);
    pinsDirtyRef.current = true;
  }, []);
  useEffect(() => {
    hotspotsRef.current = hotspots;
    pinsDirtyRef.current = true;
    requestRender();
  }, [hotspots, requestRender]);
  const linksRef = useRef(links);
  useEffect(() => {
    linksRef.current = links;
    pinsDirtyRef.current = true;
    requestRender();
  }, [links, requestRender]);

  /** Writes each pin's transform directly (no React render). */
  // Hotspot picker (?pick): its markers are positioned like pins
  const pickMode = usePickMode();
  const [picks, setPicks] = useState<PickedPoint[]>([]);
  const picksRef = useRef<PickedPoint[]>([]);
  const pointerDownAtRef = useRef<{ x: number; y: number } | null>(null);
  useEffect(() => {
    picksRef.current = picks;
    pinsDirtyRef.current = true;
    requestRender();
  }, [picks, requestRender]);

  const positionPins = useCallback((project: (yaw: number, pitch: number) => ScreenPoint) => {
    pinsDirtyRef.current = false;
    const { width } = viewportRef.current;
    const place = (id: string, yaw: number, pitch: number) => {
      const el = pinElsRef.current.get(id);
      if (!el) return;
      const p = project(yaw, pitch);
      const visible = p.visible && Number.isFinite(p.x) && Number.isFinite(p.y);
      if (visible) el.style.transform = `translate3d(${p.x}px, ${p.y}px, 0) translate(-50%, -50%)`;
      const flag = visible ? 'true' : 'false';
      if (el.dataset.visible !== flag) {
        el.dataset.visible = flag;
        el.inert = !visible;
      }

      // "In focus" = near the middle of the screen, where the camera is pointing.
      // Wider exit than entry so a pin sitting on the edge doesn't flicker.
      const offset = width ? Math.abs(p.x - width / 2) / width : 1;
      const wasFocused = el.dataset.focus === 'true';
      const focused = visible && offset < (wasFocused ? FOCUS_EXIT : FOCUS_ENTER);
      const focusFlag = focused ? 'true' : 'false';
      if (el.dataset.focus !== focusFlag) el.dataset.focus = focusFlag;
    };
    for (const h of hotspotsRef.current) place(h.id, h.yaw, h.pitch);
    for (const l of linksRef.current) place(l.id, l.yaw, l.pitch);
    for (const p of picksRef.current) place(p.id, p.yaw, p.pitch);
  }, [viewportRef]);

  const returnView = useRef<ReturnType<typeof getCamera> | null>(null);
  const handleDeselectHotspot = useCallback(() => {
    // Explicit reset has its own destination.
    returnView.current = null;
    onSelectHotspot(null);
    if (tourView) {
      const { hlookat, vlookat, fov } = tourView.camera;
      flyTo(hlookat, vlookat, fov);
    }
  }, [onSelectHotspot, tourView, flyTo]);

  /** Hiding the pins also closes the open landmark card. */
  const handleToggleHotspots = useCallback(() => {
    if (hotspotsVisible) onSelectHotspot(null);
    setHotspotsVisible(!hotspotsVisible);
  }, [hotspotsVisible, onSelectHotspot]);

  const gestures = usePanoramaGestures({
    containerRef,
    physics,
    enabled: isCanvasMode,
    onResetView: handleDeselectHotspot,
    setIsAutoRotate,
    onToggleHelp: () => setOpenPanel((p) => (p === 'help' ? null : 'help')),
    onToggleHotspots: handleToggleHotspots,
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
      requestRender();
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(container);
    return () => observer.disconnect();
  }, [isCanvasMode, viewportRef, requestRender]);

  // ---------- krpano: detect, embed once, unmount cleanly ----------

  useEffect(() => {
    if (!useKrpanoEngine) return;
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
  }, [useKrpanoEngine]);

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

  // Mirror krpano's camera: pins every frame, compass/zoom via the camera store
  useEffect(() => {
    if (!krpano) return;
    let raf = 0;
    let last = { h: NaN, v: NaN, f: NaN };
    const tick = () => {
      const h = Number(krpano.get('view.hlookat'));
      const v = Number(krpano.get('view.vlookat'));
      const f = Number(krpano.get('view.fov'));
      const changed = Math.abs(h - last.h) > 1e-3 || Math.abs(v - last.v) > 1e-3 || Math.abs(f - last.f) > 1e-3;
      if (Number.isFinite(h) && Number.isFinite(v) && Number.isFinite(f) && (changed || pinsDirtyRef.current)) {
        last = { h, v, f };
        const cam = { hlookat: wrapYaw(h), vlookat: v, fov: f };
        cameraStore.set(cam);
        const { width, height } = viewportRef.current;
        positionPins((yaw, pitch) => {
          if (!isInFrontOfCamera(yaw, pitch, cam)) return { x: 0, y: 0, visible: false };
          const p = krpano.spheretoscreen(yaw, pitch);
          const x = Number(p?.x);
          const y = Number(p?.y);
          return {
            x,
            y,
            visible: x > -0.15 * width && x < 1.15 * width && y > -0.15 * height && y < 1.15 * height,
          };
        });
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [krpano, cameraStore, viewportRef, positionPins]);

  useEffect(() => {
    krpano?.set('autorotate.enabled', isAutoRotate);
  }, [krpano, isAutoRotate]);

  // ---------- Opening shot state (driven by the render loop) ----------

  /** start: rAF timestamp when 'play' began (null while holding). Null ref = no shot. */
  const introShotRef = useRef<{ start: number | null; endYaw: number } | null>(
    intro ? { start: null, endYaw: 0 } : null
  );
  const onIntroDoneRef = useRef(onIntroDone);
  useEffect(() => {
    onIntroDoneRef.current = onIntroDone;
  }, [onIntroDone]);

  /**
   * Ends the shot on its final pose and hands the camera to the normal controls,
   * which start slowly auto-rotating (any drag, key or landmark click stops it).
   */
  const finishIntro = useCallback(() => {
    const shot = introShotRef.current;
    if (!shot) return;
    introShotRef.current = null;
    jumpTo(shot.endYaw, 0, DEFAULT_FOV);
    setIsAutoRotate(!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
    pinsDirtyRef.current = true;
    onIntroDoneRef.current?.();
  }, [jumpTo]);

  // ---------- Built-in engine: renderer + on-demand render loop ----------

  /** What the current renderer is showing. Cleared with the renderer, so a new one gets the image again. */
  const shownRef = useRef<{ url: string; floor: string; preview: boolean } | null>(null);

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

    let raf = 0;
    let lastTime = 0;
    const frame = (time: number) => {
      const dt = lastTime ? Math.min(time - lastTime, 100) : 1000 / 60;
      lastTime = time;
      const active = step(dt, time);
      let cam = getCamera();
      let introRunning = false;
      const shot = introShotRef.current;
      if (shot) {
        const introCam = introCamera(shot.start === null ? null : time - shot.start, shot.endYaw, DEFAULT_FOV);
        if (introCam.done) {
          finishIntro();
          cam = getCamera();
        } else {
          // The flat canvas fallback can spin and zoom but cannot project a sphere.
          cam = renderer.kind === 'webgl' ? introCam : {
            hlookat: introCam.hlookat,
            vlookat: 0,
            fov: DEFAULT_FOV + 45 * (introCam.fisheye ?? 0),
          };
          introRunning = shot.start !== null;
        }
      }
      renderer.render(cam, coverageRef.current, time);
      const { width, height } = viewportRef.current;
      const mode = projectionRef.current;
      if (introShotRef.current) {
        positionPins(() => ({ x: 0, y: 0, visible: false })); // landmarks appear once landed
      } else {
        positionPins((yaw, pitch) => sphereToScreen(yaw, pitch, cam, width, height, mode));
      }
      if (active || introRunning || renderer.isTransitioning()) {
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
      shownRef.current = null;
    };
  }, [
    isCanvasMode,
    step,
    syncCamera,
    wakeRef,
    projectionRef,
    coverageRef,
    viewportRef,
    getCamera,
    requestRender,
    positionPins,
    finishIntro,
  ]);

  // Swap in the newly loaded texture with a crossfade. The previous view stays on
  // screen while the next one loads, then the light "shifts" into the new one.
  // On first load a tiny preview appears instantly and sharpens into the full image.
  const floorPulseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onFirstImageRef = useRef(onFirstImage);
  useEffect(() => {
    onFirstImageRef.current = onFirstImage;
  }, [onFirstImage]);
  useEffect(() => {
    if (!isCanvasMode || !displayUrl) return;
    const tex = getTexture(displayUrl);
    const renderer = rendererRef.current;
    if (!tex || !renderer) return;
    const shown = shownRef.current;
    if (shown?.url === displayUrl) return;

    const floorChanged = shown !== null && shown.floor !== floorLabel;
    const sharpening = shown?.preview === true && !displayIsPreview && !floorChanged;
    const fadeMs = !shown
      ? introShotRef.current
        ? FADE_FIRST_LOAD_INTRO_MS
        : FADE_FIRST_LOAD_MS
      : sharpening
        ? FADE_SHARPEN_MS
        : floorChanged
          ? FADE_FLOOR_MS
          : FADE_TIME_OF_DAY_MS;
    const nativeTiles = renderer.kind === 'webgl' && hasHighResolutionTiles(displayUrl);
    minFovRef.current = tourView ? ZOOM_REFERENCE_FOV / 2 : nativeTiles ? ZOOM_REFERENCE_FOV / 4 : MIN_FOV;
    renderer.setImage(tex, fadeMs, displayUrl);
    shownRef.current = { url: displayUrl, floor: floorLabel, preview: displayIsPreview };
    if (!shown) onFirstImageRef.current?.();

    const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    const walk = walkRef.current;
    if (tourView && (!shown || floorChanged)) {
      if (wasPodium.current) podiumCamera.current = walk?.origin ?? getCamera();
      wasPodium.current = tourView.podium;
      if (walk) clearTimeout(walk.timer);
      walkRef.current = null;
      const { hlookat, vlookat, fov } = (tourView.podium && podiumCamera.current) || tourView.camera;
      if (reduceMotion || (!shown && !tourView.podium)) {
        jumpTo(hlookat, vlookat, fov);
      } else {
        if (!shown) jumpTo(0, -6, 120);
        flyTo(hlookat, vlookat, fov, shown ? FADE_FLOOR_MS : 1700);
      }
    } else if (floorChanged && !reduceMotion) {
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
  }, [isCanvasMode, displayUrl, displayIsPreview, floorLabel, minFovRef, targetFovRef, requestRender, tourView, getCamera, jumpTo, flyTo]);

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
        if (hasFullTexture(src)) continue;
        const img = new Image();
        img.decoding = 'async';
        img.src = src;
      }
    }, 600);
    return () => clearTimeout(timer);
  }, [loadedSrc, preloadKey]);

  // ---------- Controls (routed to krpano when it is active) ----------

  const krFov = () => Number(krpano?.get('view.fov')) || DEFAULT_FOV;
  const onZoomIn = krpano
    ? () => krpano.call(`zoomto(${clamp(krFov() - 12, MIN_FOV, MAX_FOV)}, smooth())`)
    : gestures.handleZoomIn;
  const onZoomOut = krpano
    ? () => krpano.call(`zoomto(${clamp(krFov() + 12, MIN_FOV, MAX_FOV)}, smooth())`)
    : gestures.handleZoomOut;
  // krpano: negative vlookat looks up
  const onPan = krpano
    ? (dYaw: number, dPitch: number) => {
        setIsAutoRotate(false);
        const h = Number(krpano.get('view.hlookat')) || 0;
        const v = Number(krpano.get('view.vlookat')) || 0;
        krpano.call(`lookto(${h + dYaw}, ${clamp(v - dPitch, -90, 90)}, ${krFov()}, smooth())`);
      }
    : gestures.handlePan;
  const onResetView = krpano
    ? () => {
        krpano.call(`lookto(0, 0, ${DEFAULT_FOV}, smooth())`);
        handleDeselectHotspot();
      }
    : gestures.handleResetView;

  // Start once the first texture is ready. Only the final frame ends the shot.
  useEffect(() => {
    const shot = introShotRef.current;
    if (intro !== 'play' || !shot || shot.start !== null) return;
    shot.start = performance.now();
    requestRender();
  }, [intro, requestRender]);

  // Pins, the landmark list and deep links all share the same return point.
  useEffect(() => {
    const camera = krpano ? cameraStore.get() : getCamera();
    let destination = returnView.current;
    if (activeHotspot) {
      returnView.current ??= camera;
      destination = {
        hlookat: activeHotspot.yaw,
        vlookat: activeHotspot.pitch,
        fov: minFovRef.current,
      };
    } else {
      returnView.current = null;
    }
    if (!destination) return;
    const { hlookat, vlookat, fov } = destination;
    setIsAutoRotate(false);
    if (krpano) {
      krpano.call(`lookto(${hlookat}, ${vlookat}, ${fov}, smooth())`);
    } else {
      flyTo(hlookat, vlookat, fov, 1400);
    }
  }, [activeHotspot, cameraStore, flyTo, getCamera, krpano, minFovRef]);

  // Following a walk arrow: turn to it and step forward (narrowing the view), then hand
  // over to the next scene. Its image crossfades in while the view widens back out.
  const onFollowLinkRef = useRef(onFollowLink);
  useEffect(() => {
    onFollowLinkRef.current = onFollowLink;
  });
  const handleFollowLink = useCallback(
    (link: ViewerLink) => {
      if (walkRef.current) return;
      const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      if (reduceMotion || krpano) {
        onFollowLinkRef.current?.(link.id);
        return;
      }
      setIsAutoRotate(false);
      const origin = getCamera();
      flyTo(link.yaw, link.pitch, Math.max(minFovRef.current, origin.fov * WALK_ZOOM), WALK_MS);
      walkRef.current = {
        origin,
        timer: setTimeout(() => onFollowLinkRef.current?.(link.id), WALK_MS * 0.8),
      };
    },
    [krpano, flyTo, getCamera, minFovRef]
  );
  useEffect(() => () => clearTimeout(walkRef.current?.timer), [floorLabel]);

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
  const controlsHidden = hideControls || (gestures.isFullscreen && uiIdle && !openPanel);

  /** Picker: a click (not a drag, not a double-click) records the yaw/pitch under the cursor. */
  const handlePickClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!pickMode || e.detail > 1) return;
    if (e.target instanceof Element && e.target.closest('[data-pano-ui]')) return;
    const down = pointerDownAtRef.current;
    if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) return; // it was a drag
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    let point: { yaw: number; pitch: number };
    if (krpano) {
      const p = krpano.screentosphere(x, y);
      point = { yaw: wrapYaw(Number(p.x)), pitch: Number(p.y) };
    } else {
      const { width, height } = viewportRef.current;
      point = screenToSphere(x, y, getCamera(), width, height, projectionRef.current);
    }
    if (!Number.isFinite(point.yaw) || !Number.isFinite(point.pitch)) return;
    setPicks((prev) => [...prev, { id: `pick-${Date.now()}`, ...point }]);
  };

  return (
    <div
      ref={containerRef}
      tabIndex={0}
      role="application"
      aria-label={`360° view from ${floorLabel}. Drag to look around, scroll or pinch to zoom, arrow keys to pan.`}
      className={cn(
        'relative w-full h-full overflow-hidden bg-[#EFECE6] select-none touch-none outline-none',
        !tourView && 'min-h-[550px] sm:min-h-[640px]',
        controlsHidden && 'cursor-none',
        className
      )}
      onPointerDown={gestures.handlePointerDown}
      onPointerMove={gestures.handlePointerMove}
      onPointerUp={gestures.handlePointerUp}
      onPointerCancel={gestures.handlePointerUp}
      onDoubleClick={gestures.handleDoubleClick}
      onPointerDownCapture={(e) => {
        pointerDownAtRef.current = { x: e.clientX, y: e.clientY };
      }}
      onClick={handlePickClick}
    >
      <div id={KRPANO_CONTAINER_ID} className={cn('absolute inset-0 w-full h-full', isCanvasMode ? 'hidden' : 'block')} />

      {isCanvasMode && (
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing block" />
      )}

      {/* First load: full overlay. Later switches: keep the current view, show a small pill. */}
      {/* First load only; fades out as the first image fades in */}
      <div
        aria-hidden={!(isLoading && !loadedSrc && !displayUrl)}
        className={cn(
          'absolute inset-0 bg-white/70 backdrop-blur-sm z-30 flex flex-col items-center justify-center gap-3 text-stone-900 pointer-events-none transition-opacity duration-700',
          isLoading && !loadedSrc && !displayUrl ? 'opacity-100' : 'opacity-0'
        )}
      >
        <Loader2 className="w-8 h-8 animate-spin text-[#9E7E52]" />
        <span className="text-xs uppercase tracking-widest font-mono text-stone-700">
          Loading {timeOfDay ? `${floorLabel} • ${timeOfDay.toUpperCase()} view` : floorLabel}...
        </span>
      </div>
      {isLoading && (loadedSrc || displayUrl) && !displayIsPreview && (
        <div className="absolute bottom-8 left-1/2 -translate-x-1/2 z-30 pointer-events-none pano-fade-in">
          <div className="glass-panel rounded-full px-4 py-2 flex items-center gap-2 text-[11px] uppercase tracking-widest font-mono text-stone-700">
            <Loader2 className="w-3.5 h-3.5 animate-spin text-[#9E7E52]" />
            {timeOfDay ? `${floorLabel} • ${timeOfDay}` : floorLabel}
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
              : `Couldn't load the ${floorLabel}${timeOfDay ? ` ${timeOfDay}` : ''} view.`}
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

      <div className={cn('transition-opacity duration-300', !hotspotsVisible && 'invisible opacity-0')}>
        <HotspotOverlay
          hotspots={hotspots}
          activeHotspot={activeHotspot}
          onSelectHotspot={onSelectHotspot}
          registerPin={registerPin}
        />
        {displayUrl && links.length > 0 && <SceneLinkOverlay key={floorLabel} links={links} onFollow={handleFollowLink} registerPin={registerPin} />}
      </div>

      {pickMode ? (
        <HotspotPicker
          store={cameraStore}
          picks={picks}
          onRemove={(id) => setPicks((prev) => prev.filter((p) => p.id !== id))}
          onClear={() => setPicks([])}
          registerPin={registerPin}
        />
      ) : hideControls || tourView ? null : (
        <ViewGuide />
      )}

      {/* Control bar: bottom-center */}
      <div
        className={cn(
          'absolute bottom-4 sm:bottom-8 left-1/2 -translate-x-1/2 z-30 transition-opacity duration-500',
          controlsHidden ? 'opacity-0 pointer-events-none' : 'opacity-100 pointer-events-auto'
        )}
        data-pano-ui
      >
        <ViewerControls
          onZoomIn={onZoomIn}
          onZoomOut={onZoomOut}
          onPan={onPan}
          onResetView={onResetView}
          isFullscreen={gestures.isFullscreen}
          onToggleFullscreen={gestures.handleToggleFullscreen}
          isAutoRotate={isAutoRotate}
          onToggleAutoRotate={() => setIsAutoRotate((prev) => !prev)}
          hotspotsVisible={hotspotsVisible}
          onToggleHotspots={handleToggleHotspots}
          gyroscopeAvailable={isCanvasMode && gestures.gyroscopeAvailable}
          gyroscopeActive={gestures.gyroscopeActive}
          onToggleGyroscope={gestures.toggleGyroscope}
          hotspots={hotspots}
          activeHotspotId={activeHotspot?.id}
          onSelectLandmark={onSelectHotspot}
          openPanel={openPanel}
          onOpenPanelChange={setOpenPanel}
          collapsed={controlsCollapsed}
          onCollapsedChange={setControlsCollapsed}
        />
      </div>
    </div>
  );
};
