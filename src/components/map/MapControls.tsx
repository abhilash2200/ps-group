'use client';

import React from 'react';
import { LocateFixed, Minus, Plus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MapControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onRecenter: () => void;
  className?: string;
}

const buttonClass =
  'flex h-10 w-10 items-center justify-center text-stone-700 hover:text-black hover:bg-black/5 active:scale-90 transition-all cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-[#9E7E52]';

const Tip: React.FC<{ label: string; shortcut: string }> = ({ label, shortcut }) => (
  <span className="pointer-events-none absolute right-full mr-3 top-1/2 -translate-y-1/2 hidden [@media(hover:hover)]:flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#18191B] px-2.5 py-1.5 text-[11px] text-white opacity-0 transition-opacity duration-150 group-hover/tip:opacity-100">
    {label}
    <kbd className="rounded border border-white/20 px-1 font-mono text-[10px] text-white/70">{shortcut}</kbd>
  </span>
);

/** Zoom in / out and back-to-tower, stacked on the right like a map app. */
export const MapControls: React.FC<MapControlsProps> = ({ onZoomIn, onZoomOut, onRecenter, className }) => (
  <div data-map-ui className={cn('flex flex-col gap-2', className)}>
    <div className="glass-panel flex flex-col overflow-hidden rounded-2xl shadow-xl">
      <div className="relative group/tip">
        <button onClick={onZoomIn} aria-label="Zoom in" className={buttonClass}>
          <Plus className="h-4 w-4" />
        </button>
        <Tip label="Zoom in" shortcut="+" />
      </div>
      <div className="mx-2 h-px bg-black/10" />
      <div className="relative group/tip">
        <button onClick={onZoomOut} aria-label="Zoom out" className={buttonClass}>
          <Minus className="h-4 w-4" />
        </button>
        <Tip label="Zoom out" shortcut="−" />
      </div>
    </div>
    <div className="relative group/tip glass-panel rounded-2xl shadow-xl">
      <button onClick={onRecenter} aria-label="Back to the tower" className={cn(buttonClass, 'rounded-2xl')}>
        <LocateFixed className="h-4 w-4" />
      </button>
      <Tip label="Back to the tower" shortcut="0" />
    </div>
  </div>
);
