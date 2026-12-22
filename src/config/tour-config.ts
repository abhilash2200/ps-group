import type { TourConfig, SceneLink } from '@/types/tour';
import images from '@/config/tour-manifest.json';

type SceneId = keyof typeof images;
const link = (to: SceneId, yaw: number, pitch: number): SceneLink => ({ to, yaw, pitch });
const view = (hlookat: number, vlookat: number, fov = 100) => ({ hlookat, vlookat, fov });

// Plan points are the ends of the white leaders. The podium camera looks
// toward the pool, so left/right are reversed relative to the overhead plan.
const amenities: {
  id: Exclude<SceneId, 'podium'>;
  name: string;
  plan: [number, number];
  podium: [number, number];
  view: ReturnType<typeof view>;
  links: SceneLink[];
}[] = [
  {
    id: 'reading-retreat', name: 'Reading Retreat', plan: [38.9, 19.4],
    podium: [66, -39], view: view(-53, -9),
    links: [link('garden-pod', -148, -6), link('sunken-water-cove', 122, -8)],
  },
  {
    id: 'garden-pod', name: 'Garden Pod', plan: [39.5, 42.1],
    podium: [32, -27], view: view(-4, -9),
    links: [link('reading-retreat', 113, -10), link('kids-pool', -96, -4)],
  },
  {
    id: 'kids-pool', name: 'Kids Pool', plan: [31.5, 64],
    podium: [36, -20], view: view(43, -11),
    links: [link('garden-pod', -91, -1), link('lap-pool', 9, -6)],
  },
  {
    id: 'lap-pool', name: 'Lap Pool', plan: [52.6, 77],
    podium: [0, -23], view: view(3, -8, 112),
    links: [link('kids-pool', 152, 5), link('jacuzzi', -76, -4)],
  },
  {
    id: 'jacuzzi', name: 'Jacuzzi', plan: [71, 81],
    podium: [-21, -21], view: view(-6, -19),
    links: [link('lap-pool', -83, -2), link('waterside-cafe-deck', 46, 0)],
  },
  {
    id: 'waterside-cafe-deck', name: 'Waterside Café Deck', plan: [66, 44.6],
    podium: [-37, -29], view: view(-24, -8),
    links: [link('jacuzzi', 98, -4), link('floating-deck', -135, -15)],
  },
  {
    id: 'floating-deck', name: 'Floating Deck', plan: [63.3, 36.5],
    podium: [-32, -38], view: view(-6, -23),
    links: [link('waterside-cafe-deck', -165, -10), link('sunken-water-cove', 44, -15)],
  },
  {
    id: 'sunken-water-cove', name: 'Sunken Water Cove', plan: [62.1, 24],
    podium: [-46, -47], view: view(0, -24),
    links: [link('floating-deck', 149, -12), link('reading-retreat', -123, -6)],
  },
];

export const tourConfig: TourConfig = {
  title: 'Amenities',
  startSceneId: 'podium',
  scenes: [
    {
      id: 'podium', name: 'Podium View', image: images.podium, view: view(5, -32, 111),
      links: amenities.map(({ id, podium }) => link(id, ...podium)),
    },
    ...amenities.map(({ id, name, plan, view, links }) => ({ id, name, plan, view, links, image: images[id] })),
  ],
};
