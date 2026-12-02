import { Hotspot, PanoramaTiers, ProjectConfig, TimeOfDay } from '@/types/project';
import manifest from '@/config/panorama-manifest.json';

/** Image tiers for a floor, from the manifest written by `npm run panoramas`. */
function floorImages(floorId: string): Record<TimeOfDay, PanoramaTiers> {
  const images = (manifest as Record<string, Partial<Record<TimeOfDay, PanoramaTiers>>>)[floorId];
  if (!images?.day || !images.sunset || !images.night) {
    throw new Error(`Missing panoramas for ${floorId}: add raw-panoramas/${floorId}/{day,sunset,night}.png and run \`npm run panoramas\``);
  }
  return { day: images.day, sunset: images.sunset, night: images.night };
}

/**
 * Landmarks seen from the tower. Every floor looks from the same spot, so the text is
 * shared; only the position (yaw/pitch, read off each image with ?pick) differs.
 * Positions are set per floor AND per view (day / sunset / night), because lower floors
 * see things higher up and each time of day can be shot from a slightly different angle.
 * To add or remove a landmark from one view only, edit just that view's list.
 */
const LANDMARKS = {
  scienceCity: {
    id: "hs-science-city",
    name: "Science City",
    category: "Harbor",
    description:
      "A vibrant waterfront promenade lined with Michelin-starred dining, private marina berths, and lush palms.",
    distance: "420 meters",
  },
  hotelItc: {
    id: "hs-hotel-itc",
    name: "Hotel ITC",
    category: "Landmark",
    description:
      "The glistening high-density skyline of international banks, modern glass towers, and cultural plazas.",
    distance: "1.2 km",
  },
  scienceCityLake: {
    id: "hs-science-city-lake",
    name: "Science City Lake",
    category: "Culture",
    description:
      "An award-winning sculptured glass auditorium hosting world-class philharmonics and opera performances.",
    distance: "900 meters",
  },
} satisfies Record<string, Omit<Hotspot, "yaw" | "pitch">>;

const at = (landmark: Omit<Hotspot, "yaw" | "pitch">, yaw: number, pitch: number): Hotspot => ({
  ...landmark,
  yaw,
  pitch,
});

export const projectConfig: ProjectConfig = {
  projectName: "The Aurelia Residences",
  developer: "Meridian Group Developments",
  tagline: "Panoramic City Living Above the Metropolis",
  location: "Harbor Boulevard & 5th Avenue, Metro Bay",
  description:
    "An iconic architectural landmark offering uninterrupted 360-degree city, mountain and waterfront vistas. Experience the changing horizons across all heights and times of day.",
  specs: {
    totalFloors: 45,
    height: "172 meters (564 ft)",
    architecture: "Studio Foster & Morphosis Urban",
    completionYear: "Q4 2026",
    units: "188 Private Residences & Sky Penthouses",
  },
  defaultFloorId: "floor-20",
  defaultTimeOfDay: "day",
  floors: [
    {
      id: "floor-10",
      label: "Floor 10",
      floorNumber: 10,
      elevation: "38m / 125 ft",
      subtitle: "Low-Rise Streetscape & Greenery",
      images: floorImages("floor-10"),
      hotspots: {
        day: [
          at(LANDMARKS.scienceCity, -49.2, 0.7),
          at(LANDMARKS.hotelItc, -122.3, 9.1),
          at(LANDMARKS.scienceCityLake, 12.2, -6.8),
        ],
        sunset: [
          at(LANDMARKS.scienceCity, -49.2, 0.7),
          at(LANDMARKS.hotelItc, -122.3, 9.1),
          at(LANDMARKS.scienceCityLake, 12.2, -6.8),
        ],
        night: [
          at(LANDMARKS.scienceCity, -44.2, 5.7),
          at(LANDMARKS.hotelItc, -123.3, 13.1),
          at(LANDMARKS.scienceCityLake, 1.4, -3.8),
        ],
      },
    },
    {
      id: "floor-20",
      label: "Floor 20",
      floorNumber: 20,
      elevation: "75m / 246 ft",
      subtitle: "Mid-Rise Skyline & Urban Canopy",
      images: floorImages("floor-20"),
      hotspots: {
        day: [
          at(LANDMARKS.scienceCity, -42.1, -1.6),
          at(LANDMARKS.hotelItc, -123.4, 9.7),
          at(LANDMARKS.scienceCityLake, 15, -10),
        ],
        sunset: [
          at(LANDMARKS.scienceCity, -50.1, -1.6),
          at(LANDMARKS.hotelItc, -127.4, 7.7),
          at(LANDMARKS.scienceCityLake, -1.5, -10),
        ],
        night: [
          at(LANDMARKS.scienceCity, -40.1, -1.6),
          at(LANDMARKS.hotelItc, -123.4, 9.7),
          at(LANDMARKS.scienceCityLake, 15, -10),
        ],
      },
    },
    {
      id: "floor-40",
      label: "Floor 40",
      floorNumber: 40,
      elevation: "150m / 492 ft",
      subtitle: "Penthouse Horizon Deck (Infinity 360°)",
      images: floorImages("floor-40"),
      hotspots: {
        day: [
          at(LANDMARKS.scienceCity, -43.2, -3),
          at(LANDMARKS.hotelItc, -121.1, 6.5),
          at(LANDMARKS.scienceCityLake, 15, -12.1),
        ],
        sunset: [
          at(LANDMARKS.scienceCity, -41.2, -1.5),
          at(LANDMARKS.hotelItc, -121.1, 8.5),
          at(LANDMARKS.scienceCityLake, 5.9, -10.1),
        ],
        night: [
          at(LANDMARKS.scienceCity, -45.2, -3),
          at(LANDMARKS.hotelItc, -123.1, 6.2),
          at(LANDMARKS.scienceCityLake, 2.4, -13.8),
        ],
      },
    },
  ],
};
