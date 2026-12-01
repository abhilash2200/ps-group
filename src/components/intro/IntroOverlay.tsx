'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';

/** Shortest time the intro stays up, so it never just flickers on fast connections. */
const MIN_SHOW_MS = 1800;
/** Zoom-and-dissolve into the live little planet rendered underneath. */
export const INTRO_REVEAL_MS = 1000;
/** Give up waiting and reveal anyway (slow network, load error) so the viewer's own message shows. */
const MAX_WAIT_MS = 10000;

interface IntroOverlayProps {
  /** The panorama has its first image on screen (behind this overlay). */
  ready: boolean;
  /** Start of the exit animation: the panorama should begin its descent now. */
  onReveal: () => void;
  /** Exit finished: the overlay can be unmounted. */
  onDone: () => void;
}

/**
 * Opening screen: the "little planet" image drifts slowly while the panorama
 * loads, then zooms and dissolves into the live planet the viewer renders underneath.
 */
export const IntroOverlay: React.FC<IntroOverlayProps> = ({ ready, onReveal, onDone }) => {
  const [phase, setPhase] = useState<'loading' | 'reveal'>('loading');
  const [imageLoaded, setImageLoaded] = useState(false);
  const startRef = useRef<number | null>(null);
  const callbacksRef = useRef({ onReveal, onDone });

  useEffect(() => {
    callbacksRef.current = { onReveal, onDone };
  }, [onReveal, onDone]);

  // Decide when to reveal: once ready (after the minimum time), or after the maximum wait
  useEffect(() => {
    if (phase !== 'loading') return;
    startRef.current ??= performance.now();
    const elapsed = performance.now() - startRef.current;
    const wait = ready ? Math.max(0, MIN_SHOW_MS - elapsed) : Math.max(0, MAX_WAIT_MS - elapsed);
    const timer = setTimeout(() => {
      setPhase('reveal');
      callbacksRef.current.onReveal();
    }, wait);
    return () => clearTimeout(timer);
  }, [ready, phase]);

  useEffect(() => {
    if (phase !== 'reveal') return;
    const timer = setTimeout(() => callbacksRef.current.onDone(), INTRO_REVEAL_MS);
    return () => clearTimeout(timer);
  }, [phase]);

  const revealing = phase === 'reveal';

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={revealing ? undefined : 'Loading the view'}
      className={cn(
        'intro-overlay fixed inset-0 z-50 overflow-hidden bg-[#8fb8de]',
        revealing && 'intro-overlay--reveal pointer-events-none'
      )}
      style={{ '--intro-reveal-ms': `${INTRO_REVEAL_MS}ms` } as React.CSSProperties}
    >
      {/* Exit: dive into the planet's centre */}
      <div className="intro-dive absolute inset-0">
        {/* While loading: slow drift and turn */}
        <div className="intro-drift absolute inset-0">
          <Image
            src="/panoramas/intro-preview.webp"
            alt=""
            fill
            unoptimized
            preload
            sizes="100vw"
            className="object-cover blur-sm"
          />
          <Image
            src="/panoramas/intro.webp"
            alt=""
            fill
            unoptimized
            preload
            sizes="100vw"
            onLoad={() => setImageLoaded(true)}
            className={cn('object-cover transition-opacity duration-700', imageLoaded ? 'opacity-100' : 'opacity-0')}
          />
        </div>
      </div>

      <div
        className={cn(
          'absolute inset-x-0 bottom-12 flex flex-col items-center gap-3 transition-opacity duration-500',
          revealing && 'opacity-0'
        )}
      >
        <span className="text-[11px] font-medium uppercase tracking-[0.35em] text-white [text-shadow:0_1px_8px_rgba(0,0,0,0.35)]">
          Preparing your view
        </span>
        <span className="relative h-0.5 w-36 overflow-hidden rounded-full bg-white/30">
          <span className="intro-bar absolute inset-y-0 left-0 w-1/3 rounded-full bg-white" />
        </span>
      </div>
    </div>
  );
};
