'use client';

import React, { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { amenitiesConfig } from '@/config/amenities-config';
import { Amenity, AmenityCategoryId } from '@/types/amenity';
import { MenuButton } from '@/components/site/SiteMenu';
import { BackButton } from '@/components/site/BackButton';
import { MapViewer } from './MapViewer';
import { AmenityList } from './AmenityList';
import { AmenityCard } from './AmenityCard';
import { cn } from '@/lib/utils';

/** ?place=<amenity id>: open with that place selected (shareable links). */
function usePlaceParam(): string | null {
  return useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).get('place'),
    () => null
  );
}

/** Keeps ?place= in the address bar in step with the selection, without a navigation. */
function writePlaceParam(id: string | null) {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set('place', id);
  else url.searchParams.delete('place');
  window.history.replaceState(window.history.state, '', url);
}

export function AmenitiesExperience() {
  const config = amenitiesConfig;
  const [activeId, setActiveId] = useState<string | null>(null);
  const [hidden, setHidden] = useState<Set<AmenityCategoryId>>(() => new Set());
  const placeParam = usePlaceParam();

  const visible = useMemo(() => config.amenities.filter((a) => !hidden.has(a.category)), [config, hidden]);
  // A place filtered out is no longer selected
  const active = visible.find((a) => a.id === activeId) ?? null;
  const activeIndex = active ? visible.indexOf(active) : -1;

  const select = useCallback((amenity: Amenity | null) => {
    setActiveId(amenity?.id ?? null);
    writePlaceParam(amenity?.id ?? null);
  }, []);

  const step = (delta: number) => {
    if (visible.length === 0) return;
    const next = (activeIndex + delta + visible.length) % visible.length;
    select(visible[next]);
  };

  const toggleCategory = (id: AmenityCategoryId | 'all') => {
    setHidden((prev) => {
      if (id === 'all') return new Set();
      const used = config.categories.filter((c) => config.amenities.some((a) => a.category === c.id)).map((c) => c.id);
      // First chip pressed from "All": show only that category. After that, chips add or remove.
      if (prev.size === 0) return new Set(used.filter((c) => c !== id));
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next.size >= used.length ? new Set() : next;
    });
  };

  // After the opening flight, open the place named in the URL
  const handleIntroDone = useCallback(() => {
    const fromUrl = placeParam && config.amenities.find((a) => a.id === placeParam);
    if (fromUrl) setActiveId(fromUrl.id);
  }, [placeParam, config]);

  // Escape closes the card
  useEffect(() => {
    if (!active) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') select(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active, select]);

  return (
    <main className="relative h-screen h-dvh w-full overflow-hidden bg-[#ECE7DE] select-none">
      <MapViewer
        config={config}
        amenities={visible}
        activeAmenity={active}
        onSelect={select}
        onIntroDone={handleIntroDone}
        className="absolute inset-0"
      />

      <div className="absolute left-3 top-3 z-40 flex items-center gap-2 sm:left-6 sm:top-6">
        <BackButton fallbackHref="/amenities" />
        <MenuButton />
      </div>

      <AmenityList
        title={`Around ${config.tower.name}`}
        categories={config.categories}
        amenities={config.amenities}
        hidden={hidden}
        onToggleCategory={toggleCategory}
        activeId={active?.id ?? null}
        onSelect={select}
        className={cn(active && 'max-sm:hidden')}
      />

      {active && (
        <AmenityCard
          amenity={active}
          category={config.categories.find((c) => c.id === active.category)}
          index={activeIndex}
          total={visible.length}
          onPrev={() => step(-1)}
          onNext={() => step(1)}
          onClose={() => select(null)}
        />
      )}
    </main>
  );
}
