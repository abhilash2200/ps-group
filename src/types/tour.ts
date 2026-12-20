import { PanoramaTiers } from '@/types/project';

/** An arrow in a 360° scene that walks you to another scene. */
export interface SceneLink {
  /** Id of the scene it leads to. */
  to: string;
  /** Where the arrow sits in this scene (degrees, placed with ?pick). */
  yaw: number;
  pitch: number;
  /** Text on the arrow; defaults to the target scene's name. */
  label?: string;
}

export interface TourScene {
  id: string;
  name: string;
  /** One line shown in the sidebar and the scene title. */
  description?: string;
  image: PanoramaTiers;
  links: SceneLink[];
}

export interface TourConfig {
  title: string;
  /** Scene the tour opens on. */
  startSceneId: string;
  scenes: TourScene[];
}
