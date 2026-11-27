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

export interface FloorViews {
  day: string;
  sunset: string;
  night: string;
}

export interface Floor {
  id: string;
  label: string;
  floorNumber: number;
  elevation: string; // e.g. "38m / 125ft"
  subtitle: string;
  views: FloorViews;
  /** Small (~1280px) versions of `views`, shown instantly while the full image loads. */
  previews?: FloorViews;
  hotspots: Hotspot[];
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
