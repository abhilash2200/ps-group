import type { LucideIcon } from 'lucide-react';
import { Compass, Footprints } from 'lucide-react';

export interface SiteNavItem {
  href: string;
  label: string;
  icon: LucideIcon;
}

/** Sections of the site, shown in the home page menu and the menu drawer on every other page. */
export const SITE_NAV: SiteNavItem[] = [
  {
    href: '/360-view',
    label: '360° View',
    icon: Compass,
  },
  {
    href: '/amenities',
    label: 'Amenities',
    icon: Footprints,
  },
];

/**
 * Home page background video. Put the file in public/videos/ and set the paths here.
 * Until the video exists, the poster is shown with a slow pan instead.
 */
export const HOME_VIDEO = {
  src: '/videos/home.mp4',
  poster: '/panoramas/floor-20/day-preview.webp',
};
