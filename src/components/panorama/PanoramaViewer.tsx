'use client';

import React, { useRef, useState, useEffect } from 'react';
import { Hotspot, TimeOfDay } from '@/types/project';
import { HotspotOverlay } from '@/components/panorama/HotspotOverlay';
import { ViewerControls } from '@/components/panorama/ViewerControls';
import { ViewGuide } from '@/components/panorama/ViewGuide';
import { checkKrpanoScriptAvailable, embedKrpanoViewer, removeKrpanoViewer } from '@/lib/krpano/krpano-loader';
import { KrpanoInstance } from '@/types/panorama';
import { Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { KRPANO_CONTAINER_ID, DEFAULT_FOV, Dimensions } from '@/lib/panorama/types';
import { renderPanoramaToCanvas } from '@/lib/panorama/canvas-renderer';
import { usePanoramaTexture } from '@/lib/panorama/use-panorama-texture';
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
  className?: string;
}

export const PanoramaViewer: React.FC<PanoramaViewerProps> = ({
  imageSrc,
  floorLabel,
  timeOfDay,
  hotspots,
  activeHotspot,
  onSelectHotspot,
  className,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [dimensions, setDimensions] = useState<Dimensions>({ width: 0, height: 0 });

  // Krpano state
  const [isKrpanoReady, setIsKrpanoReady] = useState(false);
  const krpanoInstanceRef = useRef<KrpanoInstance | null>(null);
  const [isAutoRotate, setIsAutoRotate] = useState<boolean>(false);

  // 1. Modular Physics Hook
  const {
    camera,
    currentHlookatRef,
    targetHlookatRef,
    currentVlookatRef,
    targetVlookatRef,
    currentFovRef,
    targetFovRef,
    velocityRef,
    isDraggingRef,
    requestRender,
    updatePhysics,
  } = usePanoramaPhysics(isAutoRotate);

  // 2. Modular Texture Hook (Off-thread GPU decode & memory cache)
  const { isLoading, imageLoaded, textureCache } = usePanoramaTexture(imageSrc, requestRender);

  const handleDeselectHotspot = React.useCallback(() => onSelectHotspot(null), [onSelectHotspot]);

  // 3. Modular Gestures Hook (Mouse, pinch, wheel, keyboard, gyro)
  const gestures = usePanoramaGestures({
    dimensions,
    containerRef,
    currentFovRef,
    targetFovRef,
    targetHlookatRef,
    targetVlookatRef,
    velocityRef,
    isDraggingRef,
    requestRender,
    onSelectHotspot: handleDeselectHotspot,
    setIsAutoRotate,
  });

  // Track container dimensions and sync canvas buffer size outside render loop
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        if (canvasRef.current) {
          const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
          const w = Math.max(1, Math.round(rect.width * dpr));
          const h = Math.max(1, Math.round(rect.height * dpr));
          if (canvasRef.current.width !== w || canvasRef.current.height !== h) {
            canvasRef.current.width = w;
            canvasRef.current.height = h;
          }
        }
        setDimensions({ width: rect.width, height: rect.height });
        requestRender();
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, [requestRender]);

  // Check krpano script availability
  useEffect(() => {
    let isMounted = true;
    checkKrpanoScriptAvailable().then((available) => {
      if (!isMounted) return;
      if (available) {
        setIsKrpanoReady(true);
        embedKrpanoViewer({
          target: KRPANO_CONTAINER_ID,
          html5: 'auto',
          vars: {
            image: imageSrc,
            hlookat: currentHlookatRef.current,
            vlookat: currentVlookatRef.current,
            fov: currentFovRef.current,
          },
          onready: (instance) => {
            krpanoInstanceRef.current = instance;
          },
        });
      }
    });

    return () => {
      isMounted = false;
      removeKrpanoViewer(KRPANO_CONTAINER_ID);
    };
  }, [imageSrc, currentHlookatRef, currentVlookatRef, currentFovRef]);

  // On-Demand Render Loop (Runs only when dirty/animating for maximum battery savings)
  useEffect(() => {
    if (isKrpanoReady || !imageLoaded || !canvasRef.current) return;
    if (!dimensions.width || !dimensions.height) return;

    let animationFrameId: number;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx) return;

    let lastSyncTime = 0;

    const render = (time: number) => {
      const img = textureCache.get(imageSrc);
      const { shouldAnimate, newSyncTime } = updatePhysics(time, lastSyncTime);
      lastSyncTime = newSyncTime;

      if (shouldAnimate && img) {
        renderPanoramaToCanvas(ctx, canvas, img, dimensions, {
          hlookat: currentHlookatRef.current,
          vlookat: currentVlookatRef.current,
          fov: currentFovRef.current,
        });
      }

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationFrameId);
  }, [
    isKrpanoReady,
    imageLoaded,
    imageSrc,
    dimensions,
    textureCache,
    updatePhysics,
    currentHlookatRef,
    currentVlookatRef,
    currentFovRef,
  ]);

  const zoomMultiplier = DEFAULT_FOV / camera.fov;

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative w-full h-full overflow-hidden bg-[#EFECE6] select-none touch-none',
        gestures.isFullscreen ? 'fixed inset-0 z-50' : 'min-h-[550px] sm:min-h-[640px]',
        className
      )}
      onPointerDown={gestures.handlePointerDown}
      onPointerMove={gestures.handlePointerMove}
      onPointerUp={gestures.handlePointerUp}
      onPointerCancel={gestures.handlePointerUp}
      onTouchStart={gestures.handleTouchStart}
      onTouchMove={gestures.handleTouchMove}
      onTouchEnd={gestures.handleTouchEnd}
      onWheel={gestures.handleWheel}
      onDoubleClick={gestures.handleDoubleClick}
    >
      <div id={KRPANO_CONTAINER_ID} className={cn('absolute inset-0 w-full h-full', isKrpanoReady ? 'block' : 'hidden')} />

      {!isKrpanoReady && (
        <canvas ref={canvasRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing block" />
      )}

      {isLoading && (
        <div className="absolute inset-0 bg-white/70 backdrop-blur-sm z-30 flex flex-col items-center justify-center gap-3 text-stone-900 pointer-events-none transition-opacity duration-300">
          <Loader2 className="w-8 h-8 animate-spin text-[#9E7E52]" />
          <span className="text-xs uppercase tracking-widest font-mono text-stone-700">
            Optimizing {floorLabel} • {timeOfDay.toUpperCase()} View...
          </span>
        </div>
      )}

      <HotspotOverlay
        hotspots={hotspots}
        hlookat={camera.hlookat}
        vlookat={camera.vlookat}
        fov={camera.fov}
        containerWidth={dimensions.width}
        containerHeight={dimensions.height}
        activeHotspot={activeHotspot}
        onSelectHotspot={onSelectHotspot}
      />

      <ViewGuide />

      <div className="absolute bottom-6 sm:bottom-8 right-4 sm:right-8 z-30 pointer-events-auto">
        <ViewerControls
          onZoomIn={gestures.handleZoomIn}
          onZoomOut={gestures.handleZoomOut}
          onResetView={gestures.handleResetView}
          zoomMultiplier={zoomMultiplier}
          onResetZoom={gestures.handleResetZoom}
          isFullscreen={gestures.isFullscreen}
          onToggleFullscreen={gestures.handleToggleFullscreen}
          isAutoRotate={isAutoRotate}
          onToggleAutoRotate={() => {
            setIsAutoRotate((prev) => !prev);
            requestRender();
          }}
          gyroscopeAvailable={gestures.gyroscopeAvailable}
          gyroscopeActive={gestures.gyroscopeActive}
          onToggleGyroscope={() => gestures.setGyroscopeActive((prev) => !prev)}
        />
      </div>
    </div>
  );
};
