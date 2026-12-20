import type { Metadata } from 'next';
import { HeroVideo } from '@/components/home/HeroVideo';
import { HomeMenu } from '@/components/site/SiteMenu';
import { HOME_VIDEO } from '@/config/site-nav';

export const metadata: Metadata = {
  title: { absolute: 'PS Group | The Aurelia Residences' },
  description:
    'Explore a PS Group development: the 360° view from every floor and the amenities around it on an interactive map.',
};

export default function HomePage() {
  return (
    <main className="relative h-screen h-dvh w-full overflow-hidden select-none">
      <HeroVideo src={HOME_VIDEO.src} poster={HOME_VIDEO.poster} />
      <HomeMenu />
    </main>
  );
}
