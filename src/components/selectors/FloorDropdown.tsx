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
        className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs text-brand-navy-deep hover:text-brand-navy hover:bg-white/60 transition-all cursor-pointer font-medium"
        aria-label="Select Floor Level"
        title="Select Building Floor"
      >
        <Layers className="w-3.5 h-3.5 text-brand-navy" />
        <span>{selectedFloor.label}</span>
        <span className="text-[10px] text-brand-navy-deep/60 font-mono hidden sm:inline">
          ({selectedFloor.elevation.split(' ')[0]})
        </span>
        <ChevronDown
          className={cn('w-3.5 h-3.5 text-brand-navy/60 transition-transform duration-200', isOpen && 'rotate-180')}
        />
      </button>

      {isOpen && (
        <div className="absolute top-full left-0 mt-2 min-w-[210px] glass-brand rounded-2xl p-1.5 z-50 flex flex-col gap-1 animate-fade-in">
          {floors.map((floor) => {
            const isSelected = floor.id === selectedFloorId;
            return (
              <button
                key={floor.id}
                disabled={floor.floorNumber === 10 || floor.floorNumber === 20}
                onClick={() => {
                  onSelectFloor(floor.id);
                  setIsOpen(false);
                }}
                className={cn(
                  'flex items-center justify-between px-3 py-2 rounded-xl text-xs transition-all text-left cursor-pointer disabled:cursor-not-allowed disabled:opacity-50',
                  isSelected
                    ? 'bg-gradient-to-br from-brand-navy to-brand-navy-deep text-white shadow-[0_6px_16px_-6px_rgba(0,41,122,0.7)] font-medium'
                    : 'text-brand-navy-deep enabled:hover:bg-white/60 enabled:hover:text-brand-navy'
                )}
              >
                <div className="flex flex-col">
                  <span>{floor.label}</span>
                  <span
                    className={cn(
                      'text-[10px] font-mono',
                      isSelected ? 'text-white/70' : 'text-brand-navy-deep/50'
                    )}
                  >
                    {floor.elevation}
                  </span>
                </div>
                <span
                  className={cn(
                    'w-1.5 h-1.5 rounded-full shrink-0',
                    isSelected ? 'bg-brand-red' : 'bg-transparent'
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
