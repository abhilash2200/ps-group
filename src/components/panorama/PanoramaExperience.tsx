'use client';

import React, { useState, useMemo, useCallback, useEffect, useRef, useSyncExternalStore } from 'react';
import { projectConfig } from '@/config/project-config';
import { TimeOfDay, Hotspot } from '@/types/project';
import { PanoramaViewer } from '@/components/panorama/PanoramaViewer';
import { getImageTier, pickImage } from '@/lib/panorama/image-tier';
import { FloorDropdown } from '@/components/selectors/FloorDropdown';
import { TimeSelector } from '@/components/selectors/TimeSelector';
import { MenuButton } from '@/components/site/SiteMenu';
import { BackButton } from '@/components/site/BackButton';
import { cn } from '@/lib/utils';

/** ?landmark=<hotspot id>: open on that landmark (the amenities map links here with it). */
function useLandmarkParam(): string | null {
  return useSyncExternalStore(
    () => () => {},
    () => new URLSearchParams(window.location.search).get('landmark'),
    () => null
  );
}

export function PanoramaExperience() {
  const [selectedFloorId, setSelectedFloorId] = useState<string>(projectConfig.defaultFloorId);
  const [selectedTime, setSelectedTime] = useState<TimeOfDay>(projectConfig.defaultTimeOfDay);
  const [activeHotspot, setActiveHotspot] = useState<Hotspot | null>(null);

  // Opening shot: the panorama appears as a turning little planet, then lands in the view
  const [landed, setLanded] = useState(false);
  const [firstImageShown, setFirstImageShown] = useState(false);
  const handleFirstImage = useCallback(() => setFirstImageShown(true), []);
  const handleLanded = useCallback(() => setLanded(true), []);
  const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Once the opening shot has landed, turn to the landmark named in the URL (once)
  const landmarkId = useLandmarkParam();
  const landmarkShown = useRef(false);
  const [lookAt, setLookAt] = useState<{ yaw: number; pitch: number; fov: number } | null>(null);
  const currentHotspots = projectConfig.floors.find((f) => f.id === selectedFloorId)?.hotspots[selectedTime];
  useEffect(() => {
    if (landmarkShown.current || !landmarkId || !(landed || reduceMotion)) return;
    landmarkShown.current = true;
    const hotspot = currentHotspots?.find((h) => h.id === landmarkId);
    if (!hotspot) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-off selection from the URL after the intro
    setActiveHotspot(hotspot);
    setLookAt({ yaw: hotspot.yaw, pitch: hotspot.pitch, fov: 60 });
  }, [landmarkId, landed, reduceMotion, currentHotspots]);

  // Current floor data
  const currentFloor = useMemo(() => {
    return projectConfig.floors.find((f) => f.id === selectedFloorId) || projectConfig.floors[0];
  }, [selectedFloorId]);

  // Panorama for this floor and time of day, sized for this device (see image-tier.ts)
  const currentImageSrc = pickImage(currentFloor.images[selectedTime]).src;

  // Other times of day on this floor, preloaded so switching fades in quickly (not on data saver)
  const preloadSrcs = useMemo(
    () =>
      getImageTier() === 'medium'
        ? []
        : Object.values(currentFloor.images)
        .map((tiers) => pickImage(tiers).src)
        .filter((src) => src !== currentImageSrc),
    [currentFloor, currentImageSrc]
  );

  const handleSelectFloor = (floorId: string) => {
    setSelectedFloorId(floorId);
    setActiveHotspot(null);
  };

  const handleSelectTime = (time: TimeOfDay) => {
    setSelectedTime(time);
    setActiveHotspot(null);
  };

  return (
    <main className="relative w-full h-screen h-dvh overflow-hidden bg-[#EFECE6] select-none">
      {/* Full-screen 360° Panorama Viewer Engine */}
      <PanoramaViewer
        imageSrc={currentImageSrc}
        previewSrc={currentFloor.images[selectedTime].preview.src}
        floorLabel={currentFloor.label}
        elevation={currentFloor.elevation}
        timeOfDay={selectedTime}
        hotspots={currentFloor.hotspots[selectedTime]}
        preloadSrcs={preloadSrcs}
        activeHotspot={activeHotspot}
        onSelectHotspot={setActiveHotspot}
        lookAt={lookAt}
        intro={reduceMotion ? undefined : firstImageShown ? 'play' : 'hold'}
        onFirstImage={handleFirstImage}
        onIntroDone={handleLanded}
        hideControls={!landed && !reduceMotion}
        className="w-full h-full"
      />


      {/* Top bar: menu (left) + floor / time-of-day views (right) */}
      <div
        className={cn(
          'absolute top-4 inset-x-4 sm:top-6 sm:inset-x-8 z-30 flex flex-wrap items-start justify-between gap-3 pointer-events-none transition-opacity duration-700',
          !landed && !reduceMotion && 'opacity-0 [&_*]:pointer-events-none!'
        )}
      >
        <div className="flex items-center gap-2">
          <BackButton />
          <MenuButton />
        </div>

        <div className="pointer-events-auto glass-panel rounded-full p-1.5 shadow-xl flex items-center gap-1.5 border border-black/10 select-none">
          {/* Floor Dropdown Selector */}
          <FloorDropdown
            floors={projectConfig.floors}
            selectedFloorId={selectedFloorId}
            onSelectFloor={handleSelectFloor}
          />

          <div className="w-px h-4 bg-black/15 mx-0.5" />

          {/* Three View Switcher (Day, Sunset, Night) */}
          <TimeSelector
            selectedTime={selectedTime}
            onSelectTime={handleSelectTime}
            bare
          />
        </div>
      </div>
    </main>
  );
}
