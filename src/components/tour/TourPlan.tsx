'use client';

import { useEffect, useRef, useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';
import { tourConfig } from '@/config/tour-config';

// Rectangles around the printed names on the supplied 1500 × 844 reference.
// The extra café annotation has no destination in this tour.
const labels: Record<string, [number, number, number, number]> = {
  'reading-retreat': [175, 153, 204, 55],
  'garden-pod': [156, 340, 184, 54],
  'kids-pool': [180, 525, 163, 54],
  'lap-pool': [701, 777, 174, 55],
  jacuzzi: [1190, 668, 153, 55],
  'waterside-cafe-deck': [1220, 377, 249, 40],
  'floating-deck': [1207, 275, 198, 55],
  'sunken-water-cove': [1135, 143, 256, 55],
};

export function TourPlan({ activeId, onSelect, onClose }: {
  activeId: string;
  onSelect: (id: string) => void;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const suppressTap = useRef(false);
  const adjust = (factor: number) => setZoom(z => Math.max(1, Math.min(3, z * factor)));

  useEffect(() => {
    const modal = dialog.current!;
    const box = viewport.current!;
    modal.showModal();
    const center = window.matchMedia('(max-width: 767px)').matches ? 0.522 : 0.5;
    box.scrollLeft = box.scrollWidth * center - box.clientWidth / 2;
    box.scrollTop = (box.scrollHeight - box.clientHeight) / 2;
    return () => modal.close();
  }, []);

  const resize = (factor: number) => {
    const box = viewport.current!;
    const x = (box.scrollLeft + box.clientWidth / 2) / box.scrollWidth;
    const y = (box.scrollTop + box.clientHeight / 2) / box.scrollHeight;
    adjust(factor);
    requestAnimationFrame(() => {
      box.scrollLeft = x * box.scrollWidth - box.clientWidth / 2;
      box.scrollTop = y * box.scrollHeight - box.clientHeight / 2;
    });
  };

  return (
    <dialog ref={dialog} onCancel={onClose} aria-label="Podium master plan"
      className="fixed inset-0 m-auto flex h-[92dvh] max-h-none w-[96vw] max-w-none flex-col overflow-hidden rounded-3xl bg-[#01040e] text-white backdrop:bg-black/65 backdrop:backdrop-blur-sm"
      onClick={e => { if (e.target === dialog.current) onClose(); }}>
      <div className="flex items-center justify-between px-4 py-3 sm:px-6">
        <h2 className="text-sm font-medium tracking-wide sm:text-lg">Podium master plan</h2>
        <div className="flex gap-2">
          <button aria-label="Zoom out of plan" disabled={zoom <= 1} onClick={() => resize(0.8)} className="grid size-10 cursor-pointer place-items-center rounded-full bg-white/15 disabled:opacity-40"><Minus size={17} /></button>
          <button aria-label="Zoom into plan" disabled={zoom >= 3} onClick={() => resize(1.25)} className="grid size-10 cursor-pointer place-items-center rounded-full bg-white/15 disabled:opacity-40"><Plus size={17} /></button>
          <button aria-label="Close master plan" onClick={onClose} className="grid size-10 cursor-pointer place-items-center rounded-full bg-white text-brand-navy"><X size={18} /></button>
        </div>
      </div>
      <div ref={viewport} tabIndex={0} className="min-h-0 flex-1 touch-none overflow-auto overscroll-contain cursor-grab active:cursor-grabbing"
        onWheel={e => resize(Math.exp(-e.deltaY * 0.002))}
        onPointerDown={e => {
          if (!pointers.current.size) suppressTap.current = false;
          pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
          if (pointers.current.size > 1) suppressTap.current = true;
          ((e.target as HTMLElement).closest('button') ?? e.currentTarget).setPointerCapture(e.pointerId);
        }}
        onPointerMove={e => {
          const p = pointers.current.get(e.pointerId);
          if (!p) return;
          const other = [...pointers.current.values()].find(item => item !== p);
          if (other) {
            const before = Math.hypot(p.x - other.x, p.y - other.y);
            if (before > 0) resize(Math.hypot(e.clientX - other.x, e.clientY - other.y) / before);
          } else {
            if (Math.hypot(p.x - e.clientX, p.y - e.clientY) > 3) suppressTap.current = true;
            e.currentTarget.scrollBy(p.x - e.clientX, p.y - e.clientY);
          }
          p.x = e.clientX;
          p.y = e.clientY;
        }}
        onPointerUp={e => pointers.current.delete(e.pointerId)}
        onPointerCancel={e => pointers.current.delete(e.pointerId)}
        onClickCapture={e => { if (suppressTap.current && e.detail) e.stopPropagation(); }}>
        <div className="flex min-h-full min-w-full w-fit">
          <div className="relative m-auto aspect-video shrink-0 bg-cover [container-type:inline-size] [--plan-width:max(850px,min(96vw,(92dvh_-_8rem)*16/9))] max-md:[--plan-width:158vw] max-md:[clip-path:inset(10%_20.2%_11%_24%)]"
            style={{ width: 'calc(var(--plan-width) * ' + zoom + ')', backgroundImage: 'url(/panoramas/tour/plan.webp)' }}>
            <div className="absolute left-[76%] top-[17%] h-[9%] w-[20%] bg-[#01040e] md:hidden" />
            <div className="absolute left-[80%] top-[39.6%] h-[5.2%] w-[15%] bg-[#01040e]" />
            {tourConfig.scenes.map(({ id, name, plan }, index) => {
              if (!plan) return null;
              const [x, y, width, height] = labels[id];
              return (
                <div key={id} className="group" aria-current={activeId === id ? 'location' : undefined}>
                  <button aria-label={name} onClick={() => onSelect(id)} style={{ left: plan[0] + '%', top: plan[1] + '%' }}
                    className="pointer-events-auto absolute grid size-8 max-md:size-6 max-md:text-[10px] -translate-x-1/2 -translate-y-1/2 cursor-pointer place-items-center rounded-full border-2 border-white bg-brand-navy text-xs font-semibold shadow-lg group-hover:bg-brand-red focus-visible:ring-4 group-aria-[current=location]:bg-brand-red">
                    {index}
                  </button>
                  <button tabIndex={-1} aria-label={'Explore ' + name} onClick={() => onSelect(id)} style={{ left: x / 15 + '%', top: y / 8.44 + '%', width: width / 15 + '%', height: height / 8.44 + '%' }}
                    className="pointer-events-auto absolute hidden md:grid cursor-pointer place-items-center rounded-md bg-[#101e39] text-[1.26cqw] font-medium group-hover:bg-brand-navy group-aria-[current=location]:bg-brand-red">
                    {name}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <div className="grid max-h-[32dvh] grid-cols-2 gap-1 overflow-y-auto px-2 md:hidden">
        {tourConfig.scenes.slice(1).map(({ id, name }, i) => (
          <button key={id} onClick={() => onSelect(id)} aria-label={'Visit ' + name} aria-current={id === activeId ? 'location' : undefined}
            className="flex min-h-10 items-center gap-1.5 rounded-lg bg-white/10 px-2 text-left text-xs aria-[current=location]:bg-brand-navy">
            <span className="text-white/60">{i + 1}</span>{name}
          </button>
        ))}
      </div>
      <div className="flex justify-center py-3">
        <button className="cursor-pointer rounded-full bg-white/15 px-5 py-2 text-sm hover:bg-white/25" onClick={() => onSelect('podium')}>Podium View</button>
      </div>
    </dialog>
  );
}
