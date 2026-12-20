'use client';

import React from 'react';
import { Building2 } from 'lucide-react';
import { Amenity, AmenityCategory, MapPoint } from '@/types/amenity';
import { CATEGORY_ICONS } from './amenity-icons';
import { cn } from '@/lib/utils';

export const TOWER_PIN_ID = '__tower';

interface MapPinOverlayProps {
  tower: MapPoint & { name: string };
  amenities: Amenity[];
  categories: AmenityCategory[];
  activeId: string | null;
  onSelect: (amenity: Amenity | null) => void;
  onTowerClick: () => void;
  /** Pins are moved by the render loop every frame (no React re-render), like the panorama's. */
  registerPin: (id: string, el: HTMLDivElement | null) => void;
  /** Ref to the container, whose data-labels attribute (set by the viewer) shows every name when zoomed in. */
  containerRef: React.Ref<HTMLDivElement>;
}

const MapPinOverlayImpl: React.FC<MapPinOverlayProps> = ({
  tower,
  amenities,
  categories,
  activeId,
  onSelect,
  onTowerClick,
  registerPin,
  containerRef,
}) => {
  const colorOf = (id: string) => categories.find((c) => c.id === id)?.color ?? '#18191B';

  return (
    <div
      ref={containerRef}
      data-labels="false"
      data-has-active={activeId ? 'true' : 'false'}
      className="group/map pointer-events-none absolute inset-0 z-10 overflow-hidden"
    >
      {amenities.map((amenity) => {
        const active = amenity.id === activeId;
        const color = colorOf(amenity.category);
        const Icon = CATEGORY_ICONS[amenity.category];
        return (
          <div
            key={amenity.id}
            ref={(el) => {
              registerPin(amenity.id, el);
              return () => registerPin(amenity.id, null);
            }}
            data-visible="false"
            className={cn(
              'absolute left-0 top-0 transition-opacity duration-300 data-[visible=false]:opacity-0',
              active ? 'z-20' : 'z-10 group-data-[has-active=true]/map:opacity-70'
            )}
          >
            {/* Tip of the pin sits on the point */}
            <div className="group/pin absolute bottom-0 left-0 -translate-x-1/2 flex flex-col items-center">
              <button
                data-map-ui
                onClick={() => onSelect(active ? null : amenity)}
                aria-label={amenity.name}
                aria-pressed={active}
                className="pointer-events-auto relative flex flex-col items-center cursor-pointer focus:outline-none"
              >
                <span
                  style={{ backgroundColor: color }}
                  className={cn(
                    'relative flex items-center justify-center rounded-full border-2 border-white text-white shadow-[0_4px_14px_rgba(0,0,0,0.3)]',
                    'transition-transform duration-300 ease-[cubic-bezier(0.34,1.56,0.64,1)] group-hover/pin:scale-110',
                    'group-has-[:focus-visible]/pin:outline-2 group-has-[:focus-visible]/pin:outline-offset-2 group-has-[:focus-visible]/pin:outline-[#18191B]',
                    active ? 'h-11 w-11 scale-110' : 'h-8 w-8'
                  )}
                >
                  {active && <span className="absolute inset-0 rounded-full animate-ping opacity-40" style={{ backgroundColor: color }} />}
                  <Icon className={cn('relative', active ? 'h-5 w-5' : 'h-4 w-4')} strokeWidth={2} />
                </span>
                {/* Pointer tail */}
                <span
                  style={{ borderTopColor: color }}
                  className="-mt-px h-0 w-0 border-x-[6px] border-t-[8px] border-x-transparent drop-shadow-[0_2px_1px_rgba(0,0,0,0.25)]"
                />
              </button>

              {/* Name: when zoomed in, hovered, focused or selected */}
              <span
                className={cn(
                  'pointer-events-none absolute top-full mt-1 whitespace-nowrap rounded-md px-2 py-0.5 text-[11px] font-medium tracking-wide shadow-md',
                  'opacity-0 -translate-y-1 transition-all duration-300',
                  'group-hover/pin:opacity-100 group-hover/pin:translate-y-0',
                  'group-has-[:focus-visible]/pin:opacity-100 group-has-[:focus-visible]/pin:translate-y-0',
                  'group-data-[labels=true]/map:opacity-100 group-data-[labels=true]/map:translate-y-0',
                  active ? 'opacity-100 translate-y-0 bg-[#18191B] text-white' : 'bg-white/95 text-stone-800'
                )}
              >
                {amenity.name}
              </span>
            </div>
          </div>
        );
      })}

      {/* The project's own tower, always on top */}
      <div
        ref={(el) => {
          registerPin(TOWER_PIN_ID, el);
          return () => registerPin(TOWER_PIN_ID, null);
        }}
        data-visible="false"
        className="absolute left-0 top-0 z-30 data-[visible=false]:opacity-0"
      >
        <div className="absolute bottom-0 left-0 -translate-x-1/2 flex flex-col items-center">
          <button
            data-map-ui
            onClick={onTowerClick}
            aria-label={`${tower.name}: centre the map here`}
            className="group pointer-events-auto flex flex-col items-center cursor-pointer focus:outline-none"
          >
            <span className="flex items-center gap-2 rounded-full bg-[#18191B] py-1.5 pl-1.5 pr-3.5 text-white shadow-[0_6px_20px_rgba(0,0,0,0.35)] ring-2 ring-white transition-transform group-hover:scale-105 group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-[#9E7E52]">
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#9E7E52]">
                <Building2 className="h-4 w-4" />
              </span>
              <span className="whitespace-nowrap text-xs font-medium tracking-wide">{tower.name}</span>
            </span>
            <span className="-mt-px h-0 w-0 border-x-[7px] border-t-[9px] border-x-transparent border-t-[#18191B]" />
          </button>
          {/* Ground ring under the tip */}
          <span className="pointer-events-none absolute -bottom-2 h-4 w-4 rounded-full bg-[#9E7E52]/40 animate-ping" />
        </div>
      </div>
    </div>
  );
};

export const MapPinOverlay = React.memo(MapPinOverlayImpl);
