'use client';

import { useEffect, useRef, useState } from 'react';
import { ChevronRight } from 'lucide-react';
import { tourConfig } from '@/config/tour-config';
import { cn } from '@/lib/utils';

export function TourSidebar({ activeId, onSelect }: { activeId: string; onSelect: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (event.target instanceof Node && !panel.current?.contains(event.target)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        toggle.current?.focus();
      }
    };
    document.addEventListener('pointerdown', closeOutside, true);
    document.addEventListener('keydown', escape);
    return () => {
      document.removeEventListener('pointerdown', closeOutside, true);
      document.removeEventListener('keydown', escape);
    };
  }, [open]);

  return (
    <aside ref={panel} className={cn(
      'absolute left-0 top-1/2 z-40 w-[min(16rem,calc(100vw-3rem))] -translate-y-1/2 transition-transform duration-500 ease-out motion-reduce:transition-none',
      !open && '-translate-x-full'
    )}>
      <button ref={toggle} onClick={() => setOpen(!open)} aria-label="Amenities list" aria-controls="tour-list" aria-expanded={open}
        className="absolute left-full top-1/2 grid h-11 w-9 -translate-y-1/2 cursor-pointer place-items-center rounded-r-xl bg-white/90 text-brand-navy shadow-md">
        <ChevronRight className={cn('size-4 transition-transform duration-500', open && 'rotate-180')} />
      </button>
      <nav id="tour-list" aria-label="Amenities" inert={!open}
        className="max-h-[calc(100dvh-8rem)] overflow-auto rounded-r-2xl bg-white/85 p-2 shadow-xl backdrop-blur-xl">
        <h2 className="px-3 py-2 text-xs font-semibold uppercase tracking-widest text-brand-navy">{tourConfig.title}</h2>
        {tourConfig.scenes.map((scene, i) => (
          <button key={scene.id} aria-current={scene.id === activeId ? 'location' : undefined}
            onClick={() => { setOpen(false); onSelect(scene.id); }}
            className="flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-brand-navy-deep hover:bg-white/60 aria-[current=location]:bg-brand-navy aria-[current=location]:text-white">
            <span className="w-5 text-center text-xs tabular-nums opacity-70">{i || '↺'}</span>
            {scene.name}
          </button>
        ))}
      </nav>
    </aside>
  );
}
