'use client';

import React from 'react';
import { ChevronUp } from 'lucide-react';

export interface ViewerLink {
  id: string;
  label: string;
  yaw: number;
  pitch: number;
  number?: number;
}

interface SceneLinkOverlayProps {
  links: ViewerLink[];
  onFollow: (link: ViewerLink) => void;
  registerPin: (id: string, el: HTMLDivElement | null) => void;
}

const SceneLinkOverlayImpl: React.FC<SceneLinkOverlayProps> = ({ links, onFollow, registerPin }) => (
  <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
    {links.map((link, index) => (
      <div
        key={link.id}
        ref={(el) => {
          registerPin(link.id, el);
          return () => registerPin(link.id, null);
        }}
        data-visible="false"
        className="group absolute left-0 top-0 transition-opacity duration-300 data-[visible=false]:invisible data-[visible=false]:opacity-0 hover:z-10 focus-within:z-10"
        data-pano-ui
      >
        <button
          onClick={() => onFollow(link)}
          aria-label={`Go to ${link.label}`}
          style={{ animationDelay: (link.number ? 750 + index * 65 : 500) + 'ms' }}
          className="pano-fade-in pointer-events-auto relative grid size-10 cursor-pointer place-items-center rounded-full focus-visible:outline-2 focus-visible:outline-white"
        >
          <span className="absolute size-8 rounded-full bg-white/40 motion-safe:animate-pulse" />
          <span className="relative grid size-6 place-items-center rounded-full bg-brand-navy text-[11px] font-semibold text-white shadow-lg ring-2 ring-white transition-colors group-hover:bg-brand-red">
            {link.number ?? <ChevronUp className="size-4" />}
          </span>
          <span className={`absolute bottom-full rounded-full bg-brand-navy-deep/90 px-3 py-1.5 text-xs font-medium whitespace-nowrap text-white shadow-lg transition-opacity ${link.number ? 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100' : ''}`}>
            {link.label}
          </span>
        </button>
      </div>
    ))}
  </div>
);

export const SceneLinkOverlay = React.memo(SceneLinkOverlayImpl);
