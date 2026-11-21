'use client';

import React, { useState, useMemo } from 'react';
import { projectConfig } from '@/config/project-config';
import { TimeOfDay, Hotspot } from '@/types/project';
import { Header } from '@/components/header/Header';
import { PanoramaViewer } from '@/components/panorama/PanoramaViewer';
import { FloorSelector } from '@/components/selectors/FloorSelector';
import { TimeSelector } from '@/components/selectors/TimeSelector';
import { Button } from '@/components/ui/Button';
import { EnquiryModal } from '@/components/enquiry/EnquiryModal';
import { ProjectInfoModal } from '@/components/header/ProjectInfoModal';
import {
  Compass,
  Eye,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

export default function HomePage() {
  const [selectedFloorId, setSelectedFloorId] = useState<string>(projectConfig.defaultFloorId);
  const [selectedTime, setSelectedTime] = useState<TimeOfDay>(projectConfig.defaultTimeOfDay);
  const [activeHotspot, setActiveHotspot] = useState<Hotspot | null>(null);

  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [isEnquiryOpen, setIsEnquiryOpen] = useState(false);

  // Current floor data
  const currentFloor = useMemo(() => {
    return (
      projectConfig.floors.find((f) => f.id === selectedFloorId) ||
      projectConfig.floors[0]
    );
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
      {/* ============================================================== */}
      {/* 1. HERO 360° PANORAMIC EXPERIENTIAL VIEWPORT                   */}
      {/* ============================================================== */}
      <section className="relative w-full h-[82vh] min-h-[580px] max-h-[960px] overflow-hidden border-b border-white/10">
        {/* Floating Top Header */}
        <Header
          config={projectConfig}
          currentFloorLabel={currentFloor.label}
          currentElevation={currentFloor.elevation}
        />

        {/* 360° Panorama Viewer Engine (krpano with interactive fallback) */}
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

        {/* Floating Top/Center Time Selector (Day, Sunset, Night) */}
        <div className="absolute top-20 right-4 sm:right-6 sm:top-6 sm:left-1/2 sm:-translate-x-1/2 sm:right-auto z-30 pointer-events-auto">
          <TimeSelector
            selectedTime={selectedTime}
            onSelectTime={handleSelectTime}
          />
        </div>

        {/* Floating Left/Bottom Floor Elevation Selector */}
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

      {/* ============================================================== */}
      {/* 2. PROJECT ARCHITECTURAL OVERVIEW & DETAILS                    */}
      {/* ============================================================== */}
      <section className="w-full bg-[#141518] border-b border-white/5 py-16 px-4 sm:px-8 lg:px-16">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12">
            <div className="max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#C2A177] mb-3">
                <Sparkles className="w-3.5 h-3.5" />
                <span>The Vision • {projectConfig.developer}</span>
              </div>
              <h2 className="text-2xl sm:text-4xl font-light tracking-wide text-white leading-tight">
                An Uncompromised Horizon Over Metro Bay
              </h2>
              <p className="mt-4 text-sm sm:text-base text-white/70 font-light leading-relaxed">
                {projectConfig.description} Every residence is wrapped in custom acoustic low-iron glass, offering dramatic sunrise-to-starlight perspectives across all residential elevations.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                variant="secondary"
                onClick={() => setIsInfoOpen(true)}
                className="gap-2 text-sm"
              >
                Building Specifications
              </Button>
              <Button
                variant="primary"
                onClick={() => setIsEnquiryOpen(true)}
                className="gap-2 text-sm bg-[#C2A177] text-black hover:bg-[#D5B78E]"
              >
                Inquire About Floor Plans <ArrowRight className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Quick Specifications Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 pt-8 border-t border-white/10">
            <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5">
              <div className="text-xs uppercase tracking-widest text-white/40 font-mono mb-1">
                Total Storeys
              </div>
              <div className="text-2xl sm:text-3xl font-light text-white">
                {projectConfig.specs.totalFloors} Levels
              </div>
              <div className="text-xs text-white/50 mt-1">Skyline landmark tower</div>
            </div>

            <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5">
              <div className="text-xs uppercase tracking-widest text-white/40 font-mono mb-1">
                Tower Height
              </div>
              <div className="text-2xl sm:text-3xl font-light text-white">
                {projectConfig.specs.height.split(' ')[0]}
              </div>
              <div className="text-xs text-white/50 mt-1">Above sea level</div>
            </div>

            <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5">
              <div className="text-xs uppercase tracking-widest text-white/40 font-mono mb-1">
                Residences
              </div>
              <div className="text-2xl sm:text-3xl font-light text-white">
                188 Suites
              </div>
              <div className="text-xs text-white/50 mt-1">Including 12 Penthouses</div>
            </div>

            <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5">
              <div className="text-xs uppercase tracking-widest text-white/40 font-mono mb-1">
                Completion
              </div>
              <div className="text-2xl sm:text-3xl font-light text-white">
                {projectConfig.specs.completionYear}
              </div>
              <div className="text-xs text-white/50 mt-1">Under construction</div>
            </div>
          </div>
        </div>
      </section>

      {/* ============================================================== */}
      {/* 3. LANDMARK SIGHTLINES GUIDE                                   */}
      {/* ============================================================== */}
      <section className="w-full bg-[#0E1015] py-16 px-4 sm:px-8 lg:px-16">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <div>
              <div className="text-xs font-mono uppercase tracking-widest text-[#C2A177] mb-1">
                Interactive Sightlines
              </div>
              <h3 className="text-xl sm:text-2xl font-light text-white">
                Surrounding Landmarks Visible From {currentFloor.label}
              </h3>
            </div>
            <div className="text-xs font-mono text-white/50">
              {currentFloor.hotspots.length} Key Landmarks Mapped
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {currentFloor.hotspots.map((hotspot) => {
              const isActive = activeHotspot?.id === hotspot.id;
              return (
                <div
                  key={hotspot.id}
                  onClick={() => setActiveHotspot(isActive ? null : hotspot)}
                  className={`p-5 rounded-2xl border transition-all duration-200 cursor-pointer ${
                    isActive
                      ? 'bg-white/[0.08] border-[#C2A177] shadow-lg'
                      : 'bg-white/[0.02] border-white/5 hover:bg-white/[0.05] hover:border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-mono mb-2">
                    <span className="text-[#C2A177] uppercase tracking-wider">
                      {hotspot.category}
                    </span>
                    <span className="text-white/40">{hotspot.distance}</span>
                  </div>
                  <h4 className="text-base font-normal text-white mb-2">
                    {hotspot.name}
                  </h4>
                  <p className="text-xs text-white/60 font-light leading-relaxed">
                    {hotspot.description}
                  </p>
                  <div className="mt-3 pt-3 border-t border-white/5 text-[11px] font-mono text-white/40 flex items-center justify-between">
                    <span>Bearing: {hotspot.yaw}°</span>
                    <span className="text-[#C2A177] text-xs">
                      {isActive ? 'Selected on 360°' : 'Click to highlight'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============================================================== */}
      {/* 4. FOOTER                                                      */}
      {/* ============================================================== */}
      <footer className="w-full bg-[#090A0D] border-t border-white/5 py-10 px-4 sm:px-8 text-white/50 text-xs font-light">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-6 h-6 rounded-full border border-[#C2A177]/60 flex items-center justify-center text-[#C2A177]">
              <Compass className="w-3.5 h-3.5" />
            </div>
            <div>
              <div className="text-white font-medium tracking-wider">
                {projectConfig.projectName}
              </div>
              <div className="text-[10px] text-white/40">
                {projectConfig.location}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-6 text-white/60">
            <button
              onClick={() => setIsInfoOpen(true)}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Building Architecture
            </button>
            <button
              onClick={() => setIsEnquiryOpen(true)}
              className="hover:text-white transition-colors cursor-pointer"
            >
              Sales Gallery
            </button>
          </div>

          <div className="text-[11px] text-white/30 text-center sm:text-right">
            © 2026 {projectConfig.developer}. Architectural photography &amp; virtual tour.
          </div>
        </div>
      </footer>

      {/* Modals */}
      <ProjectInfoModal
        isOpen={isInfoOpen}
        onClose={() => setIsInfoOpen(false)}
        config={projectConfig}
      />
      <EnquiryModal
        isOpen={isEnquiryOpen}
        onClose={() => setIsEnquiryOpen(false)}
        projectName={projectConfig.projectName}
        currentFloor={currentFloor.label}
      />
    </main>
  );
}
