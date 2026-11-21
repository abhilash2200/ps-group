'use client';

import React, { useState, useEffect } from 'react';
import { Move, ZoomIn } from 'lucide-react';

export const ViewGuide: React.FC = () => {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    // Fade out after 6 seconds or on first interaction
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
    <div className="pointer-events-none absolute bottom-24 left-1/2 -translate-x-1/2 z-20 transition-opacity duration-700 opacity-90 animate-fade-in">
      <div className="glass-panel-dark px-4 py-2 rounded-full border border-white/15 text-white/80 text-xs font-light flex items-center gap-3 shadow-xl">
        <span className="flex items-center gap-1.5 text-white">
          <Move className="w-3.5 h-3.5 text-[#C2A177]" />
          Drag to explore 360°
        </span>
        <span className="text-white/30">•</span>
        <span className="flex items-center gap-1.5 text-white/80">
          <ZoomIn className="w-3.5 h-3.5 text-[#C2A177]" />
          Scroll to zoom
        </span>
      </div>
    </div>
  );
};
