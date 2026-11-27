'use client';

import React, { useState, useRef, useEffect } from 'react';
import { Floor } from '@/types/project';
import { ChevronDown, Layers } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FloorDropdownProps {
  floors: Floor[];
  selectedFloorId: string;
  onSelectFloor: (floorId: string) => void;
}

export const FloorDropdown: React.FC<FloorDropdownProps> = ({
  floors,
  selectedFloorId,
  onSelectFloor,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const selectedFloor = floors.find((f) => f.id === selectedFloorId) || floors[0];

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <div ref={dropdownRef} className="relative">
      <button
        onClick={() => setIsOpen((prev) => !prev)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs text-stone-800 hover:text-black hover:bg-black/5 transition-all cursor-pointer font-medium"
        aria-label="Select Floor Level"
        title="Select Building Floor"
      >
        <Layers className="w-3.5 h-3.5 text-[#9E7E52]" />
        <span>{selectedFloor.label}</span>
        <span className="text-[10px] text-stone-500 font-mono hidden sm:inline">
          ({selectedFloor.elevation.split(' ')[0]})
        </span>
        <ChevronDown
          className={cn('w-3.5 h-3.5 text-stone-500 transition-transform duration-200', isOpen && 'rotate-180')}
        />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-2 min-w-[210px] rounded-2xl bg-white/95 backdrop-blur-xl border border-black/10 p-1.5 shadow-2xl z-50 flex flex-col gap-1 animate-fade-in">
          {floors.map((floor) => {
            const isSelected = floor.id === selectedFloorId;
            return (
              <button
                key={floor.id}
                onClick={() => {
                  onSelectFloor(floor.id);
                  setIsOpen(false);
                }}
                className={cn(
                  'flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-all text-left cursor-pointer',
                  isSelected
                    ? 'bg-[#18191B] text-white font-medium shadow-sm'
                    : 'text-stone-700 hover:bg-stone-100 hover:text-black'
                )}
              >
                <div className="flex flex-col">
                  <span>{floor.label}</span>
                  <span
                    className={cn(
                      'text-[10px] font-mono',
                      isSelected ? 'text-white/70' : 'text-stone-400'
                    )}
                  >
                    {floor.elevation}
                  </span>
                </div>
                <span
                  className={cn(
                    'w-1.5 h-1.5 rounded-full shrink-0',
                    isSelected ? 'bg-[#C2A177]' : 'bg-transparent'
                  )}
                />
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
