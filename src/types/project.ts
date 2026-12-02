export type TimeOfDay = 'day' | 'sunset' | 'night';

export interface Hotspot {
  id: string;
  name: string;
  category: 'Landmark' | 'Nature' | 'Transport' | 'Culture' | 'Harbor';
  description: string;
  distance: string;
  // Spherical coordinates in degrees
  yaw: number;   // -180 to 180 degrees horizontal
  pitch: number; // -90 to 90 degrees vertical
}

/** One size of a panorama image. */
export interface PanoramaImage {
  src: string;
  width: number;
  height: number;
}

/**
 * The sizes generated for one view by `npm run panoramas`.
 * Smaller tiers point at the next one up when the source is not wide enough to need them.
 */
export interface PanoramaTiers {
  /** ~1280px, shown instantly while a bigger tier loads */
  preview: PanoramaImage;
  /** ~2048px, for low-memory or data-saver devices */
  medium: PanoramaImage;
  /** up to 4096px, for phones, tablets and ordinary screens */
  large: PanoramaImage;
  /** source size, up to 8192px, for capable desktops */
  full: PanoramaImage;
}

export interface Floor {
  id: string;
  label: string;
  floorNumber: number;
  elevation: string; // e.g. "38m / 125ft"
  subtitle: string;
  images: Record<TimeOfDay, PanoramaTiers>;
  /** Landmark pins for each view (day / sunset / night), placed with ?pick on that view's image. */
  hotspots: Record<TimeOfDay, Hotspot[]>;
}

export interface ProjectSpecs {
  totalFloors: number;
  height: string;
  architecture: string;
  completionYear: string;
  units: string;
}

export interface ProjectConfig {
  projectName: string;
  developer: string;
  tagline: string;
  location: string;
  description: string;
  specs: ProjectSpecs;
  defaultFloorId: string;
  defaultTimeOfDay: TimeOfDay;
  floors: Floor[];
}
