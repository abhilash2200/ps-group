'use client';

import React from 'react';
import { Hotspot } from '@/types/project';

export interface CompassProps {
  /** Current camera yaw (degrees) */
  heading: number;
  /** Panorama yaw that points to true north */
  northYaw: number;
  /** Horizontal field of view currently visible (degrees) */
  hfov: number;
  hotspots: Hotspot[];
  activeHotspotId?: string | null;
  onFaceNorth: () => void;
}

const DIRECTIONS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const DEG = Math.PI / 180;

/**
 * Rounded to 0.01 so server (Node) and browser render identical SVG attributes.
 * Math.sin/cos may differ in the last digit between engines, which causes a
 * hydration mismatch if the raw float is rendered.
 */
const round2 = (n: number) => Math.round(n * 100) / 100 + 0; // `+ 0` turns -0 into 0
const polar = (angleDeg: number, r: number) => ({
  x: round2(r * Math.sin(angleDeg * DEG)),
  y: round2(-r * Math.cos(angleDeg * DEG)),
});

/**
 * Heading compass: the dial turns as you look around, the wedge shows what is
 * on screen, dots mark landmarks. Click to face north.
 */
export const Compass: React.FC<CompassProps> = ({ heading, northYaw, hfov, hotspots, activeHotspotId, onFaceNorth }) => {
  const bearing = (((heading - northYaw) % 360) + 360) % 360;
  const label = DIRECTIONS[Math.round(bearing / 45) % 8];
  // Angle on the dial of a world direction, relative to where the camera is looking
  const dialAngle = (worldYaw: number) => worldYaw - heading;

  const half = Math.min(hfov, 170) / 2;
  const wedgeL = polar(-half, 38);
  const wedgeR = polar(half, 38);

  return (
    <button
      onClick={onFaceNorth}
      className="group flex flex-col items-center gap-1 cursor-pointer select-none"
      aria-label={`Facing ${label}, ${Math.round(bearing)}°. Click to face north.`}
      title="Face north"
    >
      <span className="glass-panel rounded-full w-16 h-16 flex items-center justify-center shadow-xl transition-transform group-hover:scale-105 group-active:scale-95">
        <svg viewBox="-50 -50 100 100" className="w-14 h-14" aria-hidden>
          {/* Visible field-of-view wedge (fixed, always pointing up) */}
          <path
            d={`M0 0 L${wedgeL.x} ${wedgeL.y} A38 38 0 0 1 ${wedgeR.x} ${wedgeR.y} Z`}
            fill="#9E7E52"
            fillOpacity={0.18}
          />

          {/* Ticks every 30° */}
          {Array.from({ length: 12 }, (_, i) => {
            const a = dialAngle(northYaw + i * 30);
            const p1 = polar(a, 44);
            const p2 = polar(a, i % 3 === 0 ? 38 : 41);
            return (
              <line
                key={i}
                x1={p1.x}
                y1={p1.y}
                x2={p2.x}
                y2={p2.y}
                stroke="#18191B"
                strokeOpacity={i % 3 === 0 ? 0.55 : 0.25}
                strokeWidth={i % 3 === 0 ? 2 : 1.25}
                strokeLinecap="round"
              />
            );
          })}

          {/* Cardinal letters (stay upright) */}
          {['N', 'E', 'S', 'W'].map((d, i) => {
            const p = polar(dialAngle(northYaw + i * 90), 28);
            return (
              <text
                key={d}
                x={p.x}
                y={p.y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={d === 'N' ? 13 : 10}
                fontWeight={d === 'N' ? 700 : 500}
                fill={d === 'N' ? '#B4532A' : '#44403C'}
              >
                {d}
              </text>
            );
          })}

          {/* Landmarks */}
          {hotspots.map((h) => {
            const p = polar(dialAngle(h.yaw), 44);
            const active = h.id === activeHotspotId;
            return (
              <circle
                key={h.id}
                cx={p.x}
                cy={p.y}
                r={active ? 4 : 2.75}
                fill={active ? '#18191B' : '#9E7E52'}
                stroke="#fff"
                strokeWidth={1.25}
              />
            );
          })}

          <circle r={2.5} fill="#18191B" />
        </svg>
      </span>
      <span className="glass-panel rounded-full px-2 py-0.5 text-[10px] font-mono tabular-nums text-stone-700 shadow">
        {label} {Math.round(bearing)}°
      </span>
    </button>
  );
};
