'use client';

import React from 'react';
import { Floor, Hotspot } from '@/types/project';

interface SightlinesSectionProps {
  currentFloor: Floor;
  activeHotspot: Hotspot | null;
  onSelectHotspot: (hotspot: Hotspot | null) => void;
}

export const SightlinesSection: React.FC<SightlinesSectionProps> = ({
  currentFloor,
  activeHotspot,
  onSelectHotspot,
}) => {
  return (
    <section className="w-full bg-[#0E1015] py-16 px-4 sm:px-8 lg:px-16">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="text-xs font-mono uppercase tracking-widest text-[#C2A177] mb-1">
              Interactive Sightlines
            </div>
            <h3 className="text-xl sm:text-2xl font-light text-white">
              Surrounding Landmarks Visible From {currentFloor.label}
            </h3>
          </div>
          <div className="text-xs font-mono text-white/50">{currentFloor.hotspots.length} Key Landmarks Mapped</div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {currentFloor.hotspots.map((hotspot) => {
            const isActive = activeHotspot?.id === hotspot.id;
            return (
              <div
                key={hotspot.id}
                onClick={() => onSelectHotspot(isActive ? null : hotspot)}
                className={`p-5 rounded-2xl border transition-all duration-200 cursor-pointer ${
                  isActive
                    ? 'bg-white/[0.08] border-[#C2A177] shadow-lg'
                    : 'bg-white/[0.02] border-white/5 hover:bg-white/[0.05] hover:border-white/10'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-mono mb-2">
                  <span className="text-[#C2A177] uppercase tracking-wider">{hotspot.category}</span>
                  <span className="text-white/40">{hotspot.distance}</span>
                </div>
                <h4 className="text-base font-normal text-white mb-2">{hotspot.name}</h4>
                <p className="text-xs text-white/60 font-light leading-relaxed">{hotspot.description}</p>
                <div className="mt-3 pt-3 border-t border-white/5 text-[11px] font-mono text-white/40 flex items-center justify-between">
                  <span>Bearing: {hotspot.yaw}°</span>
                  <span className="text-[#C2A177] text-xs">
                    {isActive ? 'Selected on 360°' : 'Click to highlight'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
