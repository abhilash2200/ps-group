import { PanoramaTiers } from '@/types/project';

/** A spot on the map, as fractions of the map image: x 0 = left edge → 1 = right, y 0 = top → 1 = bottom. */
export interface MapPoint {
  x: number;
  y: number;
}

export type AmenityCategoryId = 'landmark' | 'education' | 'health' | 'shopping' | 'transport' | 'leisure';

export interface AmenityCategory {
  id: AmenityCategoryId;
  label: string;
  /** Pin and chip colour. */
  color: string;
}

export interface Amenity extends MapPoint {
  id: string;
  name: string;
  category: AmenityCategoryId;
  description: string;
  /** e.g. "1.2 km" */
  distance: string;
  /** e.g. "5 min drive" */
  travelTime: string;
  /** Optional photo shown on the card (path under /public). */
  image?: string;
  /**
   * The way there from the tower, along the roads, placed with ?pick.
   * The tower and this amenity are added as the first and last points automatically.
   */
  route?: MapPoint[];
  /** Id of the same place's landmark pin in the 360° view (project-config.ts), for "See from the tower". */
  landmarkId?: string;
}

export interface AmenitiesMapConfig {
  /** Map image tiers, from map-manifest.json (`npm run maps`). */
  image: PanoramaTiers;
  /** The project's own building. */
  tower: MapPoint & { name: string };
  categories: AmenityCategory[];
  amenities: Amenity[];
}
