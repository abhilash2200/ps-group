'use client';

import React from 'react';
import { ProjectConfig } from '@/types/project';
import { Compass } from 'lucide-react';

interface FooterProps {
  config: ProjectConfig;
  onOpenInfo: () => void;
  onOpenEnquiry: () => void;
}

export const Footer: React.FC<FooterProps> = ({ config, onOpenInfo, onOpenEnquiry }) => {
  return (
    <footer className="w-full bg-[#090A0D] border-t border-white/5 py-10 px-4 sm:px-8 text-white/50 text-xs font-light">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 rounded-full border border-[#C2A177]/60 flex items-center justify-center text-[#C2A177]">
            <Compass className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="text-white font-medium tracking-wider">{config.projectName}</div>
            <div className="text-[10px] text-white/40">{config.location}</div>
          </div>
        </div>

        <div className="flex items-center gap-6 text-white/60">
          <button onClick={onOpenInfo} className="hover:text-white transition-colors cursor-pointer">
            Building Architecture
          </button>
          <button onClick={onOpenEnquiry} className="hover:text-white transition-colors cursor-pointer">
            Sales Gallery
          </button>
        </div>

        <div className="text-[11px] text-white/30 text-center sm:text-right">
          © 2026 {config.developer}. Architectural photography &amp; virtual tour.
        </div>
      </div>
    </footer>
  );
};
