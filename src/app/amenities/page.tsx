import type { Metadata } from 'next';
import { AmenitiesExperience } from '@/components/map/AmenitiesExperience';

export const metadata: Metadata = {
  title: 'Amenities Nearby',
  description:
    'An interactive map of the schools, hospitals, shopping, transport and landmarks around a PS Group development, with the way to each.',
};

export default function AmenitiesPage() {
  return <AmenitiesExperience />;
}
