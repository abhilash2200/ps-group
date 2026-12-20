import { useSyncExternalStore } from 'react';
import { MapCamera } from './types';

/**
 * Tiny external store for the map camera, like the panorama's camera-store.
 * The render loop publishes to it; only components that display camera values
 * (picker readout, label visibility) subscribe, so the map never re-renders while you drag.
 */
export interface MapCameraStore {
  get(): MapCamera;
  set(next: MapCamera): void;
  subscribe(listener: () => void): () => void;
}

export function createMapCameraStore(initial: MapCamera): MapCameraStore {
  let snapshot = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => snapshot,
    set(next) {
      if (next.x === snapshot.x && next.y === snapshot.y && next.zoom === snapshot.zoom) return;
      snapshot = next;
      listeners.forEach((l) => l());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export function useMapCamera(store: MapCameraStore): MapCamera {
  return useSyncExternalStore(store.subscribe, store.get, store.get);
}

/** Subscribe to one derived value (re-renders only when it changes). */
export function useMapCameraSelector<T>(store: MapCameraStore, select: (cam: MapCamera) => T): T {
  return useSyncExternalStore(store.subscribe, () => select(store.get()), () => select(store.get()));
}
