'use client';

import React from 'react';
import { Hotspot } from '@/types/project';
import { MapPin, X, Navigation } from 'lucide-react';
import type { ScreenPoint } from '@/lib/panorama/projection';

interface HotspotOverlayProps {
  hotspots: Hotspot[];
  /** Projects a yaw/pitch (degrees) to container pixels. Must match the active renderer. */
  project: (yaw: number, pitch: number) => ScreenPoint;
  containerWidth: number;
  containerHeight: number;
  activeHotspot: Hotspot | null;
  onSelectHotspot: (hotspot: Hotspot | null) => void;
}

export const HotspotOverlay: React.FC<HotspotOverlayProps> = ({
  hotspots,
  project,
  containerWidth,
  containerHeight,
  activeHotspot,
  onSelectHotspot,
}) => {
  if (!containerWidth || !containerHeight) return null;

  const visibleHotspots = hotspots.map((hs) => {
    const point = project(hs.yaw, hs.pitch);
    return {
      hotspot: hs,
      screenX: point.x,
      screenY: point.y,
      isVisible: point.visible && Number.isFinite(point.x) && Number.isFinite(point.y),
    };
  });

  return (
    <div className="absolute inset-0 pointer-events-none overflow-hidden z-20">
      {visibleHotspots.map(({ hotspot, screenX, screenY, isVisible }) => {
        if (!isVisible) return null;
        const isActive = activeHotspot?.id === hotspot.id;

        return (
          <div
            key={hotspot.id}
            style={{
              transform: `translate3d(${Math.round(screenX)}px, ${Math.round(screenY)}px, 0) translate(-50%, -50%)`,
              willChange: 'transform',
            }}
            className="absolute top-0 left-0 pointer-events-auto"
            data-pano-ui
          >
            {/* Interactive Pin Marker */}
            <button
              onClick={() => onSelectHotspot(isActive ? null : hotspot)}
              className="pano-fade-in group relative flex items-center justify-center p-2 rounded-full cursor-pointer focus:outline-none"
              aria-label={`View landmark ${hotspot.name}`}
            >
              {/* Radar pulse aura */}
              <span className="absolute w-8 h-8 rounded-full bg-[#9E7E52]/25 animate-ping" />
              <span className="absolute w-6 h-6 rounded-full bg-[#9E7E52]/40" />

              {/* Center Dot */}
              <span className="relative w-4 h-4 rounded-full bg-white shadow-lg border-2 border-stone-900 group-hover:scale-125 transition-transform flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-[#9E7E52]" />
              </span>

              {/* Tooltip on hover */}
              {!isActive && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 hidden group-hover:flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass-panel text-[11px] text-stone-900 whitespace-nowrap shadow-xl border border-black/10 pointer-events-none">
                  <MapPin className="w-3 h-3 text-[#9E7E52]" />
                  <span className="font-medium">{hotspot.name}</span>
                  <span className="text-stone-500">({hotspot.distance})</span>
                </div>
              )}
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
