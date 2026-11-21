'use client';

import React, { useState } from 'react';
import { ProjectConfig } from '@/types/project';
import { Button } from '@/components/ui/Button';
import { ProjectInfoModal } from '@/components/header/ProjectInfoModal';
import { EnquiryModal } from '@/components/enquiry/EnquiryModal';
import { Info, Mail, Compass } from 'lucide-react';

interface HeaderProps {
  config: ProjectConfig;
  currentFloorLabel: string;
  currentElevation: string;
}

export const Header: React.FC<HeaderProps> = ({
  config,
  currentFloorLabel,
  currentElevation,
}) => {
  const [isInfoOpen, setIsInfoOpen] = useState(false);
  const [isEnquiryOpen, setIsEnquiryOpen] = useState(false);

  return (
    <>
      <header className="absolute top-0 left-0 right-0 z-30 pointer-events-none p-4 sm:p-6 flex items-center justify-between">
        {/* Brand identity */}
        <div className="pointer-events-auto flex items-center gap-3 glass-panel-dark px-4 py-2.5 rounded-full shadow-lg">
          <div className="w-8 h-8 rounded-full border border-[#C2A177] flex items-center justify-center bg-black/40 text-[#C2A177]">
            <Compass className="w-4 h-4 animate-spin-slow" />
          </div>
          <div>
            <h1 className="text-xs sm:text-sm font-medium tracking-widest uppercase text-white">
              {config.projectName}
            </h1>
            <p className="text-[10px] text-white/50 tracking-wider">
              {currentFloorLabel} • {currentElevation}
            </p>
          </div>
        </div>

        {/* Minimal Navigation & CTA */}
        <div className="pointer-events-auto flex items-center gap-2 sm:gap-3">
          <Button
            variant="glass"
            size="sm"
            onClick={() => setIsInfoOpen(true)}
            className="gap-1.5 text-xs text-white/90"
            aria-label="Project Information"
          >
            <Info className="w-3.5 h-3.5 text-[#C2A177]" />
            <span className="hidden sm:inline">Project Details</span>
          </Button>

          <Button
            variant="glass-active"
            size="sm"
            onClick={() => setIsEnquiryOpen(true)}
            className="gap-1.5 text-xs bg-white text-black hover:bg-white/90"
            aria-label="Contact / Inquire"
          >
            <Mail className="w-3.5 h-3.5 text-black" />
            <span>Inquire</span>
          </Button>
        </div>
      </header>

      {/* Modals */}
      <ProjectInfoModal
        isOpen={isInfoOpen}
        onClose={() => setIsInfoOpen(false)}
        config={config}
      />
      <EnquiryModal
        isOpen={isEnquiryOpen}
        onClose={() => setIsEnquiryOpen(false)}
        projectName={config.projectName}
        currentFloor={currentFloorLabel}
      />
    </>
  );
};
