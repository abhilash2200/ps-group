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

const KRPANO_CONTAINER_ID = 'krpano-viewport-container';

interface DeviceOrientationWithPermission {
  requestPermission?: () => Promise<'granted' | 'denied'>;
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

  // Krpano state
  const [isKrpanoReady, setIsKrpanoReady] = useState(false);
  const krpanoInstanceRef = useRef<KrpanoInstance | null>(null);

  // Fallback 360 Canvas state
  const [loadedSrc, setLoadedSrc] = useState<string | null>(null);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const isLoading = loadedSrc !== imageSrc;
  const imageLoaded = loadedSrc === imageSrc;

  // Camera view angles
  // hlookat: -180 to 180 degrees
  // vlookat: -90 to 90 degrees
  // fov: 45 to 90 degrees
  const [hlookat, setHlookat] = useState<number>(0);
  const [vlookat, setVlookat] = useState<number>(0);
  const [fov, setFov] = useState<number>(75);

  // Controls & Gestures
  const [isAutoRotate, setIsAutoRotate] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [gyroscopeAvailable, setGyroscopeAvailable] = useState<boolean>(false);
  const [gyroscopeActive, setGyroscopeActive] = useState<boolean>(false);

  // Drag interaction refs
  const isDraggingRef = useRef(false);
  const lastMousePosRef = useRef({ x: 0, y: 0 });
  const velocityRef = useRef({ x: 0, y: 0 });
  const loadedImageRef = useRef<HTMLImageElement | null>(null);

  // Update container dimensions
  useEffect(() => {
    const updateSize = () => {
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        setDimensions({ width: rect.width, height: rect.height });
      }
    };
    updateSize();
    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // Detect Mobile Gyroscope support
  useEffect(() => {
    const timer = setTimeout(() => {
      if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
        setGyroscopeAvailable(true);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Check if official krpano script is placed in /public/krpano/krpano.js
  useEffect(() => {
    let isMounted = true;
    checkKrpanoScriptAvailable().then((available) => {
      if (!isMounted) return;
      if (available) {
        setIsKrpanoReady(true);
        // Initialize krpano embedding
        embedKrpanoViewer({
          target: KRPANO_CONTAINER_ID,
          html5: 'auto',
          vars: {
            image: imageSrc,
            hlookat: hlookat,
            vlookat: vlookat,
            fov: fov,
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
  }, [imageSrc, hlookat, vlookat, fov]);

  // Load equirectangular panorama image
  useEffect(() => {
    let isCurrent = true;
    const img = new Image();
    img.src = imageSrc;
    img.onload = () => {
      if (isCurrent) {
        loadedImageRef.current = img;
        setLoadedSrc(imageSrc);
      }
    };
    img.onerror = () => {
      if (isCurrent) {
        setLoadedSrc(imageSrc);
      }
    };

    return () => {
      isCurrent = false;
      img.onload = null;
      img.onerror = null;
    };
  }, [imageSrc]);

  // Fullscreen listener
  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  // Interactive 360 Canvas rendering loop
  useEffect(() => {
    if (isKrpanoReady) return; // If krpano viewer is active, it handles rendering
    if (!imageLoaded || !canvasRef.current || !loadedImageRef.current) return;

    let animationFrameId: number;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;
      if (width === 0 || height === 0) return;

      const img = loadedImageRef.current;
      if (!img) return;

      // Inertia & Auto-rotation
      if (!isDraggingRef.current) {
        if (isAutoRotate) {
          setHlookat((prev) => {
            let next = prev + 0.12;
            if (next > 180) next -= 360;
            return next;
          });
        } else if (Math.abs(velocityRef.current.x) > 0.01 || Math.abs(velocityRef.current.y) > 0.01) {
          setHlookat((prev) => {
            let next = prev + velocityRef.current.x;
            if (next > 180) next -= 360;
            if (next < -180) next += 360;
            return next;
          });
          setVlookat((prev) => {
            const next = prev - velocityRef.current.y;
            return Math.max(-50, Math.min(50, next));
          });
          velocityRef.current.x *= 0.92;
          velocityRef.current.y *= 0.92;
        }
      }

      ctx.clearRect(0, 0, width, height);

      // Equirectangular projection mapping to view window
      const imgW = img.naturalWidth || 2400;
      const imgH = img.naturalHeight || 1200;

      // Source window in image coordinates
      const centerNormX = ((hlookat + 180) % 360) / 360;
      const centerNormY = (90 - vlookat) / 180;

      // Visible fraction based on FOV
      const visibleDegX = fov;
      const visibleDegY = (fov * height) / width;

      const srcCropW = (visibleDegX / 360) * imgW;
      const srcCropH = (visibleDegY / 180) * imgH;

      const srcCenterX = centerNormX * imgW;
      const srcCenterY = centerNormY * imgH;

      const srcStartX = srcCenterX - srcCropW / 2;
      const srcStartY = Math.max(0, Math.min(imgH - srcCropH, srcCenterY - srcCropH / 2));

      // Handle 360 horizontal wrap-around
      if (srcStartX < 0) {
        // Left wrap
        const wrapSrcX = srcStartX + imgW;
        const wrapSrcW = -srcStartX;
        const destW1 = (wrapSrcW / srcCropW) * width;

        ctx.drawImage(img, wrapSrcX, srcStartY, wrapSrcW, srcCropH, 0, 0, destW1, height);
        ctx.drawImage(img, 0, srcStartY, srcCropW - wrapSrcW, srcCropH, destW1, 0, width - destW1, height);
      } else if (srcStartX + srcCropW > imgW) {
        // Right wrap
        const rightPartW = imgW - srcStartX;
        const destW1 = (rightPartW / srcCropW) * width;

        ctx.drawImage(img, srcStartX, srcStartY, rightPartW, srcCropH, 0, 0, destW1, height);
        ctx.drawImage(img, 0, srcStartY, srcCropW - rightPartW, srcCropH, destW1, 0, width - destW1, height);
      } else {
        // Normal single slice
        ctx.drawImage(img, srcStartX, srcStartY, srcCropW, srcCropH, 0, 0, width, height);
      }

      animationFrameId = requestAnimationFrame(render);
    };

    animationFrameId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animationFrameId);
  }, [imageLoaded, hlookat, vlookat, fov, isAutoRotate, isKrpanoReady]);

  // Handle Dragging Events (Mouse & Touch)
  const handlePointerDown = (e: React.PointerEvent) => {
    isDraggingRef.current = true;
    lastMousePosRef.current = { x: e.clientX, y: e.clientY };
    velocityRef.current = { x: 0, y: 0 };
    setIsAutoRotate(false);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current || !dimensions.width) return;

    const deltaX = e.clientX - lastMousePosRef.current.x;
    const deltaY = e.clientY - lastMousePosRef.current.y;

    lastMousePosRef.current = { x: e.clientX, y: e.clientY };

    // Angular degrees moved
    const degX = -(deltaX / dimensions.width) * fov;
    const degY = (deltaY / dimensions.height) * ((fov * dimensions.height) / dimensions.width);

    velocityRef.current = { x: degX * 0.7, y: degY * 0.7 };

    setHlookat((prev) => {
      let next = prev + degX;
      if (next > 180) next -= 360;
      if (next < -180) next += 360;
      return next;
    });

    setVlookat((prev) => Math.max(-50, Math.min(50, prev + degY)));
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
  };

  // Wheel Zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomDelta = e.deltaY * 0.05;
    setFov((prev) => Math.max(45, Math.min(95, prev + zoomDelta)));
  };

  // Zoom In / Out Buttons
  const handleZoomIn = () => setFov((prev) => Math.max(45, prev - 8));
  const handleZoomOut = () => setFov((prev) => Math.min(95, prev + 8));

  // Reset Camera View
  const handleResetView = () => {
    setHlookat(0);
    setVlookat(0);
    setFov(75);
    velocityRef.current = { x: 0, y: 0 };
    if (activeHotspot) onSelectHotspot(null);
  };

  // Toggle Fullscreen
  const handleToggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  // Mobile Gyroscope Toggle
  const handleToggleGyroscope = async () => {
    if (gyroscopeActive) {
      setGyroscopeActive(false);
      return;
    }

    const deviceOrientation = DeviceOrientationEvent as unknown as DeviceOrientationWithPermission;
    if (typeof deviceOrientation.requestPermission === 'function') {
      try {
        const response = await deviceOrientation.requestPermission();
        if (response === 'granted') {
          setGyroscopeActive(true);
        }
      } catch {
        // Gyro permission denied or cancelled
      }
    } else {
      setGyroscopeActive(true);
    }
  };

  // Gyroscope orientation listener
  useEffect(() => {
    if (!gyroscopeActive) return;

    let initialAlpha: number | null = null;

    const handleOrientation = (e: DeviceOrientationEvent) => {
      if (e.alpha === null || e.beta === null) return;
      if (initialAlpha === null) initialAlpha = e.alpha;

      const deltaAlpha = e.alpha - initialAlpha;
      let nextH = -deltaAlpha;
      while (nextH > 180) nextH -= 360;
      while (nextH < -180) nextH += 360;

      setHlookat(nextH);
      const nextV = Math.max(-45, Math.min(45, (e.beta - 70) * 0.8));
      setVlookat(-nextV);
    };

    window.addEventListener('deviceorientation', handleOrientation);
    return () => window.removeEventListener('deviceorientation', handleOrientation);
  }, [gyroscopeActive]);

  return (
    <div
      ref={containerRef}
      className={cn(
        'relative w-full h-full overflow-hidden bg-[#0A0D12] select-none touch-none',
        isFullscreen ? 'fixed inset-0 z-50' : 'min-h-[550px] sm:min-h-[640px]',
        className
      )}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
    >
      {/* krpano target container (Active when official krpano is loaded) */}
      <div
        id={KRPANO_CONTAINER_ID}
        className={cn('absolute inset-0 w-full h-full', isKrpanoReady ? 'block' : 'hidden')}
      />

      {/* Fallback 360 Canvas (Active when krpano license/files are in placeholder state) */}
      {!isKrpanoReady && (
        <canvas
          ref={canvasRef}
          width={dimensions.width || 1280}
          height={dimensions.height || 720}
          className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing object-cover"
        />
      )}

      {/* Loading overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-black/40 backdrop-blur-sm z-30 flex flex-col items-center justify-center gap-3 text-white pointer-events-none transition-opacity duration-300">
          <Loader2 className="w-8 h-8 animate-spin text-[#C2A177]" />
          <span className="text-xs uppercase tracking-widest font-mono text-white/80">
            Rendering {floorLabel} • {timeOfDay.toUpperCase()} View...
          </span>
        </div>
      )}

      {/* Spherical Hotspots Overlay */}
      <HotspotOverlay
        hotspots={hotspots}
        hlookat={hlookat}
        vlookat={vlookat}
        fov={fov}
        containerWidth={dimensions.width}
        containerHeight={dimensions.height}
        activeHotspot={activeHotspot}
        onSelectHotspot={onSelectHotspot}
      />

      {/* Interaction Guide */}
      <ViewGuide />

      {/* Floating Control Bar (Zoom, Fullscreen, Gyroscope, Auto-rotate, Reset) */}
      <div className="absolute bottom-6 sm:bottom-8 right-4 sm:right-8 z-30 pointer-events-auto">
        <ViewerControls
          onZoomIn={handleZoomIn}
          onZoomOut={handleZoomOut}
          onResetView={handleResetView}
          isFullscreen={isFullscreen}
          onToggleFullscreen={handleToggleFullscreen}
          isAutoRotate={isAutoRotate}
          onToggleAutoRotate={() => setIsAutoRotate((prev) => !prev)}
          gyroscopeAvailable={gyroscopeAvailable}
          gyroscopeActive={gyroscopeActive}
          onToggleGyroscope={handleToggleGyroscope}
        />
      </div>

      {/* Subtle Status Pill */}
      <div className="absolute top-20 left-4 sm:left-6 z-20 pointer-events-none">
        <div className="glass-panel-dark px-3 py-1.5 rounded-full border border-white/10 flex items-center gap-2 text-[10px] text-white/70 font-mono tracking-wider shadow-lg">
          <span className="w-1.5 h-1.5 rounded-full bg-[#C2A177] animate-pulse" />
          <span>{isKrpanoReady ? 'KRPANO ENGINE 360°' : '360° EQUIRECTANGULAR PREVIEW'}</span>
          <span className="text-white/30">•</span>
          <span>{Math.round(fov)}° FOV</span>
        </div>
      </div>
    </div>
  );
};
