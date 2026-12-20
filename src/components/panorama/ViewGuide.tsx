'use client';

import React, { useState, useEffect } from 'react';
import { Move, ZoomIn } from 'lucide-react';

export const ViewGuide: React.FC = () => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setVisible(false);
    }, 6000);

    const handleInteraction = () => {
      setVisible(false);
    };

    window.addEventListener('pointerdown', handleInteraction, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('pointerdown', handleInteraction);
    };
  }, []);

  if (!visible) return null;

  return (
    <div className="pointer-events-none absolute bottom-20 sm:bottom-28 left-1/2 -translate-x-1/2 z-20 transition-opacity duration-700 opacity-90 pano-fade-in">
      <div className="glass-brand px-4 py-2 rounded-full text-brand-navy-deep/80 text-xs font-normal flex items-center gap-3">
        <span className="flex items-center gap-1.5 text-brand-navy-deep font-medium">
          <Move className="w-3.5 h-3.5 text-brand-navy" />
          Drag to explore 360°
        </span>
        <span className="text-brand-red/60">•</span>
        <span className="flex items-center gap-1.5 text-brand-navy-deep/80">
          <ZoomIn className="w-3.5 h-3.5 text-brand-navy" />
          Scroll to zoom
        </span>
      </div>
    </div>
  );
};
