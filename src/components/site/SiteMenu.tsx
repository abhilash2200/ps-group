'use client';

import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { createPortal } from 'react-dom';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowRight, Home, Menu, X } from 'lucide-react';
import { SITE_NAV } from '@/config/site-nav';
import { projectConfig } from '@/config/project-config';
import { cn } from '@/lib/utils';

const Logo: React.FC<{ className?: string }> = ({ className }) => (
  <Image
    src="/logo.png"
    alt="PS Group"
    width={718}
    height={135}
    loading="eager"
    draggable={false}
    className={cn('w-auto', className)}
  />
);

/** The menu items as large cards, used by the home page panel and the drawer. */
const NavList: React.FC<{ onNavigate?: () => void }> = ({ onNavigate }) => {
  const pathname = usePathname();
  return (
    <nav aria-label="Site sections">
      <ul className="space-y-2">
        {SITE_NAV.map(({ href, label, description, icon: Icon }) => {
          const active = pathname === href;
          return (
            <li key={href}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'group flex items-center gap-3.5 rounded-2xl p-3.5 transition-all duration-300',
                  'focus-visible:outline-2 focus-visible:outline-[#9E7E52]',
                  active ? 'bg-[#18191B] text-white shadow-lg' : 'hover:bg-white text-stone-900 hover:shadow-md',
                )}
              >
                <span
                  className={cn(
                    'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors',
                    active
                      ? 'bg-white/10 text-[#D9BE94]'
                      : 'bg-[#9E7E52]/10 text-[#9E7E52] group-hover:bg-[#9E7E52] group-hover:text-white',
                  )}
                >
                  <Icon className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium tracking-wide">{label}</span>
                  <span className={cn('block text-xs leading-snug', active ? 'text-white/60' : 'text-stone-500')}>
                    {description}
                  </span>
                </span>
                <ArrowRight
                  className={cn(
                    'h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5',
                    active ? 'text-white/60' : 'text-stone-400 group-hover:text-stone-900',
                  )}
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};

/** Home page: the menu as a panel down the left side (a bottom sheet on phones). */
export const HomeMenu: React.FC = () => (
  <aside
    className={cn(
      'glass-panel pano-fade-in absolute z-30 flex flex-col',
      // Phones: a sheet along the bottom; larger screens: a panel down the left
      'inset-x-3 bottom-3 rounded-3xl p-4',
      'sm:inset-x-auto sm:left-6 sm:top-6 sm:bottom-6 sm:w-[22rem] sm:p-6',
    )}
  >
    <Logo className="h-7 sm:h-9 self-start" />

    <div className="mt-4 sm:mt-auto">
      <p className="hidden sm:block text-[11px] font-mono uppercase tracking-[0.2em] text-[#9E7E52]">{projectConfig.location}</p>
      <h1 className="hidden sm:block mt-2 text-2xl font-light leading-tight tracking-wide text-stone-900">
        {projectConfig.tagline}
      </h1>
      <p className="hidden sm:block mt-3 text-sm leading-relaxed text-stone-600">{projectConfig.description}</p>
    </div>

    <div className="mt-3 sm:mt-8">
      <NavList />
    </div>
  </aside>
);

/** False during server rendering and hydration, true after (portals need document.body). */
const useIsClient = () =>
  useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );

/**
 * Other pages: the logo with a menu button, top left. It opens a drawer with
 * every section, so people can move between the 360° view and the amenities map.
 */
export const MenuButton: React.FC<{ className?: string }> = ({ className }) => {
  const [open, setOpen] = useState(false);
  const isClient = useIsClient();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Open menu"
        aria-expanded={open}
        data-pano-ui
        className={cn(
          'pointer-events-auto glass-panel flex items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-4 shadow-xl cursor-pointer',
          'hover:bg-white transition-colors focus-visible:outline-2 focus-visible:outline-[#9E7E52]',
          className,
        )}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#18191B] text-white">
          <Menu className="h-4 w-4" />
        </span>
        <Logo className="h-5 sm:h-6" />
      </button>

      {/*
        Drawer, rendered at the end of <body> so the page around the button (e.g. the
        360° top bar, which lets clicks through to the panorama) can't block or cover it.
      */}
      {isClient &&
        createPortal(
          <div
            data-pano-ui
            data-map-ui
            className={cn(
              'pointer-events-auto fixed inset-0 z-[100] transition-[visibility] duration-500',
              open ? 'visible' : 'invisible',
            )}
            aria-hidden={!open}
          >
            <div
              onClick={() => setOpen(false)}
              className={cn(
                'absolute inset-0 bg-black/30 backdrop-blur-[2px] transition-opacity duration-500',
                open ? 'opacity-100' : 'opacity-0',
              )}
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              className={cn(
                'glass-panel absolute left-3 top-3 bottom-3 flex w-[min(22rem,calc(100vw-1.5rem))] flex-col rounded-3xl p-5 sm:left-6 sm:top-6 sm:bottom-6 sm:p-6',
                'transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
                open ? 'translate-x-0' : '-translate-x-[calc(100%+2rem)]',
              )}
            >
              <div className="flex items-center justify-between">
                <Logo className="h-7" />
                <button
                  onClick={() => setOpen(false)}
                  aria-label="Close menu"
                  className="rounded-full p-2 text-stone-500 hover:bg-black/5 hover:text-stone-900 cursor-pointer"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              <div className="mt-8">
                <NavList onNavigate={() => setOpen(false)} />
              </div>

              <Link
                href="/"
                onClick={() => setOpen(false)}
                className="mt-auto flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-stone-600 hover:bg-white hover:text-stone-900 transition-colors"
              >
                <Home className="h-4 w-4" /> Back to home
              </Link>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
};
