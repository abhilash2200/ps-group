'use client';

import React, { useEffect, useRef } from 'react';
import {
  Plus,
  Minus,
  RotateCcw,
  Maximize2,
  Minimize2,
  Smartphone,
  Play,
  Pause,
  MapPin,
  Keyboard,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Hotspot } from '@/types/project';
import { DEFAULT_FOV, MAX_FOV, MIN_FOV, ZOOM_REFERENCE_FOV } from '@/lib/panorama/types';

export type ControlsPanel = 'landmarks' | 'help' | null;

interface ViewerControlsProps {
  fov: number;
  onSetFov: (fov: number) => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onResetView: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  isAutoRotate: boolean;
  onToggleAutoRotate: () => void;
  gyroscopeAvailable: boolean;
  gyroscopeActive: boolean;
  onToggleGyroscope: () => void;
  hotspots: Hotspot[];
  activeHotspotId?: string | null;
  onSelectLandmark: (hotspot: Hotspot) => void;
  openPanel: ControlsPanel;
  onOpenPanelChange: (panel: ControlsPanel) => void;
}

// Logarithmic zoom scale feels linear to the eye: 0 = widest, 1 = closest
const ZOOM_RANGE = Math.log(MAX_FOV / MIN_FOV);
const fovToSlider = (fov: number) => Math.min(1, Math.max(0, Math.log(MAX_FOV / fov) / ZOOM_RANGE));
const sliderToFov = (t: number) => MAX_FOV / Math.exp(t * ZOOM_RANGE);

const SHORTCUTS: [string, string][] = [
  ['Drag  /  ← → ↑ ↓', 'Look around'],
  ['Scroll  /  + −', 'Zoom'],
  ['Double-click', 'Zoom to a point'],
  ['Space', 'Auto-rotate'],
  ['F', 'Fullscreen'],
  ['0  /  R', 'Reset view'],
  ['?', 'Show shortcuts'],
];

const ControlButton: React.FC<{
  label: string;
  shortcut?: string;
  active?: boolean;
  pressed?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ label, shortcut, active, pressed, onClick, children }) => (
  <div className="relative group/tip">
    <button
      onClick={onClick}
      aria-label={label}
      aria-pressed={pressed}
      className={cn(
        'p-2 sm:p-2.5 rounded-xl active:scale-90 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-[#9E7E52]',
        active ? 'bg-[#18191B] text-white shadow-sm' : 'text-stone-700 hover:text-black hover:bg-black/5'
      )}
    >
      {children}
    </button>
    {/* Tooltip (pointer devices only) */}
    <span className="pointer-events-none absolute bottom-full mb-3 left-1/2 -translate-x-1/2 hidden [@media(hover:hover)]:flex items-center gap-2 whitespace-nowrap rounded-lg bg-[#18191B] px-2.5 py-1.5 text-[11px] text-white opacity-0 translate-y-1 transition-all duration-150 group-hover/tip:opacity-100 group-hover/tip:translate-y-0">
      {label}
      {shortcut && (
        <kbd className="rounded border border-white/20 px-1 font-mono text-[10px] text-white/70">{shortcut}</kbd>
      )}
    </span>
  </div>
);

const ZoomSlider: React.FC<{ fov: number; onSetFov: (fov: number) => void }> = ({ fov, onSetFov }) => {
  const trackRef = useRef<HTMLDivElement>(null);
  const t = fovToSlider(fov);
  const defaultT = fovToSlider(DEFAULT_FOV);

  const setFromPointer = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect) return;
    onSetFov(sliderToFov(Math.min(1, Math.max(0, (clientX - rect.left) / rect.width))));
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const steps: Record<string, number> = { ArrowUp: 0.05, ArrowRight: 0.05, ArrowDown: -0.05, ArrowLeft: -0.05, PageUp: 0.2, PageDown: -0.2 };
    if (e.key in steps) {
      onSetFov(sliderToFov(Math.min(1, Math.max(0, t + steps[e.key]))));
    } else if (e.key === 'Home') {
      onSetFov(MAX_FOV);
    } else if (e.key === 'End') {
      onSetFov(MIN_FOV);
    } else {
      return;
    }
    e.preventDefault();
    e.stopPropagation(); // don't also pan the panorama
  };

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={0}
      aria-label="Zoom"
      aria-orientation="horizontal"
      aria-valuemin={1}
      aria-valuemax={Math.round((MAX_FOV / MIN_FOV) * 10) / 10}
      aria-valuenow={Math.round((MAX_FOV / fov) * 10) / 10}
      aria-valuetext={`${(ZOOM_REFERENCE_FOV / fov).toFixed(1)}x`}
      onKeyDown={onKeyDown}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId);
        setFromPointer(e.clientX);
      }}
      onPointerMove={(e) => {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) setFromPointer(e.clientX);
      }}
      className="group/slider relative mx-1 hidden h-8 w-24 cursor-ew-resize touch-none rounded-full focus-visible:outline-2 focus-visible:outline-[#9E7E52] sm:block"
    >
      <span className="absolute top-1/2 left-1 right-1 h-1 -translate-y-1/2 rounded-full bg-black/10" />
      <span
        className="absolute top-1/2 left-1 h-1 -translate-y-1/2 rounded-full bg-[#9E7E52]"
        style={{ width: `calc((100% - 0.5rem) * ${t})` }}
      />
      {/* Default zoom tick */}
      <span
        className="absolute top-1/2 h-3 w-px -translate-y-1/2 bg-stone-500/60"
        style={{ left: `calc(0.25rem + (100% - 0.5rem) * ${defaultT})` }}
      />
      <span
        className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[#18191B] bg-white shadow transition-transform group-hover/slider:scale-110 group-active/slider:scale-125"
        style={{ left: `calc(0.25rem + (100% - 0.5rem) * ${t})` }}
      />
    </div>
  );
};

const Popover: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({
  title,
  onClose,
  children,
}) => (
  <div className="pano-fade-in absolute bottom-full left-1/2 mb-3 w-72 max-w-[calc(100vw-2rem)] -translate-x-1/2 rounded-2xl border border-black/10 bg-white/95 p-2 text-stone-900 shadow-2xl backdrop-blur-xl">
    <div className="flex items-center justify-between px-2 pb-1.5 pt-1">
      <span className="text-[11px] font-mono uppercase tracking-widest text-[#9E7E52]">{title}</span>
      <button
        onClick={onClose}
        className="rounded-full p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
        aria-label="Close"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
    {children}
  </div>
);

export const ViewerControls: React.FC<ViewerControlsProps> = ({
  fov,
  onSetFov,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onResetView,
  isFullscreen,
  onToggleFullscreen,
  isAutoRotate,
  onToggleAutoRotate,
  gyroscopeAvailable,
  gyroscopeActive,
  onToggleGyroscope,
  hotspots,
  activeHotspotId,
  onSelectLandmark,
  openPanel,
  onOpenPanelChange,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const zoomMultiplier = ZOOM_REFERENCE_FOV / fov;

  // Close popovers on outside click / Escape
  useEffect(() => {
    if (!openPanel) return;
    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) onOpenPanelChange(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenPanelChange(null);
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [openPanel, onOpenPanelChange]);

  const toggle = (panel: Exclude<ControlsPanel, null>) => onOpenPanelChange(openPanel === panel ? null : panel);

  return (
    <div ref={rootRef} className="relative">
      {openPanel === 'landmarks' && (
        <Popover title={`Landmarks · ${hotspots.length}`} onClose={() => onOpenPanelChange(null)}>
          <ul className="max-h-72 overflow-y-auto">
            {hotspots.map((h) => {
              const active = h.id === activeHotspotId;
              return (
                <li key={h.id}>
                  <button
                    onClick={() => {
                      onSelectLandmark(h);
                      onOpenPanelChange(null);
                    }}
                    className={cn(
                      'flex w-full items-start gap-3 rounded-xl px-2.5 py-2 text-left transition-colors cursor-pointer',
                      active ? 'bg-[#18191B] text-white' : 'hover:bg-black/5'
                    )}
                  >
                    <MapPin className={cn('mt-0.5 h-4 w-4 shrink-0', active ? 'text-white' : 'text-[#9E7E52]')} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{h.name}</span>
                      <span className={cn('block text-[11px]', active ? 'text-white/70' : 'text-stone-500')}>
                        {h.category} · {h.distance}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </Popover>
      )}

      {openPanel === 'help' && (
        <Popover title="Shortcuts" onClose={() => onOpenPanelChange(null)}>
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 px-2 pb-2 text-xs">
            {SHORTCUTS.map(([keys, action]) => (
              <React.Fragment key={action}>
                <dt>
                  <kbd className="whitespace-nowrap rounded-md border border-black/10 bg-stone-50 px-1.5 py-0.5 font-mono text-[11px] text-stone-700">
                    {keys}
                  </kbd>
                </dt>
                <dd className="text-stone-600">{action}</dd>
              </React.Fragment>
            ))}
          </dl>
        </Popover>
      )}

      <div className="glass-panel flex flex-row items-center gap-0.5 sm:gap-1 rounded-2xl border border-black/10 p-1 sm:p-1.5 shadow-xl select-none">
        {hotspots.length > 0 && (
          <>
            <ControlButton
              label="Landmarks"
              active={openPanel === 'landmarks'}
              pressed={openPanel === 'landmarks'}
              onClick={() => toggle('landmarks')}
            >
              <MapPin className="h-4 w-4" />
            </ControlButton>
            <div className="mx-0.5 h-5 w-px shrink-0 bg-black/10" />
          </>
        )}

        <ControlButton label="Zoom in" shortcut="+" onClick={onZoomIn}>
          <Plus className="h-4 w-4" />
        </ControlButton>

        <ZoomSlider fov={fov} onSetFov={onSetFov} />

        <button
          onClick={onResetZoom}
          className="w-9 rounded-lg px-1 py-1 text-center font-mono text-[10px] font-medium tabular-nums text-[#9E7E52] transition-colors hover:bg-black/5 hover:text-stone-900 cursor-pointer"
          title="Reset zoom"
          aria-label={`Zoom ${zoomMultiplier.toFixed(1)}x. Reset zoom`}
        >
          {zoomMultiplier.toFixed(1)}x
        </button>

        <ControlButton label="Zoom out" shortcut="−" onClick={onZoomOut}>
          <Minus className="h-4 w-4" />
        </ControlButton>

        <div className="mx-0.5 h-5 w-px shrink-0 bg-black/10" />

        <ControlButton
          label={isAutoRotate ? 'Pause rotation' : 'Auto-rotate'}
          shortcut="Space"
          active={isAutoRotate}
          pressed={isAutoRotate}
          onClick={onToggleAutoRotate}
        >
          {isAutoRotate ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </ControlButton>

        <ControlButton label="Reset view" shortcut="R" onClick={onResetView}>
          <RotateCcw className="h-4 w-4" />
        </ControlButton>

        {gyroscopeAvailable && (
          <ControlButton
            label={gyroscopeActive ? 'Stop motion control' : 'Look by moving your phone'}
            active={gyroscopeActive}
            pressed={gyroscopeActive}
            onClick={onToggleGyroscope}
          >
            <Smartphone className="h-4 w-4" />
          </ControlButton>
        )}

        <ControlButton
          label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
          shortcut="F"
          onClick={onToggleFullscreen}
        >
          {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
        </ControlButton>

        <div className="[@media(pointer:coarse)]:hidden">
          <ControlButton
            label="Keyboard shortcuts"
            shortcut="?"
            active={openPanel === 'help'}
            pressed={openPanel === 'help'}
            onClick={() => toggle('help')}
          >
            <Keyboard className="h-4 w-4" />
          </ControlButton>
        </div>
      </div>
    </div>
  );
};
