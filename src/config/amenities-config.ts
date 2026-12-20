import { AmenitiesMapConfig } from '@/types/amenity';
import { PanoramaTiers } from '@/types/project';
import manifest from '@/config/map-manifest.json';

/** Map image tiers, from the manifest written by `npm run maps`. */
function mapImage(mapId: string): PanoramaTiers {
  const image = (manifest as Record<string, PanoramaTiers | undefined>)[mapId];
  if (!image) throw new Error(`Missing map ${mapId}: add raw-maps/${mapId}.jpg (or .png/.svg) and run \`npm run maps\``);
  return image;
}

/**
 * The amenities map.
 *
 * Positions are fractions of the map image (x: 0 left → 1 right, y: 0 top → 1 bottom).
 * Open /amenities?pick and click the map to read them off, then paste them here.
 * Routes are the turns along the roads from the tower to each place; the tower and the
 * place itself are added as the first and last points, so list only the corners between.
 *
 * NOTE: raw-maps/area.svg is a placeholder drawing. When the real top-down image is in,
 * run `npm run maps` and re-pick every position and route below.
 */
export const amenitiesConfig: AmenitiesMapConfig = {
  image: mapImage('area'),
  tower: { name: 'The Aurelia Residences', x: 0.545, y: 0.617 },
  categories: [
    { id: 'landmark', label: 'Landmarks', color: '#9E7E52' },
    { id: 'education', label: 'Education', color: '#4F6FA8' },
    { id: 'health', label: 'Health', color: '#C2504A' },
    { id: 'shopping', label: 'Shopping', color: '#A2589B' },
    { id: 'transport', label: 'Transport', color: '#2E8A86' },
    { id: 'leisure', label: 'Leisure', color: '#5E9A4B' },
  ],
  amenities: [
    {
      id: 'science-city',
      name: 'Science City',
      category: 'landmark',
      description: 'The city’s science park and exhibition halls, set in landscaped grounds around the lake.',
      distance: '1.4 km',
      travelTime: '5 min drive',
      x: 0.66,
      y: 0.285,
      route: [
        { x: 0.52, y: 0.617 },
        { x: 0.52, y: 0.48 },
        { x: 0.6, y: 0.48 },
        { x: 0.6, y: 0.285 },
      ],
      landmarkId: 'hs-science-city',
    },
    {
      id: 'science-city-lake',
      name: 'Science City Lake',
      category: 'leisure',
      description: 'A quiet lake with a walking loop, shaded lawns and early-morning birdlife.',
      distance: '1.1 km',
      travelTime: '4 min drive',
      x: 0.735,
      y: 0.43,
      route: [
        { x: 0.52, y: 0.617 },
        { x: 0.52, y: 0.48 },
        { x: 0.735, y: 0.48 },
      ],
      landmarkId: 'hs-science-city-lake',
    },
    {
      id: 'hotel-itc',
      name: 'Hotel ITC',
      category: 'landmark',
      description: 'A five-star hotel with fine dining, banquet halls and a spa.',
      distance: '2.3 km',
      travelTime: '8 min drive',
      x: 0.318,
      y: 0.2,
      route: [
        { x: 0.52, y: 0.617 },
        { x: 0.52, y: 0.48 },
        { x: 0.44, y: 0.48 },
        { x: 0.44, y: 0.22 },
        { x: 0.318, y: 0.22 },
      ],
      landmarkId: 'hs-hotel-itc',
    },
    {
      id: 'city-care-hospital',
      name: 'City Care Hospital',
      category: 'health',
      description: 'A multi-speciality hospital with a 24-hour emergency department.',
      distance: '1.2 km',
      travelTime: '4 min drive',
      x: 0.537,
      y: 0.335,
      route: [
        { x: 0.52, y: 0.617 },
        { x: 0.52, y: 0.335 },
      ],
    },
    {
      id: 'greenfield-school',
      name: 'Greenfield International School',
      category: 'education',
      description: 'A day school from kindergarten to grade 12, with sports grounds and a library.',
      distance: '1.0 km',
      travelTime: '4 min drive',
      x: 0.33,
      y: 0.62,
      route: [
        { x: 0.52, y: 0.617 },
        { x: 0.52, y: 0.59 },
        { x: 0.31, y: 0.59 },
        { x: 0.31, y: 0.62 },
      ],
    },
    {
      id: 'metro-bay-mall',
      name: 'Metro Bay Mall',
      category: 'shopping',
      description: 'Shops, a food court, a supermarket and a multiplex cinema under one roof.',
      distance: '1.6 km',
      travelTime: '6 min drive',
      x: 0.8,
      y: 0.572,
      route: [
        { x: 0.52, y: 0.617 },
        { x: 0.52, y: 0.59 },
        { x: 0.8, y: 0.59 },
      ],
    },
    {
      id: 'harbor-metro',
      name: 'Harbor Boulevard Metro',
      category: 'transport',
      description: 'The nearest metro station, with trains to the city centre and the airport line.',
      distance: '600 m',
      travelTime: '7 min walk',
      x: 0.462,
      y: 0.715,
      route: [
        { x: 0.52, y: 0.617 },
        { x: 0.52, y: 0.7 },
        { x: 0.462, y: 0.7 },
      ],
    },
    {
      id: 'riverside-promenade',
      name: 'Riverside Promenade',
      category: 'leisure',
      description: 'A riverside walk and cycle path with cafés, lawns and sunset views over the water.',
      distance: '1.5 km',
      travelTime: '18 min walk',
      x: 0.26,
      y: 0.783,
      route: [
        { x: 0.52, y: 0.617 },
        { x: 0.52, y: 0.7 },
        { x: 0.31, y: 0.7 },
        { x: 0.31, y: 0.781 },
      ],
    },
  ],
};
