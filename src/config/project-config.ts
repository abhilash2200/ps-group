import { ProjectConfig } from '@/types/project';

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
      id: "floor-20",
      label: "Floor 20",
      floorNumber: 20,
      elevation: "75m / 246 ft",
      subtitle: "Mid-Rise Skyline & Urban Canopy",
      views: {
        day: "/panoramas/floor-20/day.webp",
        sunset: "/panoramas/floor-20/evening.webp",
        night: "/panoramas/floor-20/night.webp",
      },
      previews: {
        day: "/panoramas/floor-20/day-preview.webp",
        sunset: "/panoramas/floor-20/evening-preview.webp",
        night: "/panoramas/floor-20/night-preview.webp",
      },
      hotspots: [
        {
          id: "hs-marina",
          name: "Marina Promenade & Yacht Club",
          category: "Harbor",
          description:
            "A vibrant waterfront promenade lined with Michelin-starred dining, private marina berths, and lush palms.",
          distance: "420 meters",
          yaw: -35,
          pitch: -14,
        },
        {
          id: "hs-financial",
          name: "International Financial District",
          category: "Landmark",
          description:
            "The glistening high-density skyline of international banks, modern glass towers, and cultural plazas.",
          distance: "1.2 km",
          yaw: -85,
          pitch: 5,
        },
        {
          id: "hs-arts",
          name: "National Centre for Performing Arts",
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
      views: {
        day: "/panoramas/floor-40/day.webp",
        sunset: "/panoramas/floor-40/evening.webp",
        night: "/panoramas/floor-40/night.webp",
      },
      previews: {
        day: "/panoramas/floor-40/day-preview.webp",
        sunset: "/panoramas/floor-40/evening-preview.webp",
        night: "/panoramas/floor-40/night-preview.webp",
      },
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
