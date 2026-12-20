import type { LucideIcon } from 'lucide-react';
import { Compass, Footprints, MapPinned } from 'lucide-react';

export interface SiteNavItem {
  href: string;
  label: string;
  /** One line under the label in the home page menu. */
  description: string;
  icon: LucideIcon;
}

/** Sections of the site, shown in the home page menu and the menu drawer on every other page. */
export const SITE_NAV: SiteNavItem[] = [
  {
    href: '/360-view',
    label: '360° View',
    description: 'See the view from every floor, by day, at sunset and at night',
    icon: Compass,
  },
  {
    href: '/amenities',
    label: 'Amenities',
    description: 'Walk through the clubhouse, gym, pool and more in 360°',
    icon: Footprints,
  },
  {
    href: '/amenities/nearby',
    label: 'Neighbourhood',
    description: 'Schools, hospitals, shopping and transport on the map',
    icon: MapPinned,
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
