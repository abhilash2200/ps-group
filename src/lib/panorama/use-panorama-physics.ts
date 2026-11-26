import { useRef, useState, useCallback } from 'react';
import { CameraState, DEFAULT_FOV } from './types';

export function usePanoramaPhysics(isAutoRotate: boolean) {
  // Exposed React state (throttled to UI updates without blocking 120fps GPU canvas)
  const [camera, setCamera] = useState<CameraState>({
    hlookat: 0,
    vlookat: 0,
    fov: DEFAULT_FOV,
  });

  // High-performance physics refs (running at display refresh rate)
  const currentHlookatRef = useRef<number>(0);
  const targetHlookatRef = useRef<number>(0);

  const currentVlookatRef = useRef<number>(0);
  const targetVlookatRef = useRef<number>(0);

  const currentFovRef = useRef<number>(DEFAULT_FOV);
  const targetFovRef = useRef<number>(DEFAULT_FOV);

  const velocityRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const isDraggingRef = useRef<boolean>(false);
  const isDirtyRef = useRef<boolean>(true);

  const requestRender = useCallback(() => {
    isDirtyRef.current = true;
  }, []);

  // Update physics step (called on every requestAnimationFrame)
  const updatePhysics = useCallback(
    (time: number, lastSyncTime: number): { shouldAnimate: boolean; newSyncTime: number } => {
      const isInteracting = isDraggingRef.current || isAutoRotate;
      const hasVelocity = Math.abs(velocityRef.current.x) > 0.005 || Math.abs(velocityRef.current.y) > 0.005;
      const isFovAnimating = Math.abs(targetFovRef.current - currentFovRef.current) > 0.01;

      let hDiff = targetHlookatRef.current - currentHlookatRef.current;
      while (hDiff > 180) hDiff -= 360;
      while (hDiff < -180) hDiff += 360;
      const isHAnimating = Math.abs(hDiff) > 0.01;
      const isVAnimating = Math.abs(targetVlookatRef.current - currentVlookatRef.current) > 0.01;

      const shouldAnimate =
        isDirtyRef.current || isInteracting || hasVelocity || isFovAnimating || isHAnimating || isVAnimating;

      let newSyncTime = lastSyncTime;

      if (shouldAnimate) {
        isDirtyRef.current = false;

        if (!isDraggingRef.current) {
          if (isAutoRotate) {
            targetHlookatRef.current += 0.08;
          } else if (hasVelocity) {
            targetHlookatRef.current += velocityRef.current.x;
            targetVlookatRef.current = Math.max(
              -50,
              Math.min(50, targetVlookatRef.current - velocityRef.current.y)
            );
            velocityRef.current.x *= 0.93;
            velocityRef.current.y *= 0.93;
          }
        }

        // Smooth FOV interpolation
        if (isFovAnimating) {
          currentFovRef.current += (targetFovRef.current - currentFovRef.current) * 0.14;
        } else {
          currentFovRef.current = targetFovRef.current;
        }

        // Smooth Lookat interpolation
        if (isHAnimating) {
          currentHlookatRef.current += hDiff * 0.16;
        } else {
          currentHlookatRef.current = targetHlookatRef.current;
        }

        while (currentHlookatRef.current > 180) currentHlookatRef.current -= 360;
        while (currentHlookatRef.current < -180) currentHlookatRef.current += 360;

        if (isVAnimating) {
          currentVlookatRef.current += (targetVlookatRef.current - currentVlookatRef.current) * 0.16;
        } else {
          currentVlookatRef.current = targetVlookatRef.current;
        }

        // Sync to React state for UI hotspot markers (throttled ~40ms)
        if (time - lastSyncTime > 40) {
          setCamera({
            hlookat: currentHlookatRef.current,
            vlookat: currentVlookatRef.current,
            fov: currentFovRef.current,
          });
          newSyncTime = time;
        }
      }

      return { shouldAnimate, newSyncTime };
    },
    [isAutoRotate]
  );

  return {
    camera,
    currentHlookatRef,
    targetHlookatRef,
    currentVlookatRef,
    targetVlookatRef,
    currentFovRef,
    targetFovRef,
    velocityRef,
    isDraggingRef,
    isDirtyRef,
    requestRender,
    updatePhysics,
  };
}
