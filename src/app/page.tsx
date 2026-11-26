'use client';

import React, { useState, useMemo } from 'react';
import { projectConfig } from '@/config/project-config';
import { TimeOfDay, Hotspot } from '@/types/project';
import { PanoramaViewer } from '@/components/panorama/PanoramaViewer';
import { FloorDropdown } from '@/components/selectors/FloorDropdown';
import { TimeSelector } from '@/components/selectors/TimeSelector';
import { EnquiryModal } from '@/components/enquiry/EnquiryModal';
import { ProjectInfoModal } from '@/components/header/ProjectInfoModal';
import { ArchitecturalOverview } from '@/components/home/ArchitecturalOverview';
import { SightlinesSection } from '@/components/home/SightlinesSection';
import { Footer } from '@/components/home/Footer';

export default function HomePage() {
  const [selectedFloorId, setSelectedFloorId] = useState<string>(projectConfig.defaultFloorId);
  const [selectedTime, setSelectedTime] = useState<TimeOfDay>(projectConfig.defaultTimeOfDay);
  const [activeHotspot, setActiveHotspot] = useState<Hotspot | null>(null);

  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [isEnquiryOpen, setIsEnquiryOpen] = useState(false);

  // Current floor data
  const currentFloor = useMemo(() => {
    return projectConfig.floors.find((f) => f.id === selectedFloorId) || projectConfig.floors[0];
  }, [selectedFloorId]);

  // Current panorama image path based on floor and time of day
  const currentImageSrc = useMemo(() => {
    return currentFloor.views[selectedTime];
  }, [currentFloor, selectedTime]);

  const handleSelectFloor = (floorId: string) => {
    setSelectedFloorId(floorId);
    setActiveHotspot(null);
  };

  const handleSelectTime = (time: TimeOfDay) => {
    setSelectedTime(time);
    setActiveHotspot(null);
  };

  return (
    <main className="relative flex-1 flex flex-col w-full bg-[#0E1015] text-white">
      {/* 1. Hero 360° Panoramic Experiential Viewport */}
      <section className="relative w-full h-[85vh] min-h-[600px] max-h-[980px] overflow-hidden border-b border-white/10">
        {/* Full-bleed 360° Panorama Viewer Engine (with right-side controller) */}
        <PanoramaViewer
          imageSrc={currentImageSrc}
          floorLabel={currentFloor.label}
          elevation={currentFloor.elevation}
          timeOfDay={selectedTime}
          hotspots={currentFloor.hotspots}
          activeHotspot={activeHotspot}
          onSelectHotspot={setActiveHotspot}
          className="w-full h-full"
        />

        {/* Consolidated Middle Top Bar: Floor Dropdown + Day/Sunset/Night View Options */}
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-30 pointer-events-auto">
          <div className="glass-panel-dark rounded-full p-1.5 shadow-2xl flex items-center gap-1.5 border border-white/15 select-none">
            {/* Floor Dropdown Selector */}
            <FloorDropdown
              floors={projectConfig.floors}
              selectedFloorId={selectedFloorId}
              onSelectFloor={handleSelectFloor}
            />

            <div className="w-px h-4 bg-white/20 mx-0.5" />

            {/* Three View Switcher (Day, Sunset, Night) */}
            <TimeSelector
              selectedTime={selectedTime}
              onSelectTime={handleSelectTime}
              bare
            />
          </div>
        </div>
      </section>

      {/* 2. Architectural Overview Section */}
      <ArchitecturalOverview
        config={projectConfig}
        onOpenInfo={() => setIsInfoOpen(true)}
        onOpenEnquiry={() => setIsEnquiryOpen(true)}
      />

      {/* 3. Landmark Sightlines Guide */}
      <SightlinesSection
        currentFloor={currentFloor}
        activeHotspot={activeHotspot}
        onSelectHotspot={setActiveHotspot}
      />

      {/* 4. Footer */}
      <Footer
        config={projectConfig}
        onOpenInfo={() => setIsInfoOpen(true)}
        onOpenEnquiry={() => setIsEnquiryOpen(true)}
      />

      {/* Modals */}
      <ProjectInfoModal isOpen={isInfoOpen} onClose={() => setIsInfoOpen(false)} config={projectConfig} />
      <EnquiryModal
        isOpen={isEnquiryOpen}
        onClose={() => setIsEnquiryOpen(false)}
        projectName={projectConfig.projectName}
        currentFloor={currentFloor.label}
      />
    </main>
  );
}
