'use client';

import React from 'react';
import { Plus, Minus, RotateCcw, Maximize2, Minimize2, Smartphone, Play, Pause } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ViewerControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetView: () => void;
  zoomMultiplier?: number;
  onResetZoom?: () => void;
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
  zoomMultiplier = 1.0,
  onResetZoom,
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
        title="Zoom In (+ or Scroll Up)"
      >
        <Plus className="w-4 h-4" />
      </button>

      {/* Live Zoom Multiplier Pill */}
      {zoomMultiplier && (
        <button
          onClick={onResetZoom || onResetView}
          className="px-1.5 py-1 text-[10px] font-mono text-center text-[#C2A177] hover:text-white transition-colors cursor-pointer rounded-lg hover:bg-white/5"
          title="Click to reset zoom"
        >
          {zoomMultiplier.toFixed(1)}x
        </button>
      )}

      {/* Zoom Out */}
      <button
        onClick={onZoomOut}
        className="p-2.5 rounded-xl text-white/80 hover:text-white hover:bg-white/10 active:scale-90 transition-all cursor-pointer"
        aria-label="Zoom Out"
        title="Zoom Out (- or Scroll Down)"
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
        title="Reset Panorama Center & Zoom"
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
