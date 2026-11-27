'use client';

import React, { useState, useSyncExternalStore } from 'react';
import { Check, Copy, Crosshair, Trash2, X } from 'lucide-react';
import { CameraStore, useCamera } from '@/lib/panorama/camera-store';
import { wrapYaw } from '@/lib/panorama/projection';

export interface PickedPoint {
  id: string;
  yaw: number;
  pitch: number;
}

/** True when the page URL contains ?pick (read without forcing a Suspense boundary). */
export function usePickMode(): boolean {
  return useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).has('pick'),
    () => false
  );
}

const round1 = (n: number) => Math.round(n * 10) / 10;

export const toConfigSnippet = (p: PickedPoint, index: number) => `{
  id: "hs-new-${index + 1}",
  name: "New landmark ${index + 1}",
  category: "Landmark",
  description: "",
  distance: "",
  yaw: ${round1(wrapYaw(p.yaw))},
  pitch: ${round1(p.pitch)},
},`;

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

interface HotspotPickerProps {
  store: CameraStore;
  picks: PickedPoint[];
  onRemove: (id: string) => void;
  onClear: () => void;
  registerPin: (id: string, el: HTMLDivElement | null) => void;
}

/**
 * Authoring tool (open the site with ?pick): click anywhere on the panorama to get
 * its yaw/pitch, ready to paste into project-config.ts.
 */
export const HotspotPicker: React.FC<HotspotPickerProps> = ({ store, picks, onRemove, onClear, registerPin }) => {
  const camera = useCamera(store);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copy = async (id: string, text: string) => {
    if (await copyText(text)) {
      setCopiedId(id);
      setTimeout(() => setCopiedId((c) => (c === id ? null : c)), 1500);
    }
  };

  return (
    <>
      {/* Centre crosshair: the current hlookat / vlookat (useful for northYaw) */}
      <div className="pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2">
        <Crosshair className="h-6 w-6 text-white drop-shadow-[0_0_2px_rgba(0,0,0,0.9)]" strokeWidth={1.5} />
      </div>

      {/* Picked markers, positioned every frame by the viewer like real pins */}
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
            <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-[#B4532A] text-[10px] font-bold text-white shadow-lg">
              {i + 1}
            </span>
          </div>
        ))}
      </div>

      <div
        data-pano-ui
        className="absolute left-4 top-24 z-40 w-72 max-w-[calc(100vw-2rem)] rounded-2xl border border-black/10 bg-white/95 p-3 text-stone-900 shadow-2xl backdrop-blur-xl"
      >
        <div className="mb-2 flex items-center justify-between">
          <span className="text-[11px] font-mono uppercase tracking-widest text-[#B4532A]">Hotspot picker</span>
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
          Click a spot on the panorama to get its position. Drag still pans.
        </p>

        <div className="mb-2 flex items-center justify-between rounded-lg bg-stone-50 px-2.5 py-1.5 font-mono text-[11px] text-stone-700">
          <span>Centre ⌖</span>
          <span>
            yaw {round1(camera.hlookat)} · pitch {round1(camera.vlookat)}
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
                    yaw: {round1(wrapYaw(p.yaw))}, pitch: {round1(p.pitch)}
                  </span>
                  <button
                    onClick={() => copy(p.id, `yaw: ${round1(wrapYaw(p.yaw))},\npitch: ${round1(p.pitch)},`)}
                    className="rounded p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
                    aria-label={`Copy point ${i + 1}`}
                  >
                    {copiedId === p.id ? <Check className="h-3.5 w-3.5 text-green-600" /> : <Copy className="h-3.5 w-3.5" />}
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
            <button
              onClick={() => copy('all', picks.map(toConfigSnippet).join('\n'))}
              className="flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#18191B] px-3 py-2 text-xs text-white cursor-pointer"
            >
              {copiedId === 'all' ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiedId === 'all' ? 'Copied' : 'Copy all as config'}
            </button>
          </>
        )}
      </div>
    </>
  );
};
