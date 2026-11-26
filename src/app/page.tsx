'use client';

import React, { useState, useMemo } from 'react';
import { projectConfig } from '@/config/project-config';
import { TimeOfDay, Hotspot } from '@/types/project';
import { Header } from '@/components/header/Header';
import { PanoramaViewer } from '@/components/panorama/PanoramaViewer';
import { FloorSelector } from '@/components/selectors/FloorSelector';
import { TimeSelector } from '@/components/selectors/TimeSelector';
import { EnquiryModal } from '@/components/enquiry/EnquiryModal';
import { ProjectInfoModal } from '@/components/header/ProjectInfoModal';
import { ArchitecturalOverview } from '@/components/home/ArchitecturalOverview';
import { SightlinesSection } from '@/components/home/SightlinesSection';
import { Footer } from '@/components/home/Footer';
import { Eye } from 'lucide-react';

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
      <section className="relative w-full h-[82vh] min-h-[580px] max-h-[960px] overflow-hidden border-b border-white/10">
        <Header
          config={projectConfig}
          currentFloorLabel={currentFloor.label}
          currentElevation={currentFloor.elevation}
        />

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

        {/* Floating Time Selector (Day, Sunset, Night) */}
        <div className="absolute top-20 right-4 sm:right-6 sm:top-6 sm:left-1/2 sm:-translate-x-1/2 sm:right-auto z-30 pointer-events-auto">
          <TimeSelector selectedTime={selectedTime} onSelectTime={handleSelectTime} />
        </div>

        {/* Floating Floor Elevation Selector */}
        <div className="absolute bottom-6 sm:bottom-8 left-4 sm:left-6 z-30 pointer-events-auto max-w-[calc(100vw-8rem)]">
          <FloorSelector
            floors={projectConfig.floors}
            selectedFloorId={selectedFloorId}
            onSelectFloor={handleSelectFloor}
          />
        </div>

        {/* Floor Subtitle Tagline Badge (Bottom Center) */}
        <div className="hidden lg:flex absolute bottom-8 left-1/2 -translate-x-1/2 z-20 pointer-events-none items-center gap-2 px-4 py-2 rounded-full glass-panel-dark border border-white/10 text-xs text-white/80">
          <Eye className="w-3.5 h-3.5 text-[#C2A177]" />
          <span>{currentFloor.subtitle}</span>
          <span className="text-white/30">•</span>
          <span className="font-mono text-[#C2A177]">{currentFloor.elevation}</span>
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
