'use client';

import React from 'react';
import { Plus, Minus, RotateCcw, Maximize2, Minimize2, Smartphone, Play, Pause } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ViewerControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  isAutoRotate: boolean;
  onToggleAutoRotate: () => void;
  gyroscopeAvailable: boolean;
  gyroscopeActive: boolean;
  onToggleGyroscope: () => void;
}

export const ViewerControls: React.FC<ViewerControlsProps> = ({
  onZoomIn,
  onZoomOut,
  onResetView,
  isFullscreen,
  onToggleFullscreen,
  isAutoRotate,
  onToggleAutoRotate,
  gyroscopeAvailable,
  gyroscopeActive,
  onToggleGyroscope,
}) => {
  return (
    <div className="glass-panel-dark rounded-2xl p-1.5 shadow-2xl flex flex-col gap-1 border border-white/10 select-none">
      {/* Zoom In */}
      <button
        onClick={onZoomIn}
        className="p-2.5 rounded-xl text-white/80 hover:text-white hover:bg-white/10 active:scale-90 transition-all cursor-pointer"
        aria-label="Zoom In"
        title="Zoom In (+)"
      >
        <Plus className="w-4 h-4" />
      </button>

      {/* Zoom Out */}
      <button
        onClick={onZoomOut}
        className="p-2.5 rounded-xl text-white/80 hover:text-white hover:bg-white/10 active:scale-90 transition-all cursor-pointer"
        aria-label="Zoom Out"
        title="Zoom Out (-)"
      >
        <Minus className="w-4 h-4" />
      </button>

      <div className="w-full h-px bg-white/10 my-0.5" />

      {/* Auto Rotate */}
      <button
        onClick={onToggleAutoRotate}
        className={cn(
          'p-2.5 rounded-xl active:scale-90 transition-all cursor-pointer',
          isAutoRotate
            ? 'bg-[#C2A177] text-black font-semibold'
            : 'text-white/80 hover:text-white hover:bg-white/10'
        )}
        aria-label={isAutoRotate ? 'Pause Rotation' : 'Auto Rotate'}
        title={isAutoRotate ? 'Pause Rotation' : 'Auto Rotate'}
      >
        {isAutoRotate ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
      </button>

      {/* Reset View */}
      <button
        onClick={onResetView}
        className="p-2.5 rounded-xl text-white/80 hover:text-white hover:bg-white/10 active:scale-90 transition-all cursor-pointer"
        aria-label="Reset View"
        title="Reset Panorama Center"
      >
        <RotateCcw className="w-4 h-4" />
      </button>

      {/* Mobile Gyroscope */}
      {gyroscopeAvailable && (
        <button
          onClick={onToggleGyroscope}
          className={cn(
            'p-2.5 rounded-xl active:scale-90 transition-all cursor-pointer',
            gyroscopeActive
              ? 'bg-[#C2A177] text-black font-semibold'
              : 'text-white/80 hover:text-white hover:bg-white/10'
          )}
          aria-label="Toggle Gyroscope"
          title="Toggle Mobile Gyroscope"
        >
          <Smartphone className="w-4 h-4" />
        </button>
      )}

      {/* Fullscreen */}
      <button
        onClick={onToggleFullscreen}
        className="p-2.5 rounded-xl text-white/80 hover:text-white hover:bg-white/10 active:scale-90 transition-all cursor-pointer"
        aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
        title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
      >
        {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
      </button>
    </div>
  );
};
