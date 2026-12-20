import { PanoramaTiers, TimeOfDay } from '@/types/project';
import { TourConfig } from '@/types/tour';
import panoramaManifest from '@/config/panorama-manifest.json';
import tourManifest from '@/config/tour-manifest.json';

type Placeholder = [floorId: string, time: TimeOfDay];

/**
 * Image for a scene: raw-panoramas/tour/<scene-id>.jpg once it is added (and
 * `npm run panoramas` has run); until then, one of the floor views as a stand-in.
 */
function sceneImage(sceneId: string, [floorId, time]: Placeholder): PanoramaTiers {
  const own = (tourManifest as Record<string, PanoramaTiers | undefined>)[sceneId];
  if (own) return own;
  const stand = (panoramaManifest as Record<string, Partial<Record<TimeOfDay, PanoramaTiers>>>)[floorId]?.[time];
  if (!stand) throw new Error(`No image for tour scene ${sceneId}: add raw-panoramas/tour/${sceneId}.jpg and run \`npm run panoramas\``);
  return stand;
}

/**
 * The amenities walkthrough: 360° scenes joined by walk arrows.
 *
 * - Add a scene: put raw-panoramas/tour/<id>.jpg in place, run `npm run panoramas`, add it below.
 * - Place an arrow: open /amenities?pick, click where the doorway or path is, and copy
 *   its yaw/pitch into that scene's `links`. Add the way back in the other scene too.
 *
 * NOTE: every scene below uses a floor view as a placeholder image, so the arrow
 * positions are only examples. Re-pick them once the real amenity photos are in.
 */
export const tourConfig: TourConfig = {
  title: 'Amenities',
  startSceneId: 'entrance-lobby',
  scenes: [
    {
      id: 'entrance-lobby',
      name: 'Entrance Lobby',
      description: 'Double-height arrival lobby with concierge and lounge seating.',
      image: sceneImage('entrance-lobby', ['floor-20', 'day']),
      links: [
        { to: 'clubhouse', yaw: 20, pitch: -12 },
        { to: 'sky-deck', yaw: -120, pitch: -12 },
      ],
    },
    {
      id: 'clubhouse',
      name: 'Clubhouse Lounge',
      description: 'Residents’ lounge for gatherings, games and quiet evenings.',
      image: sceneImage('clubhouse', ['floor-10', 'sunset']),
      links: [
        { to: 'entrance-lobby', yaw: -160, pitch: -12 },
        { to: 'gym', yaw: 70, pitch: -12 },
        { to: 'swimming-pool', yaw: -40, pitch: -12 },
      ],
    },
    {
      id: 'gym',
      name: 'Gym',
      description: 'Fully equipped fitness centre with cardio, weights and a yoga room.',
      image: sceneImage('gym', ['floor-40', 'day']),
      links: [{ to: 'clubhouse', yaw: -110, pitch: -12 }],
    },
    {
      id: 'swimming-pool',
      name: 'Swimming Pool',
      description: 'Temperature-controlled pool with a sun deck and kids’ pool.',
      image: sceneImage('swimming-pool', ['floor-10', 'day']),
      links: [
        { to: 'clubhouse', yaw: 140, pitch: -12 },
        { to: 'kids-play', yaw: 40, pitch: -12 },
        { to: 'cafe', yaw: -70, pitch: -12 },
      ],
    },
    {
      id: 'kids-play',
      name: 'Kids’ Play Area',
      description: 'Safe indoor and outdoor play zones for younger residents.',
      image: sceneImage('kids-play', ['floor-20', 'sunset']),
      links: [{ to: 'swimming-pool', yaw: -140, pitch: -12 }],
    },
    {
      id: 'cafe',
      name: 'Café',
      description: 'All-day café on the podium, open to residents and guests.',
      image: sceneImage('cafe', ['floor-40', 'sunset']),
      links: [
        { to: 'swimming-pool', yaw: 110, pitch: -12 },
        { to: 'multipurpose-court', yaw: 0, pitch: -12 },
      ],
    },
    {
      id: 'multipurpose-court',
      name: 'Multipurpose Court',
      description: 'Floodlit court for basketball, badminton and futsal.',
      image: sceneImage('multipurpose-court', ['floor-10', 'night']),
      links: [{ to: 'cafe', yaw: 180, pitch: -12 }],
    },
    {
      id: 'sky-deck',
      name: 'Sky Deck',
      description: 'Rooftop terrace with city views, seating and an open-air lounge.',
      image: sceneImage('sky-deck', ['floor-40', 'night']),
      links: [{ to: 'entrance-lobby', yaw: 60, pitch: -12 }],
    },
  ],
};
