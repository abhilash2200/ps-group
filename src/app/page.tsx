'use client';

import React, { useState, useMemo } from 'react';
import { projectConfig } from '@/config/project-config';
import { TimeOfDay, Hotspot } from '@/types/project';
import { PanoramaViewer } from '@/components/panorama/PanoramaViewer';
import { FloorDropdown } from '@/components/selectors/FloorDropdown';
import { TimeSelector } from '@/components/selectors/TimeSelector';

export default function HomePage() {
  const [selectedFloorId, setSelectedFloorId] = useState<string>(projectConfig.defaultFloorId);
  const [selectedTime, setSelectedTime] = useState<TimeOfDay>(projectConfig.defaultTimeOfDay);
  const [activeHotspot, setActiveHotspot] = useState<Hotspot | null>(null);

  // Current floor data
  const currentFloor = useMemo(() => {
    return projectConfig.floors.find((f) => f.id === selectedFloorId) || projectConfig.floors[0];
  }, [selectedFloorId]);

  // Current panorama image path based on floor and time of day
  const currentImageSrc = useMemo(() => {
    return currentFloor.views[selectedTime];
  }, [currentFloor, selectedTime]);

  // Other times of day on this floor, preloaded so switching fades in quickly
  const preloadSrcs = useMemo(
    () => Object.values(currentFloor.views).filter((src) => src !== currentImageSrc),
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
        previewSrc={currentFloor.previews?.[selectedTime]}
        floorLabel={currentFloor.label}
        elevation={currentFloor.elevation}
        timeOfDay={selectedTime}
        hotspots={currentFloor.hotspots}
        preloadSrcs={preloadSrcs}
        activeHotspot={activeHotspot}
        onSelectHotspot={setActiveHotspot}
        className="w-full h-full"
      />

      {/* Floating Middle-Top Bar: Floor Dropdown + Day/Sunset/Night View Options */}
      <div className="absolute top-6 left-1/2 -translate-x-1/2 z-30 pointer-events-auto">
        <div className="glass-panel rounded-full p-1.5 shadow-xl flex items-center gap-1.5 border border-black/10 select-none">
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
