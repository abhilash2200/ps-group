'use client';

import React, { useCallback, useMemo, useState, useSyncExternalStore } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { tourConfig } from '@/config/tour-config';
import { Hotspot } from '@/types/project';
import { PanoramaViewer } from '@/components/panorama/PanoramaViewer';
import { ViewerLink } from '@/components/panorama/SceneLinkOverlay';
import { getImageTier, pickImage } from '@/lib/panorama/image-tier';
import { MenuButton } from '@/components/site/SiteMenu';
import { BackButton } from '@/components/site/BackButton';
import { TourSidebar } from './TourSidebar';

const NO_HOTSPOTS: Hotspot[] = [];
const noop = () => {};

/** ?scene=<id>: open on that scene (shareable links). */
function useSceneParam(): string | null {
  return useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).get('scene'),
    () => null
  );
}

/** Keeps ?scene= in the address bar in step with the scene, without a navigation. */
function writeSceneParam(id: string) {
  const url = new URL(window.location.href);
  url.searchParams.set('scene', id);
  window.history.replaceState(window.history.state, '', url);
}

const isPhone = () => window.matchMedia?.('(max-width: 639px)').matches ?? false;

/**
 * Amenities walkthrough: one 360° scene at a time, with walk arrows to the next spaces
 * and a sidebar to jump anywhere. Scenes change in place (no page load), so the view
 * crossfades from one space to the next.
 */
export function TourExperience() {
  const tour = tourConfig;
  const sceneParam = useSceneParam();
  const [chosenId, setChosenId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState<boolean | null>(null);

  const byId = useMemo(() => new Map(tour.scenes.map((s) => [s.id, s])), [tour]);
  const sceneId = chosenId ?? (sceneParam && byId.has(sceneParam) ? sceneParam : tour.startSceneId);
  const scene = byId.get(sceneId) ?? tour.scenes[0];
  const index = tour.scenes.indexOf(scene);

  const goTo = useCallback(
    (id: string) => {
      if (!byId.has(id)) return;
      setChosenId(id);
      writeSceneParam(id);
    },
    [byId]
  );

  const step = (delta: number) => goTo(tour.scenes[(index + delta + tour.scenes.length) % tour.scenes.length].id);

  const links: ViewerLink[] = useMemo(
    () =>
      scene.links
        .filter((l) => byId.has(l.to))
        .map((l) => ({ id: l.to, label: l.label ?? byId.get(l.to)!.name, yaw: l.yaw, pitch: l.pitch })),
    [scene, byId]
  );

  // The spaces you can walk to next, fetched in the background so the walk is quick
  const preloadSrcs = useMemo(
    () => (getImageTier() === 'medium' ? [] : links.map((l) => pickImage(byId.get(l.id)!.image).src)),
    [links, byId]
  );

  return (
    <main className="relative h-screen h-dvh w-full overflow-hidden bg-[#EFECE6] select-none">
      <PanoramaViewer
        imageSrc={pickImage(scene.image).src}
        previewSrc={scene.image.preview.src}
        floorLabel={scene.name}
        hotspots={NO_HOTSPOTS}
        activeHotspot={null}
        onSelectHotspot={noop}
        links={links}
        onFollowLink={goTo}
        preloadSrcs={preloadSrcs}
        className="w-full h-full"
      />

      <div className="absolute left-3 top-3 z-40 flex items-center gap-2 sm:left-6 sm:top-6">
        <BackButton />
        <MenuButton />
      </div>

      <TourSidebar
        title={tour.title}
        scenes={tour.scenes}
        activeId={scene.id}
        onSelect={(id) => {
          goTo(id);
          if (isPhone()) setSidebarOpen(false);
        }}
        open={sidebarOpen}
        onToggle={() => setSidebarOpen((open) => (open === null ? isPhone() : !open))}
      />

      {/* Current space, with previous / next */}
      <div
        data-pano-ui
        className="glass-brand absolute right-3 top-3 z-30 flex items-center gap-1 rounded-full p-1 sm:right-6 sm:top-6"
      >
        <button
          onClick={() => step(-1)}
          aria-label="Previous space"
          className="flex h-8 w-8 items-center justify-center rounded-full text-brand-navy transition-colors hover:bg-white/70 hover:text-brand-red cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div key={scene.id} className="pano-fade-in min-w-0 px-2 text-center">
          <div className="max-w-[9rem] truncate text-xs font-semibold uppercase tracking-[0.12em] text-brand-navy-deep sm:max-w-none sm:text-sm">
            {scene.name}
          </div>
          <div className="font-mono text-[10px] text-brand-navy/50">
            {index + 1} / {tour.scenes.length}
          </div>
        </div>
        <button
          onClick={() => step(1)}
          aria-label="Next space"
          className="flex h-8 w-8 items-center justify-center rounded-full text-brand-navy transition-colors hover:bg-white/70 hover:text-brand-red cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </main>
  );
}
