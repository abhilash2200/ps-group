'use client';

import React, { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * How many pages of this site have been visited in this tab (client navigations).
 * When it's 1 the page was opened directly (shared link, new tab), so "back" would
 * leave the site; the Back button goes to its fallback page instead.
 */
let pagesVisited = 0;
let lastPathname: string | null = null;

/** Counts page changes. Rendered once, in the root layout. */
export function RouteHistory() {
  const pathname = usePathname();
  useEffect(() => {
    // Only real changes count (effects can run twice for one page in development)
    if (pathname === lastPathname) return;
    lastPathname = pathname;
    pagesVisited += 1;
  }, [pathname]);
  return null;
}

interface BackButtonProps {
  /** Where to go when there is no earlier page of this site to go back to. */
  fallbackHref?: string;
  className?: string;
}

/** Round "Back" button, styled to sit next to the menu button. */
export const BackButton: React.FC<BackButtonProps> = ({ fallbackHref = '/', className }) => {
  const router = useRouter();

  const goBack = () => {
    if (pagesVisited > 1) router.back();
    else router.push(fallbackHref);
  };

  return (
    <button
      onClick={goBack}
      aria-label="Back"
      data-pano-ui
      data-map-ui
      className={cn(
        'group pointer-events-auto glass-brand flex h-11 items-center gap-1.5 rounded-full pl-1.5 pr-1.5 sm:pr-4 cursor-pointer',
        'hover:bg-white/70 transition-colors focus-visible:outline-2 focus-visible:outline-brand-red',
        className
      )}
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/70 text-brand-navy ring-1 ring-brand-navy/10 transition-colors group-hover:bg-brand-red group-hover:text-white group-hover:ring-transparent">
        <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-0.5" />
      </span>
      <span className="hidden sm:inline text-sm font-medium text-brand-navy-deep">Back</span>
    </button>
  );
};
