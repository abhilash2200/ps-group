import type { Metadata } from 'next';
import { PanoramaExperience } from '@/components/panorama/PanoramaExperience';

export const metadata: Metadata = {
  title: 'Interactive 360° View',
  description:
    'Explore the 360° view from every floor of a PS Group development, by day, at sunset and at night, with nearby landmarks marked.',
};

export default function PanoramaPage() {
  return <PanoramaExperience />;
}
