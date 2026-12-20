import type { Metadata } from 'next';
import { TourExperience } from '@/components/tour/TourExperience';

export const metadata: Metadata = {
  title: 'Amenities 360° Walkthrough',
  description:
    'Walk through the amenities of a PS Group development in 360°: lobby, clubhouse, gym, pool, play area, café, court and sky deck.',
};

export default function AmenitiesPage() {
  return <TourExperience />;
}
