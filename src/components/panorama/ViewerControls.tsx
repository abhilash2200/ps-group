'use client';

import React, { useEffect, useRef } from 'react';
import {
  Plus,
  Minus,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  Maximize2,
  Minimize2,
  Smartphone,
  Play,
  Pause,
  MapPin,
  Eye,
  EyeOff,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { Hotspot } from '@/types/project';

export type ControlsPanel = 'landmarks' | 'help' | null;

interface ViewerControlsProps {
  onZoomIn: () => void;
  onZoomOut: () => void;
  /** Nudge the view by degrees: positive yaw = right, positive pitch = up. */
  onPan: (dYaw: number, dPitch: number) => void;
  onResetView: () => void;
  isFullscreen: boolean;
  onToggleFullscreen: () => void;
  isAutoRotate: boolean;
  onToggleAutoRotate: () => void;
  hotspotsVisible: boolean;
  onToggleHotspots: () => void;
  gyroscopeAvailable: boolean;
  gyroscopeActive: boolean;
  onToggleGyroscope: () => void;
  hotspots: Hotspot[];
  activeHotspotId?: string | null;
  onSelectLandmark: (hotspot: Hotspot) => void;
  openPanel: ControlsPanel;
  onOpenPanelChange: (panel: ControlsPanel) => void;
  /** Bar folded away, leaving only a "show controls" button. */
  collapsed: boolean;
  onCollapsedChange: (collapsed: boolean) => void;
}

/** One click on an arrow turns this far (degrees); holding repeats a smaller step. */
const PAN_CLICK = { yaw: 10, pitch: 8 };
const PAN_HOLD = { yaw: 4, pitch: 3 };
const HOLD_DELAY_MS = 300;
const HOLD_INTERVAL_MS = 60;

const SHORTCUTS: [string, string][] = [
  ['Drag  /  ← → ↑ ↓', 'Look around'],
  ['Scroll  /  + −', 'Zoom'],
  ['Double-click', 'Zoom to a point'],
  ['Space', 'Auto-rotate'],
  ['H', 'Hide / show hotspots'],
  ['F', 'Fullscreen'],
  ['0  /  R', 'Reset view'],
  ['?', 'Show shortcuts'],
];

const buttonClass = (active?: boolean) =>
  cn(
    'p-2 sm:p-2.5 rounded-xl active:scale-90 transition-all cursor-pointer touch-manipulation focus-visible:outline-2 focus-visible:outline-brand-red',
    active ? 'bg-gradient-to-br from-brand-navy to-brand-navy-deep text-white shadow-[0_6px_16px_-6px_rgba(0,41,122,0.7)]' : 'text-brand-navy-deep hover:text-brand-navy hover:bg-white/60'
  );

const Tooltip: React.FC<{ label: string; shortcut?: string }> = ({ label, shortcut }) => (
  // Pointer devices only
  <span className="pointer-events-none absolute bottom-full mb-3 left-1/2 -translate-x-1/2 z-10 hidden [@media(hover:hover)]:flex items-center gap-2 whitespace-nowrap rounded-lg bg-brand-navy-deep px-2.5 py-1.5 text-[11px] text-white opacity-0 translate-y-1 transition-all duration-150 group-hover/tip:opacity-100 group-hover/tip:translate-y-0">
    {label}
    {shortcut && <kbd className="rounded border border-white/20 px-1 font-mono text-[10px] text-white/70">{shortcut}</kbd>}
  </span>
);

const ControlButton: React.FC<{
  label: string;
  shortcut?: string;
  active?: boolean;
  pressed?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}> = ({ label, shortcut, active, pressed, onClick, children }) => (
  <div className="relative group/tip shrink-0">
    <button onClick={onClick} aria-label={label} aria-pressed={pressed} className={buttonClass(active)}>
      {children}
    </button>
    <Tooltip label={label} shortcut={shortcut} />
  </div>
);

/** Fires once on press, then keeps firing while held (classic tour arrow buttons). */
const HoldButton: React.FC<{
  label: string;
  shortcut?: string;
  onStep: (held: boolean) => void;
  children: React.ReactNode;
}> = ({ label, shortcut, onStep, children }) => {
  const timersRef = useRef<{ delay?: ReturnType<typeof setTimeout>; repeat?: ReturnType<typeof setInterval> }>({});
  const onStepRef = useRef(onStep);
  useEffect(() => {
    onStepRef.current = onStep;
  });

  const stop = () => {
    clearTimeout(timersRef.current.delay);
    clearInterval(timersRef.current.repeat);
    timersRef.current = {};
  };
  useEffect(() => stop, []);

  return (
    <div className="relative group/tip shrink-0">
      <button
        aria-label={label}
        className={buttonClass()}
        onPointerDown={(e) => {
          if (e.pointerType === 'mouse' && e.button !== 0) return;
          stop();
          onStepRef.current(false);
          timersRef.current.delay = setTimeout(() => {
            timersRef.current.repeat = setInterval(() => onStepRef.current(true), HOLD_INTERVAL_MS);
          }, HOLD_DELAY_MS);
        }}
        onPointerUp={stop}
        onPointerLeave={stop}
        onPointerCancel={stop}
        onBlur={stop}
        onContextMenu={(e) => e.preventDefault()}
        // Keyboard activation (Enter/Space) arrives as a click with no pointer press
        onClick={(e) => {
          if (e.detail === 0) onStepRef.current(false);
        }}
      >
        {children}
      </button>
      <Tooltip label={label} shortcut={shortcut} />
    </div>
  );
};

const Divider = () => <div className="mx-0.5 h-5 w-px shrink-0 bg-brand-navy/15" />;

const Popover: React.FC<{ title: string; onClose: () => void; children: React.ReactNode }> = ({
  title,
  onClose,
  children,
}) => (
  <div className="pano-fade-in absolute bottom-full left-1/2 mb-3 w-72 max-w-[calc(100vw-2rem)] -translate-x-1/2 glass-brand rounded-2xl p-2 text-brand-navy-deep">
    <div className="flex items-center justify-between px-2 pb-1.5 pt-1">
      <span className="text-[11px] font-medium uppercase tracking-[0.2em] text-brand-red">{title}</span>
      <button
        onClick={onClose}
        className="rounded-full p-1 text-brand-navy/50 hover:bg-white/60 hover:text-brand-red cursor-pointer"
        aria-label="Close"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
    {children}
  </div>
);

export const ViewerControls: React.FC<ViewerControlsProps> = ({
  onZoomIn,
  onZoomOut,
  onPan,
  onResetView,
  isFullscreen,
  onToggleFullscreen,
  isAutoRotate,
  onToggleAutoRotate,
  hotspotsVisible,
  onToggleHotspots,
  gyroscopeAvailable,
  gyroscopeActive,
  onToggleGyroscope,
  hotspots,
  activeHotspotId,
  onSelectLandmark,
  openPanel,
  onOpenPanelChange,
  collapsed,
  onCollapsedChange,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);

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
  const pan = (yaw: -1 | 0 | 1, pitch: -1 | 0 | 1) => (held: boolean) => {
    const step = held ? PAN_HOLD : PAN_CLICK;
    onPan(yaw * step.yaw, pitch * step.pitch);
  };

  if (collapsed) {
    return (
      <div className="pano-fade-in relative group/tip">
        <button
          onClick={() => onCollapsedChange(false)}
          aria-label="Show controls"
          className="glass-brand flex items-center gap-2 rounded-2xl px-3.5 py-2.5 text-brand-navy-deep hover:text-brand-navy active:scale-95 transition-all cursor-pointer focus-visible:outline-2 focus-visible:outline-brand-red"
        >
          <SlidersHorizontal className="h-4 w-4" />
          <span className="text-[11px] font-mono uppercase tracking-widest">Controls</span>
        </button>
      </div>
    );
  }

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
                      active ? 'bg-gradient-to-br from-brand-navy to-brand-navy-deep text-white shadow-[0_6px_16px_-6px_rgba(0,41,122,0.7)]' : 'hover:bg-white/60'
                    )}
                  >
                    <MapPin className={cn('mt-0.5 h-4 w-4 shrink-0', active ? 'text-white' : 'text-brand-navy')} />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{h.name}</span>
                      <span className={cn('block text-[11px]', active ? 'text-white/70' : 'text-brand-navy-deep/60')}>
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
                  <kbd className="whitespace-nowrap rounded-md border border-brand-navy/10 bg-white/60 px-1.5 py-0.5 font-mono text-[11px] text-brand-navy-deep">
                    {keys}
                  </kbd>
                </dt>
                <dd className="text-brand-navy-deep/70">{action}</dd>
              </React.Fragment>
            ))}
          </dl>
        </Popover>
      )}

      <div className="glass-brand flex flex-row items-center gap-0.5 sm:gap-1 rounded-2xl p-1 sm:p-1.5 select-none max-w-[calc(100vw-1rem)] max-sm:overflow-x-auto max-sm:[scrollbar-width:none]">
        {/* Zoom */}
        <ControlButton label="Zoom in" shortcut="+" onClick={onZoomIn}>
          <Plus className="h-4 w-4" />
        </ControlButton>
        <ControlButton label="Zoom out" shortcut="−" onClick={onZoomOut}>
          <Minus className="h-4 w-4" />
        </ControlButton>

        <Divider />

        {/* Look around */}
        <HoldButton label="Look left" shortcut="←" onStep={pan(-1, 0)}>
          <ChevronLeft className="h-4 w-4" />
        </HoldButton>
        <HoldButton label="Look right" shortcut="→" onStep={pan(1, 0)}>
          <ChevronRight className="h-4 w-4" />
        </HoldButton>
        <HoldButton label="Look up" shortcut="↑" onStep={pan(0, 1)}>
          <ChevronUp className="h-4 w-4" />
        </HoldButton>
        <HoldButton label="Look down" shortcut="↓" onStep={pan(0, -1)}>
          <ChevronDown className="h-4 w-4" />
        </HoldButton>

        <Divider />

        <ControlButton
          label={isAutoRotate ? 'Stop auto-rotation' : 'Start auto-rotation'}
          shortcut="Space"
          active={isAutoRotate}
          pressed={isAutoRotate}
          onClick={onToggleAutoRotate}
        >
          {isAutoRotate ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
        </ControlButton>

        {hotspots.length > 0 && (
          <>
            <ControlButton
              label={hotspotsVisible ? 'Hide hotspots' : 'Show hotspots'}
              shortcut="H"
              pressed={!hotspotsVisible}
              onClick={onToggleHotspots}
            >
              {hotspotsVisible ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />}
            </ControlButton>
            <ControlButton
              label="Landmarks"
              active={openPanel === 'landmarks'}
              pressed={openPanel === 'landmarks'}
              onClick={() => toggle('landmarks')}
            >
              <MapPin className="h-4 w-4" />
            </ControlButton>
          </>
        )}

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

        <Divider />

        <ControlButton
          label="Hide controls"
          onClick={() => {
            onOpenPanelChange(null);
            onCollapsedChange(true);
          }}
        >
          <X className="h-4 w-4" />
        </ControlButton>
      </div>
    </div>
  );
};
