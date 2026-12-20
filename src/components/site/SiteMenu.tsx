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

/** Thin navy-to-red line under the logo, echoing its colours. */
const BrandRule: React.FC<{ className?: string }> = ({ className }) => (
  <span className={cn('h-0.5 w-full rounded-full bg-gradient-to-r from-brand-navy via-brand-navy/30 to-brand-red/80', className)} />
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
                  'group relative flex items-center gap-3.5 overflow-hidden rounded-2xl p-3.5 transition-all duration-300',
                  'focus-visible:outline-2 focus-visible:outline-brand-red',
                  active
                    ? 'bg-gradient-to-br from-brand-navy to-brand-navy-deep text-white shadow-[0_10px_30px_-10px_rgba(0,41,122,0.7)]'
                    : 'text-brand-navy-deep hover:bg-white/60 hover:shadow-[0_8px_24px_-12px_rgba(0,41,122,0.45)]',
                )}
              >
                {/* Red marker on the current page, like the stroke in the logo */}
                {active && <span className="absolute left-0 top-1/2 h-8 w-1 -translate-y-1/2 rounded-r-full bg-brand-red" />}
                <span
                  className={cn(
                    'flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-colors duration-300',
                    active
                      ? 'bg-white/15 text-white ring-1 ring-white/20'
                      : 'bg-brand-navy/10 text-brand-navy group-hover:bg-brand-navy group-hover:text-white',
                  )}
                >
                  <Icon className="h-5 w-5" strokeWidth={1.75} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium tracking-wide">{label}</span>
                  <span className={cn('block text-xs leading-snug', active ? 'text-white/70' : 'text-brand-navy-deep/60')}>
                    {description}
                  </span>
                </span>
                <ArrowRight
                  className={cn(
                    'h-4 w-4 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5',
                    active ? 'text-white/70' : 'text-brand-navy/40 group-hover:text-brand-red',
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
      'glass-brand pano-fade-in absolute z-30 flex flex-col',
      // Phones: a sheet along the bottom; larger screens: a panel down the left
      'inset-x-3 bottom-3 rounded-3xl p-4',
      'sm:inset-x-auto sm:left-6 sm:top-6 sm:bottom-6 sm:w-[22rem] sm:p-6',
    )}
  >
    {/* Clear glass at the top, frosting more towards the text so it stays readable over busy footage */}
    <span className="pointer-events-none absolute inset-x-0 bottom-0 h-3/4 rounded-b-3xl bg-gradient-to-t from-white/75 via-white/45 to-transparent" />

    <Logo className="relative h-7 sm:h-9 self-start" />
    <BrandRule className="relative mt-4 hidden sm:block" />

    <div className="relative mt-4 sm:mt-auto">
      <p className="hidden sm:flex items-center gap-2 text-[11px] font-medium uppercase tracking-[0.2em] text-brand-red">
        <span className="h-px w-5 bg-brand-red" />
        {projectConfig.location}
      </p>
      <h1 className="hidden sm:block mt-3 text-2xl font-light leading-tight tracking-wide text-brand-navy-deep">
        {projectConfig.tagline}
      </h1>
      <p className="hidden sm:block mt-3 text-sm leading-relaxed text-brand-navy-deep/70">{projectConfig.description}</p>
    </div>

    <div className="relative mt-3 sm:mt-8">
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
          'group pointer-events-auto glass-brand flex items-center gap-2.5 rounded-full py-1.5 pl-1.5 pr-4 cursor-pointer',
          'hover:bg-white/70 transition-colors focus-visible:outline-2 focus-visible:outline-brand-red',
          className,
        )}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-brand-navy to-brand-navy-deep text-white transition-colors group-hover:from-brand-red group-hover:to-brand-red">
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
                'absolute inset-0 bg-brand-navy-deep/25 backdrop-blur-[3px] transition-opacity duration-500',
                open ? 'opacity-100' : 'opacity-0',
              )}
            />
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              className={cn(
                'glass-brand absolute left-3 top-3 bottom-3 flex w-[min(22rem,calc(100vw-1.5rem))] flex-col rounded-3xl p-5 sm:left-6 sm:top-6 sm:bottom-6 sm:p-6',
                'transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]',
                open ? 'translate-x-0' : '-translate-x-[calc(100%+2rem)]',
              )}
            >
              <div className="flex items-center justify-between">
                <Logo className="h-7" />
                <button
                  onClick={() => setOpen(false)}
                  aria-label="Close menu"
                  className="rounded-full p-2 text-brand-navy/60 hover:bg-white/60 hover:text-brand-red cursor-pointer transition-colors"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <BrandRule className="mt-4" />

              <div className="mt-6">
                <NavList onNavigate={() => setOpen(false)} />
              </div>

              <Link
                href="/"
                onClick={() => setOpen(false)}
                className="mt-auto flex items-center gap-2 rounded-xl px-3 py-2.5 text-sm text-brand-navy-deep/70 hover:bg-white/60 hover:text-brand-navy transition-colors"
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
