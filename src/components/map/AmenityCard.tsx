'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Compass, Route, X } from 'lucide-react';
import { Amenity, AmenityCategory } from '@/types/amenity';
import { CATEGORY_ICONS } from './amenity-icons';
import { cn } from '@/lib/utils';

interface AmenityCardProps {
  amenity: Amenity;
  category?: AmenityCategory;
  /** Position in the list, for "3 of 8". */
  index: number;
  total: number;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  className?: string;
}

/** Details of the selected place, with a tour through the places one by one. */
export const AmenityCard: React.FC<AmenityCardProps> = ({ amenity, category, index, total, onPrev, onNext, onClose, className }) => {
  const Icon = CATEGORY_ICONS[amenity.category];
  const color = category?.color ?? '#18191B';

  return (
    <section
      key={amenity.id}
      data-map-ui
      data-map-inset
      aria-label={amenity.name}
      className={cn(
        'pano-fade-in absolute z-40 overflow-hidden rounded-3xl border border-black/10 bg-white/95 text-stone-900 shadow-2xl backdrop-blur-xl',
        'inset-x-3 bottom-3 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:w-[23rem]',
        className
      )}
    >
      {amenity.image && (
        // eslint-disable-next-line @next/next/no-img-element -- config photos of any size, cropped by CSS
        <img src={amenity.image} alt="" className="h-36 w-full object-cover" draggable={false} />
      )}

      <div className="p-5">
        <button
          onClick={onClose}
          aria-label="Close"
          className={cn(
            'absolute right-3 top-3 rounded-full p-1.5 transition-colors cursor-pointer',
            amenity.image ? 'bg-black/40 text-white hover:bg-black/60' : 'text-stone-400 hover:bg-stone-100 hover:text-stone-900'
          )}
        >
          <X className="h-4 w-4" />
        </button>

        <div className="mb-1.5 flex items-center gap-2 text-xs font-medium uppercase tracking-widest" style={{ color }}>
          <Icon className="h-3.5 w-3.5" />
          {category?.label}
        </div>
        <h2 className="pr-8 text-lg font-medium leading-snug tracking-wide">{amenity.name}</h2>

        <div className="mt-2 flex items-center gap-2 text-sm text-stone-700">
          <Route className="h-4 w-4 shrink-0" style={{ color }} />
          <span className="font-medium">{amenity.travelTime}</span>
          <span className="text-stone-300">•</span>
          <span>{amenity.distance}</span>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-stone-600">{amenity.description}</p>

        {amenity.landmarkId && (
          <Link
            href={`/360-view?landmark=${encodeURIComponent(amenity.landmarkId)}`}
            className="mt-4 flex items-center justify-center gap-2 rounded-xl bg-[#18191B] px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#2C2D30]"
          >
            <Compass className="h-4 w-4" />
            See it from the tower in 360°
          </Link>
        )}

        <div className="mt-4 flex items-center justify-between border-t border-stone-100 pt-3">
          <button
            onClick={onPrev}
            className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-stone-600 hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" /> Previous
          </button>
          <span className="font-mono text-[11px] text-stone-400">
            {index + 1} of {total}
          </span>
          <button
            onClick={onNext}
            className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-stone-600 hover:bg-stone-100 hover:text-stone-900 cursor-pointer"
          >
            Next <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>
    </section>
  );
};
