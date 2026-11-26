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
  defaultFloorId: "floor-30",
  defaultTimeOfDay: "day",
  floors: [
    {
      id: "floor-10",
      label: "Floor 10",
      floorNumber: 10,
      elevation: "38m / 125 ft",
      subtitle: "Canopy & Waterfront Promenade Vista",
      views: {
        day: "/panoramas/floor-10/day.svg",
        sunset: "/panoramas/floor-10/sunset.svg",
        night: "/panoramas/floor-10/night.svg",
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
          pitch: -8,
        },
        {
          id: "hs-botanical",
          name: "Central Botanical Gardens",
          category: "Nature",
          description:
            "Over 40 hectares of urban green canopy, heritage glasshouses, and tranquil walking trails directly opposite the residences.",
          distance: "650 meters",
          yaw: 42,
          pitch: -6,
        },
        {
          id: "hs-bridge",
          name: "Grand Harbor Suspension Bridge",
          category: "Landmark",
          description:
            "The city's historic architectural suspension span connecting the financial center to the coastal headlands.",
          distance: "1.8 km",
          yaw: 110,
          pitch: 2,
        },
      ],
    },
    {
      id: "floor-20",
      label: "Floor 20",
      floorNumber: 20,
      elevation: "75m / 246 ft",
      subtitle: "Mid-Rise Skyline & Urban Canopy",
      views: {
        day: "/panoramas/floor-20/day.svg",
        sunset: "/panoramas/floor-20/sunset.svg",
        night: "/panoramas/floor-20/night.svg",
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
      id: "floor-30",
      label: "Floor 30",
      floorNumber: 30,
      elevation: "112m / 367 ft",
      subtitle: "High-Altitude Panoramic Bay Vista",
      views: {
        day: "/panoramas/floor-30/day.webp",
        sunset: "/panoramas/floor-30/sunset.svg",
        night: "/panoramas/floor-30/night.svg",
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
          pitch: -20,
        },
        {
          id: "hs-financial",
          name: "International Financial District",
          category: "Landmark",
          description:
            "The glistening high-density skyline of international banks, modern glass towers, and cultural plazas.",
          distance: "1.2 km",
          yaw: -85,
          pitch: 0,
        },
        {
          id: "hs-mountain",
          name: "Crescent Mountain Ridge",
          category: "Nature",
          description:
            "Majestic peaks framing the western horizon, catching radiant sunset colors each evening.",
          distance: "14 km",
          yaw: -140,
          pitch: 8,
        },
        {
          id: "hs-bridge",
          name: "Grand Harbor Suspension Bridge",
          category: "Landmark",
          description:
            "The city's historic architectural suspension span connecting the financial center to the coastal headlands.",
          distance: "1.8 km",
          yaw: 110,
          pitch: -3,
        },
        {
          id: "hs-bay-islands",
          name: "Archipelago Bay Islands",
          category: "Harbor",
          description:
            "Pristine coastal islands and protected marine sanctuaries visible across the expansive outer harbor.",
          distance: "8.5 km",
          yaw: 155,
          pitch: 2,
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
        day: "/panoramas/floor-40/day.svg",
        sunset: "/panoramas/floor-40/sunset.svg",
        night: "/panoramas/floor-40/night.svg",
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
