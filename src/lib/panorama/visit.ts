import { useSyncExternalStore } from 'react';

// Next can preserve the viewer across visits, including clicks on the current route.
let visit = 0;
const listeners = new Set<() => void>();

export function startPanoramaVisit() {
  visit++;
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => { listeners.delete(notify); };
}

export function usePanoramaVisit() {
  return useSyncExternalStore(subscribe, () => visit, () => 0);
}
