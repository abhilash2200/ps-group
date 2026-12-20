'use client';

import React from 'react';
import { ChevronUp } from 'lucide-react';

/** A walk arrow as the viewer draws it. */
export interface ViewerLink {
  id: string;
  label: string;
  yaw: number;
  pitch: number;
}

interface SceneLinkOverlayProps {
  links: ViewerLink[];
  onFollow: (link: ViewerLink) => void;
  /** Positioned by the viewer's render loop every frame, like the landmark pins. */
  registerPin: (id: string, el: HTMLDivElement | null) => void;
}

/**
 * Walk arrows in a 360° tour: a label with an arrow, floating where the next
 * room or space is. Clicking one walks you there.
 */
const SceneLinkOverlayImpl: React.FC<SceneLinkOverlayProps> = ({ links, onFollow, registerPin }) => (
  <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
    {links.map((link) => (
      <div
        key={link.id}
        ref={(el) => {
          registerPin(link.id, el);
          return () => registerPin(link.id, null);
        }}
        data-visible="false"
        style={{ willChange: 'transform' }}
        className="absolute left-0 top-0 transition-opacity duration-300 data-[visible=false]:pointer-events-none data-[visible=false]:opacity-0"
        data-pano-ui
      >
        <button
          onClick={() => onFollow(link)}
          aria-label={`Go to ${link.label}`}
          className="group pointer-events-auto flex flex-col items-center gap-2 cursor-pointer focus:outline-none"
        >
          {/* Arrow disc, gently bobbing */}
          <span className="scene-link-bob relative flex h-14 w-14 items-center justify-center">
            <span className="absolute inset-0 rounded-full bg-white/25 ring-2 ring-white/70 backdrop-blur-sm transition-transform duration-300 group-hover:scale-110" />
            <span className="absolute inset-2 rounded-full bg-gradient-to-br from-brand-navy to-brand-navy-deep shadow-[0_8px_24px_rgba(0,26,82,0.55)] transition-colors duration-300 group-hover:from-brand-red group-hover:to-brand-red group-focus-visible:from-brand-red group-focus-visible:to-brand-red" />
            <ChevronUp className="relative h-6 w-6 text-white" strokeWidth={2.5} />
          </span>
          <span className="whitespace-nowrap rounded-full bg-brand-navy-deep/85 px-3.5 py-1.5 text-xs font-semibold uppercase tracking-[0.14em] text-white shadow-lg backdrop-blur-sm transition-colors group-hover:bg-brand-red">
            {link.label}
          </span>
        </button>
      </div>
    ))}
  </div>
);

export const SceneLinkOverlay = React.memo(SceneLinkOverlayImpl);
