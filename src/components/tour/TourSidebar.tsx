'use client';

import React from 'react';
import Link from 'next/link';
import { ChevronLeft, MapPinned, ArrowRight } from 'lucide-react';
import { TourScene } from '@/types/tour';
import { cn } from '@/lib/utils';

interface TourSidebarProps {
  title: string;
  scenes: TourScene[];
  activeId: string;
  onSelect: (id: string) => void;
  /** null = the default for the screen size (open on larger screens, closed on phones). */
  open: boolean | null;
  onToggle: () => void;
}

/** Amenities list down the left, like a tour menu: pick a space to jump straight there. */
export const TourSidebar: React.FC<TourSidebarProps> = ({ title, scenes, activeId, onSelect, open, onToggle }) => {
  return (
    <aside
      data-pano-ui
      className={cn(
        'glass-brand absolute left-3 top-[4.25rem] bottom-3 z-40 flex w-[min(18rem,calc(100vw-4.5rem))] flex-col rounded-3xl sm:left-6 sm:top-20 sm:bottom-6',
        'transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
        // Written out in full so Tailwind finds the classes
        open === null ? 'max-sm:-translate-x-[calc(100%+1.5rem)]' : !open && '-translate-x-[calc(100%+1.5rem)]'
      )}
    >
      {/* Show / hide tab on the panel's edge */}
      <button
        onClick={onToggle}
        aria-label="Show or hide the amenities list"
        className={cn(
          'absolute -right-4 top-1/2 flex h-9 w-9 -translate-y-1/2 translate-x-1/2 items-center justify-center rounded-full cursor-pointer',
          'bg-gradient-to-br from-brand-navy to-brand-navy-deep text-white shadow-[0_6px_18px_rgba(0,26,82,0.5)] ring-2 ring-white/80',
          'transition-colors hover:from-brand-red hover:to-brand-red focus-visible:outline-2 focus-visible:outline-brand-red'
        )}
      >
        <ChevronLeft
          className={cn(
            'h-4 w-4 transition-transform duration-500',
            open === null ? 'max-sm:rotate-180' : !open && 'rotate-180'
          )}
        />
      </button>

      <div className="px-5 pt-5 pb-3">
        <p className="flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-brand-red">
          <span className="h-px w-4 bg-brand-red" />
          {title}
        </p>
        <h2 className="mt-1 text-lg font-light tracking-wide text-brand-navy-deep">360° Walkthrough</h2>
        <span className="mt-3 block h-0.5 w-full rounded-full bg-gradient-to-r from-brand-navy via-brand-navy/30 to-brand-red/80" />
      </div>

      <nav aria-label="Amenities" className="min-h-0 flex-1 overflow-y-auto px-3 pb-3">
        <ul className="space-y-1">
          {scenes.map((scene, i) => {
            const active = scene.id === activeId;
            return (
              <li key={scene.id}>
                <button
                  onClick={() => onSelect(scene.id)}
                  aria-current={active ? 'true' : undefined}
                  className={cn(
                    'relative flex w-full items-start gap-3 overflow-hidden rounded-2xl px-3 py-2.5 text-left transition-all duration-300 cursor-pointer',
                    'focus-visible:outline-2 focus-visible:outline-brand-red',
                    active
                      ? 'bg-gradient-to-br from-brand-navy to-brand-navy-deep text-white shadow-[0_10px_24px_-12px_rgba(0,41,122,0.8)]'
                      : 'text-brand-navy-deep hover:bg-white/60'
                  )}
                >
                  {active && <span className="absolute left-0 top-1/2 h-6 w-1 -translate-y-1/2 rounded-r-full bg-brand-red" />}
                  <span className={cn('mt-0.5 font-mono text-[11px] tabular-nums', active ? 'text-white/60' : 'text-brand-navy/40')}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-medium uppercase tracking-[0.08em]">{scene.name}</span>
                    {active && scene.description && (
                      <span className="pano-fade-in mt-1 block text-xs normal-case leading-snug text-white/70">{scene.description}</span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      <Link
        href="/amenities/nearby"
        className="group m-3 mt-0 flex items-center gap-3 rounded-2xl bg-white/50 p-3 text-brand-navy-deep transition-colors hover:bg-white/80"
      >
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-navy/10 text-brand-navy transition-colors group-hover:bg-brand-navy group-hover:text-white">
          <MapPinned className="h-4 w-4" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">Neighbourhood map</span>
          <span className="block text-xs text-brand-navy-deep/60">Schools, hospitals, shopping</span>
        </span>
        <ArrowRight className="h-4 w-4 text-brand-navy/40 transition-transform group-hover:translate-x-0.5 group-hover:text-brand-red" />
      </Link>
    </aside>
  );
};
