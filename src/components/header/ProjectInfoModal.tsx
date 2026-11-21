'use client';

import React from 'react';
import { Modal } from '@/components/ui/Modal';
import { ProjectConfig } from '@/types/project';
import { Building2, Compass, Layers, Calendar, Sparkles } from 'lucide-react';

interface ProjectInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: ProjectConfig;
}

export const ProjectInfoModal: React.FC<ProjectInfoModalProps> = ({
  isOpen,
  onClose,
  config,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={config.projectName}
      subtitle={`Architectural Overview • ${config.developer}`}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-6 text-sm text-white/80 leading-relaxed font-light">
        <p className="text-base text-white/95">{config.description}</p>

        {/* Specs Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-y border-white/10">
          <div className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/5">
            <Building2 className="w-5 h-5 text-[#C2A177] shrink-0 mt-0.5" />
            <div>
              <div className="text-xs text-white/50 uppercase tracking-wider">Building Height</div>
              <div className="text-sm font-medium text-white">{config.specs.height}</div>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/5">
            <Layers className="w-5 h-5 text-[#C2A177] shrink-0 mt-0.5" />
            <div>
              <div className="text-xs text-white/50 uppercase tracking-wider">Storeys</div>
              <div className="text-sm font-medium text-white">{config.specs.totalFloors} Floors</div>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/5">
            <Compass className="w-5 h-5 text-[#C2A177] shrink-0 mt-0.5" />
            <div>
              <div className="text-xs text-white/50 uppercase tracking-wider">Architectural Firm</div>
              <div className="text-sm font-medium text-white">{config.specs.architecture}</div>
            </div>
          </div>

          <div className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.03] border border-white/5">
            <Calendar className="w-5 h-5 text-[#C2A177] shrink-0 mt-0.5" />
            <div>
              <div className="text-xs text-white/50 uppercase tracking-wider">Anticipated Handover</div>
              <div className="text-sm font-medium text-white">{config.specs.completionYear}</div>
            </div>
          </div>
        </div>

        {/* Features highlight */}
        <div>
          <h4 className="text-xs font-mono uppercase tracking-widest text-[#C2A177] mb-3 flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5" /> Panoramic Horizon Experience
          </h4>
          <ul className="space-y-2 text-xs text-white/70">
            <li className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C2A177]" />
              Equirectangular spherical 360° drone capture at accurate building elevations.
            </li>
            <li className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C2A177]" />
              True natural diurnal lighting captured across Day, Sunset (Golden Hour), and Night.
            </li>
            <li className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#C2A177]" />
              Low-iron acoustic floor-to-ceiling curtain wall glazing engineering.
            </li>
          </ul>
        </div>

        <div className="pt-2 text-center text-xs text-white/40">
          Location: {config.location}
        </div>
      </div>
    </Modal>
  );
};
