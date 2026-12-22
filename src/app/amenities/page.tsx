import { Suspense } from 'react';
import type { Metadata } from 'next';
import { TourExperience } from '@/components/tour/TourExperience';

export const metadata: Metadata = {
  title: 'Amenities 360° Walkthrough',
  description:
    'Explore the ODESSEY podium and eight amenities in 360°, from the Reading Retreat to the Lap Pool.',
};

export default function AmenitiesPage() {
  return (
    <Suspense fallback={<div className="h-dvh bg-[#EFECE6]" />}>
      <TourExperience />
    </Suspense>
  );
}
