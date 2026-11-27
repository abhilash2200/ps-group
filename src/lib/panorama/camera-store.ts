import { useSyncExternalStore } from 'react';
import { CameraState } from './types';

/**
 * Tiny external store for the camera. The render loop publishes to it; only the
 * components that display camera values (compass, zoom slider) subscribe, so the
 * viewer itself never re-renders while you drag.
 */
export interface CameraStore {
  get(): CameraState;
  set(next: CameraState): void;
  subscribe(listener: () => void): () => void;
}

export function createCameraStore(initial: CameraState): CameraStore {
  let snapshot = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => snapshot,
    set(next) {
      if (next.hlookat === snapshot.hlookat && next.vlookat === snapshot.vlookat && next.fov === snapshot.fov) return;
      snapshot = next;
      listeners.forEach((l) => l());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export function useCamera(store: CameraStore): CameraState {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}
