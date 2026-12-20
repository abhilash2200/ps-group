'use client';

import React, { useState, useSyncExternalStore } from 'react';
import { Check, Copy, Crosshair, Trash2, X } from 'lucide-react';
import { MapCameraStore, useMapCamera } from '@/lib/map/map-camera-store';
import { MapPoint } from '@/types/amenity';

export interface PickedMapPoint extends MapPoint {
  id: string;
}

/** True when the page URL contains ?pick (read without forcing a Suspense boundary). */
export function useMapPickMode(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).has('pick'),
    () => false
  );
}

const round3 = (n: number) => Math.round(n * 1000) / 1000;
const pointText = (p: MapPoint) => `{ x: ${round3(p.x)}, y: ${round3(p.y)} }`;

const amenitySnippet = (p: MapPoint, i: number) => `{
  id: 'new-place-${i + 1}',
  name: 'New place ${i + 1}',
  category: 'landmark',
  description: '',
  distance: '',
  travelTime: '',
  x: ${round3(p.x)},
  y: ${round3(p.y)},
},`;

const routeSnippet = (points: MapPoint[]) => `route: [\n${points.map((p) => `  ${pointText(p)},`).join('\n')}\n],`;

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

interface MapPickerProps {
  store: MapCameraStore;
  picks: PickedMapPoint[];
  onRemove: (id: string) => void;
  onClear: () => void;
  registerPin: (id: string, el: HTMLDivElement | null) => void;
}

/**
 * Authoring tool (open /amenities?pick): click the map to read off positions for
 * amenities-config.ts. Click a place for a pin, or click the corners of a road in
 * order and copy them as a route.
 */
export const MapPicker: React.FC<MapPickerProps> = ({ store, picks, onRemove, onClear, registerPin }) => {
  const camera = useMapCamera(store);
  const [copied, setCopied] = useState<string | null>(null);

  const copy = async (key: string, text: string) => {
    if (await copyText(text)) {
      setCopied(key);
      setTimeout(() => setCopied((c) => (c === key ? null : c)), 1500);
    }
  };

  return (
    <>
      <div className="pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
        <Crosshair className="h-6 w-6 text-[#B4532A]" strokeWidth={1.5} />
      </div>

      {/* Picked points, moved every frame by the viewer like real pins */}
      <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
        {picks.map((p, i) => (
          <div
            key={p.id}
            ref={(el) => {
              registerPin(p.id, el);
              return () => registerPin(p.id, null);
            }}
            data-visible="false"
            className="absolute left-0 top-0 data-[visible=false]:hidden"
          >
            <span className="absolute -left-3 -top-3 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#B4532A] text-[10px] font-bold text-white shadow-lg">
              {i + 1}
            </span>
          </div>
        ))}
      </div>

      <div
        data-map-ui
        className="absolute right-16 top-3 z-40 w-72 sm:right-20 sm:top-6 max-w-[calc(100vw-2rem)] rounded-2xl border border-black/10 bg-white/95 p-3 text-stone-900 shadow-2xl backdrop-blur-xl"
      >
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-mono uppercase tracking-widest text-[#B4532A]">Map picker</span>
          {picks.length > 0 && (
            <button
              onClick={onClear}
              className="flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] text-stone-500 hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
            >
              <Trash2 className="h-3 w-3" /> Clear
            </button>
          )}
        </div>
        <p className="mb-2 text-xs leading-relaxed text-stone-600">
          Click the map to drop numbered points. For a route, click each corner of the road in order from the tower.
        </p>
        <div className="mb-2 flex items-center justify-between rounded-lg bg-stone-50 px-2.5 py-1.5 font-mono text-[11px] text-stone-700">
          <span>Centre ⌖</span>
          <span>
            x {round3(camera.x)} · y {round3(camera.y)} · zoom {camera.zoom.toFixed(1)}
          </span>
        </div>

        {picks.length > 0 && (
          <>
            <ul className="mb-2 max-h-56 space-y-1 overflow-y-auto">
              {picks.map((p, i) => (
                <li key={p.id} className="flex items-center gap-2 rounded-lg px-1.5 py-1 hover:bg-stone-50">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#B4532A] text-[10px] font-bold text-white">
                    {i + 1}
                  </span>
                  <span className="flex-1 font-mono text-[11px] text-stone-700">
                    x: {round3(p.x)}, y: {round3(p.y)}
                  </span>
                  <button
                    onClick={() => copy(p.id, `x: ${round3(p.x)},\ny: ${round3(p.y)},`)}
                    className="rounded p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
                    aria-label={`Copy point ${i + 1}`}
                  >
                    {copied === p.id ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    onClick={() => onRemove(p.id)}
                    className="rounded p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
                    aria-label={`Remove point ${i + 1}`}
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
            <div className="grid grid-cols-2 gap-1.5">
              <button
                onClick={() => copy('places', picks.map(amenitySnippet).join('\n'))}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-[#18191B] px-2 py-2 text-xs text-white cursor-pointer"
              >
                {copied === 'places' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied === 'places' ? 'Copied' : 'As places'}
              </button>
              <button
                onClick={() => copy('route', routeSnippet(picks))}
                className="flex items-center justify-center gap-1.5 rounded-lg bg-[#18191B] px-2 py-2 text-xs text-white cursor-pointer"
              >
                {copied === 'route' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                {copied === 'route' ? 'Copied' : 'As a route'}
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
};
