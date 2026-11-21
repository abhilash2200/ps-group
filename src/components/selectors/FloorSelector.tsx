'use client';

import React from 'react';
import { Floor } from '@/types/project';
import { cn } from '@/lib/utils';
import { Layers } from 'lucide-react';

interface FloorSelectorProps {
  floors: Floor[];
  selectedFloorId: string;
  onSelectFloor: (floorId: string) => void;
}

export const FloorSelector: React.FC<FloorSelectorProps> = ({
  floors,
  selectedFloorId,
  onSelectFloor,
}) => {
  return (
    <div className="glass-panel-dark rounded-2xl p-2 sm:p-2.5 shadow-2xl flex flex-col gap-1.5 border border-white/10 select-none">
      <div className="px-2 pt-1 pb-1 hidden sm:flex items-center gap-1.5 border-b border-white/10 mb-1">
        <Layers className="w-3.5 h-3.5 text-[#C2A177]" />
        <span className="text-[10px] font-mono uppercase tracking-widest text-white/60">
          Elevations
        </span>
      </div>

      <div className="flex sm:flex-col gap-1 sm:gap-1.5 overflow-x-auto sm:overflow-visible">
        {floors.map((floor) => {
          const isSelected = floor.id === selectedFloorId;
          return (
            <button
              key={floor.id}
              onClick={() => onSelectFloor(floor.id)}
              className={cn(
                'group relative flex items-center justify-between sm:w-44 px-3 py-2 sm:py-2.5 rounded-xl transition-all duration-200 text-left cursor-pointer shrink-0',
                isSelected
                  ? 'bg-white text-black font-medium shadow-md'
                  : 'bg-white/[0.04] text-white/80 hover:bg-white/[0.1] hover:text-white'
              )}
            >
              <div className="flex flex-col">
                <span className="text-xs tracking-wider">{floor.label}</span>
                <span
                  className={cn(
                    'text-[10px] tracking-tight font-mono transition-colors hidden sm:block',
                    isSelected ? 'text-black/60' : 'text-white/40 group-hover:text-white/60'
                  )}
                >
                  {floor.elevation}
                </span>
              </div>

              {/* Indicator dot */}
              <span
                className={cn(
                  'w-2 h-2 rounded-full transition-all shrink-0 ml-2',
                  isSelected ? 'bg-[#C2A177] scale-110' : 'bg-white/20 group-hover:bg-white/40'
                )}
              />
            </button>
          );
        })}
      </div>
    </div>
  );
};
