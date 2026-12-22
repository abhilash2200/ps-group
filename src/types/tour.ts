import type { CameraState } from '@/lib/panorama/types';
import type { PanoramaTiers } from '@/types/project';

export interface SceneLink {
  to: string;
  yaw: number;
  pitch: number;
}

export interface TourScene {
  id: string;
  name: string;
  image: PanoramaTiers;
  view: CameraState;
  /** Coordinates on the labelled plan, in percent. */
  plan?: [number, number];
  links: SceneLink[];
}

export interface TourConfig {
  title: string;
  startSceneId: string;
  scenes: TourScene[];
}
