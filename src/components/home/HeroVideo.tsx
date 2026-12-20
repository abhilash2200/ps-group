'use client';

import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

interface HeroVideoProps {
  src: string;
  poster: string;
  className?: string;
}

/**
 * Full-screen background video: muted, looping, inline (so it autoplays on phones).
 * If the video file is missing or fails, the poster is shown with a slow pan instead.
 */
export const HeroVideo: React.FC<HeroVideoProps> = ({ src, poster, className }) => {
  const [failed, setFailed] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);

  // The error can fire before React hydrates and attaches onError, so check once on mount too
  useEffect(() => {
    const video = videoRef.current;
    if (video && (video.error || video.networkState === HTMLMediaElement.NETWORK_NO_SOURCE)) setFailed(true);
  }, []);

  return (
    <div className={cn('absolute inset-0 overflow-hidden bg-[#EFECE6]', className)}>
      {failed ? (
        // eslint-disable-next-line @next/next/no-img-element -- decorative fallback, sized by CSS
        <img src={poster} alt="" draggable={false} className="hero-pan h-full w-full object-cover" />
      ) : (
        <video
          ref={videoRef}
          src={src}
          poster={poster}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      )}
      {/* Soft shade so the menu stays readable over bright footage */}
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-black/25 via-transparent to-transparent" />
    </div>
  );
};
