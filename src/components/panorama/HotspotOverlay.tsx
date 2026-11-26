'use client';

import React from 'react';
import { Hotspot } from '@/types/project';
import { MapPin, X, Navigation } from 'lucide-react';

interface HotspotOverlayProps {
  hotspots: Hotspot[];
  hlookat: number; // Current horizontal look angle (-180 to 180)
  vlookat: number; // Current vertical look angle (-90 to 90)
  fov: number;     // Field of view in degrees (e.g. 75)
  containerWidth: number;
  containerHeight: number;
  activeHotspot: Hotspot | null;
  onSelectHotspot: (hotspot: Hotspot | null) => void;
}

export const HotspotOverlay: React.FC<HotspotOverlayProps> = ({
  hotspots,
  hlookat,
  vlookat,
  fov,
  containerWidth,
  containerHeight,
  activeHotspot,
  onSelectHotspot,
}) => {
  if (!containerWidth || !containerHeight) return null;

  // Calculate screen coordinates from spherical yaw/pitch relative to camera lookat and fov
  const visibleHotspots = hotspots.map((hs) => {
    // Normalize delta yaw into range [-180, 180]
    let deltaYaw = hs.yaw - hlookat;
    while (deltaYaw > 180) deltaYaw -= 360;
    while (deltaYaw < -180) deltaYaw += 360;

    const deltaPitch = hs.pitch - vlookat;

    // Field of view coverage
    const halfFovX = fov / 2;
    // Aspect ratio vertical FOV
    const halfFovY = (fov * (containerHeight / containerWidth)) / 2;

    // Check if within visible field of view (with buffer)
    const isVisible =
      Math.abs(deltaYaw) <= halfFovX * 1.15 && Math.abs(deltaPitch) <= halfFovY * 1.15;

    // Screen pixel coordinates
    const screenX = containerWidth / 2 + (deltaYaw / halfFovX) * (containerWidth / 2);
    // Invert vertical pitch (positive pitch is upward)
    const screenY = containerHeight / 2 - (deltaPitch / halfFovY) * (containerHeight / 2);

    return {
      hotspot: hs,
      screenX,
      screenY,
      isVisible,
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
          >
            {/* Interactive Pin Marker */}
            <button
              onClick={() => onSelectHotspot(isActive ? null : hotspot)}
              className="group relative flex items-center justify-center p-2 rounded-full cursor-pointer focus:outline-none"
              aria-label={`View landmark ${hotspot.name}`}
            >
              {/* Radar pulse aura */}
              <span className="absolute w-8 h-8 rounded-full bg-[#C2A177]/25 animate-ping" />
              <span className="absolute w-6 h-6 rounded-full bg-[#C2A177]/40" />

              {/* Center Dot */}
              <span className="relative w-4 h-4 rounded-full bg-white shadow-lg border-2 border-[#1A1A1A] group-hover:scale-125 transition-transform flex items-center justify-center">
                <span className="w-1.5 h-1.5 rounded-full bg-[#C2A177]" />
              </span>

              {/* Tooltip on hover */}
              {!isActive && (
                <div className="absolute top-full left-1/2 -translate-x-1/2 mt-2 hidden group-hover:flex items-center gap-1.5 px-3 py-1.5 rounded-lg glass-panel-dark text-[11px] text-white whitespace-nowrap shadow-xl border border-white/10 pointer-events-none">
                  <MapPin className="w-3 h-3 text-[#C2A177]" />
                  <span>{hotspot.name}</span>
                  <span className="text-white/40">({hotspot.distance})</span>
                </div>
              )}
            </button>
          </div>
        );
      })}

      {/* Active Hotspot Detail Card Popover */}
      {activeHotspot && (
        <div className="absolute bottom-6 sm:bottom-8 left-4 sm:left-8 z-30 pointer-events-auto max-w-sm sm:max-w-md animate-fade-in">
          <div className="glass-panel-dark rounded-2xl p-5 sm:p-6 border border-white/15 text-white shadow-2xl relative">
            <button
              onClick={() => onSelectHotspot(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Dismiss hotspot details"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#C2A177] mb-1.5">
              <Navigation className="w-3.5 h-3.5" />
              <span>{activeHotspot.category}</span>
              <span className="text-white/30">•</span>
              <span className="text-white/70">{activeHotspot.distance}</span>
            </div>

            <h3 className="text-lg font-normal tracking-wide text-white mb-2">
              {activeHotspot.name}
            </h3>

            <p className="text-xs sm:text-sm text-white/75 font-light leading-relaxed">
              {activeHotspot.description}
            </p>

            <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between text-[11px] text-white/40 font-mono">
              <span>Spherical Coordinates:</span>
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
