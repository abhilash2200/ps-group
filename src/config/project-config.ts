import { PanoramaTiers, ProjectConfig, TimeOfDay } from '@/types/project';
import manifest from '@/config/panorama-manifest.json';

/** Image tiers for a floor, from the manifest written by `npm run panoramas`. */
function floorImages(floorId: string): Record<TimeOfDay, PanoramaTiers> {
  const images = (manifest as Record<string, Partial<Record<TimeOfDay, PanoramaTiers>>>)[floorId];
  if (!images?.day || !images.sunset || !images.night) {
    throw new Error(`Missing panoramas for ${floorId}: add raw-panoramas/${floorId}/{day,sunset,night}.png and run \`npm run panoramas\``);
  }
  return { day: images.day, sunset: images.sunset, night: images.night };
}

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
      hotspots: [],
    },
    {
      id: "floor-20",
      label: "Floor 20",
      floorNumber: 20,
      elevation: "75m / 246 ft",
      subtitle: "Mid-Rise Skyline & Urban Canopy",
      images: floorImages("floor-20"),
      hotspots: [
        {
          id: "hs-marina",
          name: "Science City",
          category: "Harbor",
          description:
            "A vibrant waterfront promenade lined with Michelin-starred dining, private marina berths, and lush palms.",
          distance: "420 meters",
          yaw: -47.3,
          pitch: -2.6,
        },
        {
          id: "hs-financial",
          name: "Hotel ITC",
          category: "Landmark",
          description:
            "The glistening high-density skyline of international banks, modern glass towers, and cultural plazas.",
          distance: "1.2 km",
          yaw: -123.4,
          pitch: 8,
        },
        {
          id: "hs-arts",
          name: "Science City Lake",
          category: "Culture",
          description:
            "An award-winning sculptured glass auditorium hosting world-class philharmonics and opera performances.",
          distance: "900 meters",
          yaw: 15,
          pitch: -10,
        },
        {
          id: "hs-bridge",
          name: "Grand Harbor Suspension Bridge",
          category: "Landmark",
          description:
            "The city's historic architectural suspension span connecting the financial center to the coastal headlands.",
          distance: "1.8 km",
          yaw: 110,
          pitch: 0,
        },
      ],
    },
    {
      id: "floor-40",
      label: "Floor 40",
      floorNumber: 40,
      elevation: "150m / 492 ft",
      subtitle: "Penthouse Horizon Deck (Infinity 360°)",
      images: floorImages("floor-40"),
      hotspots: [
        {
          id: "hs-financial",
          name: "International Financial District",
          category: "Landmark",
          description:
            "Look down upon the metropolitan core, seeing the architectural crowns of surrounding skyscrapers.",
          distance: "1.2 km",
          yaw: -85,
          pitch: -8,
        },
        {
          id: "hs-mountain",
          name: "Crescent Mountain Ridge",
          category: "Nature",
          description:
            "Majestic peaks framing the western horizon, catching radiant sunset colors each evening.",
          distance: "14 km",
          yaw: -140,
          pitch: 5,
        },
        {
          id: "hs-bridge",
          name: "Grand Harbor Suspension Bridge",
          category: "Landmark",
          description:
            "The city's historic architectural suspension span connecting the financial center to the coastal headlands.",
          distance: "1.8 km",
          yaw: 110,
          pitch: -6,
        },
        {
          id: "hs-bay-islands",
          name: "Archipelago Bay Islands",
          category: "Harbor",
          description:
            "Pristine coastal islands and protected marine sanctuaries visible across the expansive outer harbor.",
          distance: "8.5 km",
          yaw: 155,
          pitch: -1,
        },
        {
          id: "hs-ocean-channel",
          name: "Deep Sea Shipping Channel & Horizon",
          category: "Harbor",
          description:
            "The endless oceanic horizon where luxury cruisers and commercial vessels trace the golden waterway.",
          distance: "22 km",
          yaw: 70,
          pitch: 0,
        },
      ],
    },
  ],
};
