'use client';

import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ChevronLeft, ChevronRight, Map as MapIcon, Undo2 } from 'lucide-react';
import { tourConfig } from '@/config/tour-config';
import { Hotspot } from '@/types/project';
import { PanoramaViewer } from '@/components/panorama/PanoramaViewer';
import { ViewerLink } from '@/components/panorama/SceneLinkOverlay';
import { getImageTier, pickImage } from '@/lib/panorama/image-tier';
import { MenuButton } from '@/components/site/SiteMenu';
import { BackButton } from '@/components/site/BackButton';
import { TourPlan } from './TourPlan';
import { TourSidebar } from './TourSidebar';

const NO_HOTSPOTS: Hotspot[] = [];
const noop = () => {};

/** Keeps ?scene= in the address bar in step with the scene, without a navigation. */
function writeSceneParam(id: string) {
  const url = new URL(window.location.href);
  if (id === tourConfig.startSceneId) url.searchParams.delete('scene');
  else url.searchParams.set('scene', id);
  window.history.replaceState(null, '', url);
}

const scenes = tourConfig.scenes;
const byId = new Map(scenes.map(scene => [scene.id, scene]));

export function TourExperience() {
  const sceneParam = useSearchParams().get('scene');
  const [planOpen, setPlanOpen] = useState(false);
  const scene = byId.get(sceneParam ?? '') ?? scenes[0];
  const index = scenes.indexOf(scene);
  const podium = scene.id === tourConfig.startSceneId;
  const tourView = useMemo(() => ({ camera: scene.view, podium }), [scene, podium]);

  function goTo(id: string) {
    if (!byId.has(id)) return;
    setPlanOpen(false);
    writeSceneParam(id);
  }

  const links: ViewerLink[] = useMemo(() => scene.links.map(({ to, yaw, pitch }) => {
    const destination = byId.get(to)!;
    return { id: to, label: destination.name, yaw, pitch, number: podium ? scenes.indexOf(destination) : undefined };
  }), [scene, podium]);

  const preloadSrcs = useMemo(() => {
    if (getImageTier() === 'medium') return [];
    return links.map(({ id }) => {
      const { image } = byId.get(id)!;
      return podium ? image.preview.src : pickImage(image).src;
    });
  }, [links, podium]);

  return (
    <main className="relative h-screen h-dvh w-full overflow-hidden bg-[#EFECE6] select-none">
      <PanoramaViewer
        imageSrc={pickImage(scene.image).src}
        previewSrc={scene.image.preview.src}
        floorLabel={scene.name}
        tourView={tourView}
        hotspots={NO_HOTSPOTS}
        activeHotspot={null}
        onSelectHotspot={noop}
        links={links}
        onFollowLink={goTo}
        preloadSrcs={preloadSrcs}
      />

      <div className="absolute left-3 top-3 z-40 flex items-center gap-2 max-[370px]:left-1 max-[370px]:gap-1 sm:left-6 sm:top-6">
        <BackButton />
        <MenuButton className="max-[370px]:[&_img]:h-4 max-[370px]:pr-2" />
      </div>
      <div className="absolute right-3 top-3 z-30 flex gap-2 max-[370px]:right-1 max-[370px]:gap-1 sm:right-6 sm:top-6">
        {!podium && (
          <button aria-label="Return to Podium View" onClick={() => goTo(tourConfig.startSceneId)}
            className="glass-brand flex h-11 cursor-pointer items-center gap-2 rounded-full px-3 text-sm font-medium text-brand-navy hover:bg-white/90">
            <Undo2 size={17} /><span className="hidden sm:block">Podium View</span>
          </button>
        )}
        <button aria-label="Master plan" aria-haspopup="dialog" onClick={() => setPlanOpen(true)}
          className="flex h-11 cursor-pointer items-center gap-2 rounded-full bg-brand-navy px-3 text-sm font-medium text-white shadow-lg hover:bg-brand-navy-deep sm:px-5">
          <MapIcon size={17} /><span className="hidden sm:block">Master plan</span>
        </button>
      </div>
      <div className="glass-brand absolute top-[4.5rem] left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full p-1 text-brand-navy lg:top-6">
        <button aria-label="Previous space" className="grid size-9 cursor-pointer place-items-center rounded-full hover:bg-white/70"
          onClick={() => goTo(scenes[(index + scenes.length - 1) % scenes.length].id)}><ChevronLeft size={17} /></button>
        <span aria-live="polite" className="whitespace-nowrap text-sm font-semibold">{scene.name}</span>
        <button aria-label="Next space" className="grid size-9 cursor-pointer place-items-center rounded-full hover:bg-white/70"
          onClick={() => goTo(scenes[(index + 1) % scenes.length].id)}><ChevronRight size={17} /></button>
      </div>
      <TourSidebar activeId={scene.id} onSelect={goTo} />
      {planOpen && <TourPlan activeId={scene.id} onSelect={goTo} onClose={() => setPlanOpen(false)} />}
    </main>
  );
}
