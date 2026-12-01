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
      <div className="glass-panel px-4 py-2 rounded-full border border-black/10 text-stone-700 text-xs font-normal flex items-center gap-3 shadow-lg">
        <span className="flex items-center gap-1.5 text-stone-900 font-medium">
          <Move className="w-3.5 h-3.5 text-[#9E7E52]" />
          Drag to explore 360°
        </span>
        <span className="text-stone-300">•</span>
        <span className="flex items-center gap-1.5 text-stone-700">
          <ZoomIn className="w-3.5 h-3.5 text-[#9E7E52]" />
          Scroll to zoom
        </span>
      </div>
    </div>
  );
};
