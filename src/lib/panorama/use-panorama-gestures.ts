import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Dimensions, MIN_FOV, MAX_FOV, DEFAULT_FOV } from './types';

interface GestureOptions {
  dimensions: Dimensions;
  containerRef: React.RefObject<HTMLDivElement | null>;
  currentFovRef: React.MutableRefObject<number>;
  targetFovRef: React.MutableRefObject<number>;
  targetHlookatRef: React.MutableRefObject<number>;
  targetVlookatRef: React.MutableRefObject<number>;
  velocityRef: React.MutableRefObject<{ x: number; y: number }>;
  isDraggingRef: React.MutableRefObject<boolean>;
  requestRender: () => void;
  onSelectHotspot?: () => void;
  setIsAutoRotate: (val: boolean) => void;
}

export function usePanoramaGestures({
  dimensions,
  containerRef,
  currentFovRef,
  targetFovRef,
  targetHlookatRef,
  targetVlookatRef,
  velocityRef,
  isDraggingRef,
  requestRender,
  onSelectHotspot,
  setIsAutoRotate,
}: GestureOptions) {
  const lastMousePosRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartFovRef = useRef<number>(DEFAULT_FOV);

  const [gyroscopeAvailable, setGyroscopeAvailable] = useState<boolean>(false);
  const [gyroscopeActive, setGyroscopeActive] = useState<boolean>(false);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const onSelectHotspotRef = useRef(onSelectHotspot);

  useEffect(() => {
    onSelectHotspotRef.current = onSelectHotspot;
  });

  useEffect(() => {
    const timer = setTimeout(() => {
      if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
        setGyroscopeAvailable(true);
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
      requestRender();
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, [requestRender]);

  // Pointer drag events
  const handlePointerDown = (e: React.PointerEvent) => {
    isDraggingRef.current = true;
    lastMousePosRef.current = { x: e.clientX, y: e.clientY };
    velocityRef.current = { x: 0, y: 0 };
    setIsAutoRotate(false);
    requestRender();
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (!isDraggingRef.current || !dimensions.width) return;
    const deltaX = e.clientX - lastMousePosRef.current.x;
    const deltaY = e.clientY - lastMousePosRef.current.y;
    lastMousePosRef.current = { x: e.clientX, y: e.clientY };

    const degX = -(deltaX / dimensions.width) * currentFovRef.current;
    const degY = (deltaY / dimensions.height) * ((currentFovRef.current * dimensions.height) / dimensions.width);

    velocityRef.current = { x: degX * 0.75, y: degY * 0.75 };
    targetHlookatRef.current += degX;
    targetVlookatRef.current = Math.max(-50, Math.min(50, targetVlookatRef.current + degY));
    requestRender();
  };

  const handlePointerUp = () => {
    isDraggingRef.current = false;
    requestRender();
  };

  // Pinch to zoom for touchscreens
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      pinchStartDistRef.current = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      pinchStartFovRef.current = targetFovRef.current;
      requestRender();
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStartDistRef.current !== null) {
      const currentDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      const scale = pinchStartDistRef.current / currentDist;
      targetFovRef.current = Math.max(MIN_FOV, Math.min(MAX_FOV, pinchStartFovRef.current * scale));
      requestRender();
    }
  };

  const handleTouchEnd = () => {
    pinchStartDistRef.current = null;
    requestRender();
  };

  // Smooth wheel zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const zoomFactor = e.deltaY > 0 ? 1.08 : 0.92;
    targetFovRef.current = Math.max(MIN_FOV, Math.min(MAX_FOV, targetFovRef.current * zoomFactor));
    requestRender();
  };

  // Double click to zoom into point
  const handleDoubleClick = (e: React.MouseEvent) => {
    if (targetFovRef.current <= 45) {
      targetFovRef.current = DEFAULT_FOV;
    } else {
      targetFovRef.current = 32;
      if (dimensions.width && dimensions.height) {
        const rect = containerRef.current?.getBoundingClientRect();
        if (rect) {
          const clickNormX = (e.clientX - rect.left) / dimensions.width - 0.5;
          const clickNormY = (e.clientY - rect.top) / dimensions.height - 0.5;
          targetHlookatRef.current += clickNormX * currentFovRef.current;
          targetVlookatRef.current = Math.max(
            -50,
            Math.min(50, targetVlookatRef.current - clickNormY * currentFovRef.current)
          );
        }
      }
    }
    requestRender();
  };

  const handleZoomIn = useCallback(() => {
    targetFovRef.current = Math.max(MIN_FOV, targetFovRef.current - 12);
    requestRender();
  }, [targetFovRef, requestRender]);

  const handleZoomOut = useCallback(() => {
    targetFovRef.current = Math.min(MAX_FOV, targetFovRef.current + 12);
    requestRender();
  }, [targetFovRef, requestRender]);

  const handleResetView = useCallback(() => {
    targetHlookatRef.current = 0;
    targetVlookatRef.current = 0;
    targetFovRef.current = DEFAULT_FOV;
    velocityRef.current = { x: 0, y: 0 };
    onSelectHotspotRef.current?.();
    requestRender();
  }, [targetHlookatRef, targetVlookatRef, targetFovRef, velocityRef, requestRender]);

  const handleResetZoom = useCallback(() => {
    targetFovRef.current = DEFAULT_FOV;
    requestRender();
  }, [targetFovRef, requestRender]);

  const handleToggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', '+', '=', '-', '_', '0'].includes(e.key)) {
        e.preventDefault();
      }
      if (e.key === 'ArrowLeft') {
        targetHlookatRef.current -= 8;
        requestRender();
      } else if (e.key === 'ArrowRight') {
        targetHlookatRef.current += 8;
        requestRender();
      } else if (e.key === 'ArrowUp') {
        targetVlookatRef.current = Math.min(50, targetVlookatRef.current + 6);
        requestRender();
      } else if (e.key === 'ArrowDown') {
        targetVlookatRef.current = Math.max(-50, targetVlookatRef.current - 6);
        requestRender();
      } else if (e.key === '+' || e.key === '=') {
        targetFovRef.current = Math.max(MIN_FOV, targetFovRef.current - 8);
        requestRender();
      } else if (e.key === '-' || e.key === '_') {
        targetFovRef.current = Math.min(MAX_FOV, targetFovRef.current + 8);
        requestRender();
      } else if (e.key === '0' || e.key.toLowerCase() === 'r') {
        handleResetView();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [targetHlookatRef, targetVlookatRef, targetFovRef, handleResetView, requestRender]);

  return {
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handleWheel,
    handleDoubleClick,
    handleZoomIn,
    handleZoomOut,
    handleResetView,
    handleResetZoom,
    handleToggleFullscreen,
    gyroscopeAvailable,
    gyroscopeActive,
    setGyroscopeActive,
    isFullscreen,
  };
}
