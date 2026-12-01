'use client';

import React, { useState, useMemo, useCallback } from 'react';
import Image from 'next/image';
import { projectConfig } from '@/config/project-config';
import { TimeOfDay, Hotspot } from '@/types/project';
import { PanoramaViewer } from '@/components/panorama/PanoramaViewer';
import { getImageTier, pickImage } from '@/lib/panorama/image-tier';
import { FloorDropdown } from '@/components/selectors/FloorDropdown';
import { TimeSelector } from '@/components/selectors/TimeSelector';
import { IntroOverlay } from '@/components/intro/IntroOverlay';
import { cn } from '@/lib/utils';

export default function HomePage() {
  const [selectedFloorId, setSelectedFloorId] = useState<string>(projectConfig.defaultFloorId);
  const [selectedTime, setSelectedTime] = useState<TimeOfDay>(projectConfig.defaultTimeOfDay);
  const [activeHotspot, setActiveHotspot] = useState<Hotspot | null>(null);

  // Opening: intro image -> fades into the live little planet -> it turns and lands in the view
  const [introPhase, setIntroPhase] = useState<'loading' | 'reveal' | 'gone'>('loading');
  const [landed, setLanded] = useState(false);
  const [firstImageShown, setFirstImageShown] = useState(false);
  const handleFirstImage = useCallback(() => setFirstImageShown(true), []);
  const handleIntroReveal = useCallback(() => setIntroPhase('reveal'), []);
  const handleIntroGone = useCallback(() => setIntroPhase('gone'), []);
  const handleLanded = useCallback(() => setLanded(true), []);
  const reduceMotion = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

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
        hotspots={currentFloor.hotspots}
        preloadSrcs={preloadSrcs}
        activeHotspot={activeHotspot}
        onSelectHotspot={setActiveHotspot}
        intro={reduceMotion ? undefined : introPhase === 'loading' ? 'hold' : 'play'}
        onFirstImage={handleFirstImage}
        onIntroDone={handleLanded}
        hideControls={!landed && !reduceMotion}
        className="w-full h-full"
      />

      {introPhase !== 'gone' && (
        <IntroOverlay ready={firstImageShown} onReveal={handleIntroReveal} onDone={handleIntroGone} />
      )}

      {/* Top bar: logo (left) + floor / time-of-day views (right) */}
      <div
        className={cn(
          'absolute top-4 inset-x-4 sm:top-6 sm:inset-x-8 z-30 flex flex-wrap items-start justify-between gap-3 pointer-events-none transition-opacity duration-700',
          !landed && !reduceMotion && 'opacity-0 [&_*]:pointer-events-none!'
        )}
      >
        <Image
          src="/logo.png"
          alt="PS Group"
          width={718}
          height={135}
          loading="eager"
          draggable={false}
          className="pointer-events-auto h-6 sm:h-8 w-auto drop-shadow-[0_1px_8px_rgba(255,255,255,0.85)]"
        />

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
