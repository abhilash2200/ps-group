'use client';

import React from 'react';
import { Hotspot } from '@/types/project';
import { X, Navigation } from 'lucide-react';
import { cn } from '@/lib/utils';

interface HotspotOverlayProps {
  hotspots: Hotspot[];
  activeHotspot: Hotspot | null;
  onSelectHotspot: (hotspot: Hotspot | null) => void;
  /**
   * Pins are positioned imperatively by the render loop every frame (no React
   * re-render), so they stay locked to the panorama while dragging.
   */
  registerPin: (id: string, el: HTMLDivElement | null) => void;
}

const HotspotOverlayImpl: React.FC<HotspotOverlayProps> = ({
  hotspots,
  activeHotspot,
  onSelectHotspot,
  registerPin,
}) => {
  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
      {hotspots.map((hotspot) => {
        const isActive = activeHotspot?.id === hotspot.id;

        return (
          <div
            key={hotspot.id}
            ref={(el) => {
              registerPin(hotspot.id, el);
              return () => registerPin(hotspot.id, null);
            }}
            data-visible="false"
            data-focus="false"
            style={{ willChange: 'transform' }}
            className="group/pin absolute top-0 left-0 pointer-events-auto transition-opacity duration-300 data-[visible=false]:opacity-0 data-[visible=false]:pointer-events-none"
            data-pano-ui
          >
            <button
              onClick={() => onSelectHotspot(isActive ? null : hotspot)}
              className={cn(
                'group relative flex items-center justify-center p-2 rounded-full cursor-pointer focus:outline-none focus-visible:outline-2 focus-visible:outline-[#9E7E52] transition-transform duration-500',
                isActive && '-translate-y-10'
              )}
              aria-label={`View landmark ${hotspot.name}`}
              aria-pressed={isActive}
            >
              {/* Radar pulse aura */}
              <span className="absolute w-8 h-8 rounded-full bg-[#9E7E52]/25 animate-ping" />
              <span className="absolute w-6 h-6 rounded-full bg-[#9E7E52]/40" />

              {/* Center Dot */}
              <span className="relative w-4 h-4 rounded-full bg-white shadow-lg border-2 border-stone-900 group-hover:scale-125 transition-transform flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-[#9E7E52]" />
              </span>

              {/*
                Name tag: pops up when the landmark is in focus (near the middle of the
                screen), hovered, keyboard-focused or selected. The stem grows up first,
                then the tag rises in; leaving is quicker.
              */}
              <span className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 flex flex-col items-center">
                <span
                  className={cn(
                    'whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-medium tracking-wide shadow-lg',
                    'pointer-events-none group-data-[focus=true]/pin:pointer-events-auto group-hover/pin:pointer-events-auto',
                    isActive && 'pointer-events-auto',
                    'opacity-0 translate-y-1.5 scale-90 transition-[opacity,transform,background-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
                    'group-data-[focus=true]/pin:opacity-100 group-data-[focus=true]/pin:translate-y-0 group-data-[focus=true]/pin:scale-100 group-data-[focus=true]/pin:delay-150',
                    'group-hover/pin:opacity-100 group-hover/pin:translate-y-0 group-hover/pin:scale-100',
                    'group-has-[:focus-visible]/pin:opacity-100 group-has-[:focus-visible]/pin:translate-y-0 group-has-[:focus-visible]/pin:scale-100',
                    isActive && 'opacity-100 translate-y-0 scale-100',
                    isActive
                      ? 'bg-[#9E7E52] text-white'
                      : 'bg-[#18191B]/85 text-white backdrop-blur-sm group-hover:bg-[#18191B]'
                  )}
                >
                  {hotspot.name}
                </span>
                <span
                  className={cn(
                    'h-9 w-px origin-bottom bg-gradient-to-b from-white to-white/40 shadow-[0_0_2px_rgba(0,0,0,0.35)]',
                    'scale-y-0 transition-transform duration-300 ease-out',
                    'group-data-[focus=true]/pin:scale-y-100 group-hover/pin:scale-y-100 group-has-[:focus-visible]/pin:scale-y-100',
                    isActive && 'scale-y-100'
                  )}
                />
              </span>
            </button>
          </div>
        );
      })}

      {/* Active Hotspot Detail Card Popover */}
      {activeHotspot && (
        <div
          className="absolute bottom-6 sm:bottom-8 left-4 sm:left-8 z-30 pointer-events-auto max-w-sm sm:max-w-md pano-fade-in"
          data-pano-ui
        >
          <div className="bg-white/95 backdrop-blur-xl rounded-2xl p-5 sm:p-6 border border-black/10 text-stone-900 shadow-2xl relative">
            <button
              onClick={() => onSelectHotspot(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-stone-400 hover:text-stone-900 hover:bg-stone-100 transition-colors"
              aria-label="Dismiss hotspot details"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#9E7E52] mb-1.5 font-medium">
              <Navigation className="w-3.5 h-3.5" />
              <span>{activeHotspot.category}</span>
              <span className="text-stone-300">•</span>
              <span className="text-stone-600">{activeHotspot.distance}</span>
            </div>

            <h3 className="text-lg font-medium tracking-wide text-stone-900 mb-2">
              {activeHotspot.name}
            </h3>

            <p className="text-xs sm:text-sm text-stone-600 font-normal leading-relaxed">
              {activeHotspot.description}
            </p>

            <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-[11px] text-stone-400 font-mono">
              <span>Bearing:</span>
              <span>
                Yaw: {activeHotspot.yaw}° / Pitch: {activeHotspot.pitch}°
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const HotspotOverlay = React.memo(HotspotOverlayImpl);
