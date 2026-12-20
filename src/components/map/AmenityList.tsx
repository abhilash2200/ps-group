'use client';

import React, { useState } from 'react';
import { ChevronUp } from 'lucide-react';
import { Amenity, AmenityCategory, AmenityCategoryId } from '@/types/amenity';
import { CATEGORY_ICONS } from './amenity-icons';
import { cn } from '@/lib/utils';

interface AmenityListProps {
  title: string;
  categories: AmenityCategory[];
  amenities: Amenity[];
  /** Categories switched off by the filter chips. */
  hidden: Set<AmenityCategoryId>;
  onToggleCategory: (id: AmenityCategoryId | 'all') => void;
  activeId: string | null;
  onSelect: (amenity: Amenity) => void;
  className?: string;
}

/**
 * Places around the tower with category filters. A panel down the left on larger
 * screens; on phones a sheet along the bottom that opens to show the list.
 */
export const AmenityList: React.FC<AmenityListProps> = ({
  title,
  categories,
  amenities,
  hidden,
  onToggleCategory,
  activeId,
  onSelect,
  className,
}) => {
  const [expanded, setExpanded] = useState(false);
  const colorOf = (id: AmenityCategoryId) => categories.find((c) => c.id === id)?.color ?? '#18191B';
  const visible = amenities.filter((a) => !hidden.has(a.category));
  const used = categories.filter((c) => amenities.some((a) => a.category === c.id));

  return (
    <aside
      data-map-ui
      data-map-inset
      className={cn(
        'glass-panel pano-fade-in absolute z-30 flex flex-col rounded-3xl',
        'inset-x-3 bottom-3 max-h-[55dvh]',
        'sm:inset-x-auto sm:left-6 sm:top-20 sm:bottom-6 sm:w-80 sm:max-h-none',
        className
      )}
    >
      <button
        onClick={() => setExpanded((e) => !e)}
        aria-expanded={expanded}
        className="flex items-center gap-3 px-4 pt-4 pb-2 text-left sm:pointer-events-none sm:px-5 sm:pt-5"
      >
        <span className="min-w-0 flex-1">
          <span className="block text-[11px] font-mono uppercase tracking-[0.2em] text-[#9E7E52]">Nearby</span>
          <span className="block truncate text-base font-medium tracking-wide text-stone-900">{title}</span>
        </span>
        <span className="shrink-0 rounded-full bg-black/5 px-2.5 py-1 text-xs text-stone-600">{visible.length} places</span>
        <ChevronUp className={cn('h-4 w-4 shrink-0 text-stone-500 transition-transform sm:hidden', expanded && 'rotate-180')} />
      </button>

      {/* Category filters */}
      <div className="flex gap-1.5 overflow-x-auto px-4 pb-3 sm:flex-wrap sm:px-5 [scrollbar-width:none]">
        <button
          onClick={() => onToggleCategory('all')}
          className={cn(
            'shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
            hidden.size === 0 ? 'bg-[#18191B] text-white' : 'bg-black/5 text-stone-700 hover:bg-black/10'
          )}
        >
          All
        </button>
        {used.map((c) => {
          const Icon = CATEGORY_ICONS[c.id];
          const on = !hidden.has(c.id) && hidden.size > 0;
          return (
            <button
              key={c.id}
              onClick={() => onToggleCategory(c.id)}
              aria-pressed={on}
              style={on ? { backgroundColor: c.color } : undefined}
              className={cn(
                'flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer',
                on ? 'text-white' : 'bg-black/5 text-stone-700 hover:bg-black/10'
              )}
            >
              <Icon className="h-3.5 w-3.5" style={on ? undefined : { color: c.color }} />
              {c.label}
            </button>
          );
        })}
      </div>

      <ul className={cn('min-h-0 flex-1 overflow-y-auto px-2 pb-2 sm:block sm:px-3 sm:pb-3', expanded ? 'block' : 'hidden')}>
        {visible.map((a) => {
          const Icon = CATEGORY_ICONS[a.category];
          const active = a.id === activeId;
          return (
            <li key={a.id}>
              <button
                onClick={() => {
                  setExpanded(false);
                  onSelect(a);
                }}
                aria-current={active ? 'true' : undefined}
                className={cn(
                  'flex w-full items-center gap-3 rounded-2xl p-2.5 text-left transition-colors cursor-pointer',
                  'focus-visible:outline-2 focus-visible:outline-[#9E7E52]',
                  active ? 'bg-[#18191B] text-white' : 'hover:bg-white'
                )}
              >
                <span
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white"
                  style={{ backgroundColor: colorOf(a.category) }}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{a.name}</span>
                  <span className={cn('block text-xs', active ? 'text-white/60' : 'text-stone-500')}>
                    {a.distance} · {a.travelTime}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
        {visible.length === 0 && <li className="px-3 py-6 text-center text-sm text-stone-500">No places in these categories.</li>}
      </ul>
    </aside>
  );
};
