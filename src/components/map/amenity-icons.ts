import type { LucideIcon } from 'lucide-react';
import { GraduationCap, HeartPulse, Landmark, ShoppingBag, TrainFront, Trees } from 'lucide-react';
import { AmenityCategoryId } from '@/types/amenity';

export const CATEGORY_ICONS: Record<AmenityCategoryId, LucideIcon> = {
  landmark: Landmark,
  education: GraduationCap,
  health: HeartPulse,
  shopping: ShoppingBag,
  transport: TrainFront,
  leisure: Trees,
};
