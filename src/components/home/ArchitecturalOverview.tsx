'use client';

import React from 'react';
import { ProjectConfig } from '@/types/project';
import { Button } from '@/components/ui/Button';
import { Sparkles, ArrowRight } from 'lucide-react';

interface ArchitecturalOverviewProps {
  config: ProjectConfig;
  onOpenInfo: () => void;
  onOpenEnquiry: () => void;
}

export const ArchitecturalOverview: React.FC<ArchitecturalOverviewProps> = ({
  config,
  onOpenInfo,
  onOpenEnquiry,
}) => {
  return (
    <section className="w-full bg-[#141518] border-b border-white/5 py-16 px-4 sm:px-8 lg:px-16">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-8 mb-12">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#C2A177] mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>The Vision • {config.developer}</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-light tracking-wide text-white leading-tight">
              An Uncompromised Horizon Over Metro Bay
            </h2>
            <p className="mt-4 text-sm sm:text-base text-white/70 font-light leading-relaxed">
              {config.description} Every residence is wrapped in custom acoustic low-iron glass, offering dramatic
              sunrise-to-starlight perspectives across all residential elevations.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button variant="secondary" onClick={onOpenInfo} className="gap-2 text-sm">
              Building Specifications
            </Button>
            <Button
              variant="primary"
              onClick={onOpenEnquiry}
              className="gap-2 text-sm bg-[#C2A177] text-black hover:bg-[#D5B78E]"
            >
              Inquire About Floor Plans <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>

        {/* Specifications Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 pt-8 border-t border-white/10">
          <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5">
            <div className="text-xs uppercase tracking-widest text-white/40 font-mono mb-1">Total Storeys</div>
            <div className="text-2xl sm:text-3xl font-light text-white">{config.specs.totalFloors} Levels</div>
            <div className="text-xs text-white/50 mt-1">Skyline landmark tower</div>
          </div>

          <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5">
            <div className="text-xs uppercase tracking-widest text-white/40 font-mono mb-1">Tower Height</div>
            <div className="text-2xl sm:text-3xl font-light text-white">{config.specs.height.split(' ')[0]}</div>
            <div className="text-xs text-white/50 mt-1">Above sea level</div>
          </div>

          <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5">
            <div className="text-xs uppercase tracking-widest text-white/40 font-mono mb-1">Residences</div>
            <div className="text-2xl sm:text-3xl font-light text-white">188 Suites</div>
            <div className="text-xs text-white/50 mt-1">Including 12 Penthouses</div>
          </div>

          <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/5">
            <div className="text-xs uppercase tracking-widest text-white/40 font-mono mb-1">Completion</div>
            <div className="text-2xl sm:text-3xl font-light text-white">{config.specs.completionYear}</div>
            <div className="text-xs text-white/50 mt-1">Under construction</div>
          </div>
        </div>
      </div>
    </section>
  );
};
