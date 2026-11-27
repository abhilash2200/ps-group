import { Hotspot, TimeOfDay } from './project';

export interface PanoramaViewState {
  fov: number;     // Field of view (zoom level)
  hlookat: number; // Horizontal look angle in degrees (-180 to 180)
  vlookat: number; // Vertical look angle in degrees (-90 to 90)
}

export interface PanoramaViewerProps {
  imageSrc: string;
  timeOfDay: TimeOfDay;
  floorLabel: string;
  elevation: string;
  hotspots?: Hotspot[];
  activeHotspotId?: string | null;
  onSelectHotspot?: (hotspot: Hotspot | null) => void;
  gyroscopeActive?: boolean;
  onToggleGyroscope?: () => void;
  isKrpanoAvailable?: boolean;
  className?: string;
}

/**
 * Krpano JavaScript API interface contract
 * Reference: official krpano JS embedding API
 */
export interface KrpanoInstance {
  get: (variable: string) => unknown;
  set: (variable: string, value: unknown) => void;
  call: (action: string) => void;
  spheretoscreen: (h: number, v: number) => { x: number; y: number };
  screentosphere: (x: number, y: number) => { x: number; y: number };
}

export interface KrpanoEmbedOptions {
  /** null = start empty and load the panorama later via loadxml() */
  xml?: string | null;
  /** viewer id, used by removepano() */
  id?: string;
  target: string;
  bgcolor?: string;
  mwheel?: boolean;
  html5?: 'auto' | 'only' | 'prefer';
  vars?: Record<string, string | number | boolean>;
  passQueryParameters?: boolean;
  onready?: (krpano: KrpanoInstance) => void;
  onerror?: (err: unknown) => void;
}

declare global {
  interface Window {
    embedpano?: (options: KrpanoEmbedOptions) => void;
    removepano?: (targetId: string) => void;
  }
}
