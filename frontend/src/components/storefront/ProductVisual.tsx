import {
  Armchair,
  Droplet,
  Footprints,
  Glasses,
  Headphones,
  Lamp,
  Laptop,
  Monitor,
  Mouse,
  Scissors,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sofa,
  Sparkles,
  SprayCan,
  Watch,
  type LucideIcon,
} from 'lucide-react';
import type { ProductVisual as VisualKey } from '@/types/catalog';
import { cn } from '@/lib/cn';

const ICONS: Record<VisualKey, LucideIcon> = {
  laptop: Laptop,
  headphones: Headphones,
  monitor: Monitor,
  smartphone: Smartphone,
  glasses: Glasses,
  mouse: Mouse,
  watch: Watch,
  shirt: Shirt,
  bag: ShoppingBag,
  shoe: Footprints,
  bottle: SprayCan,
  droplet: Droplet,
  sparkles: Sparkles,
  scissors: Scissors,
  sofa: Sofa,
  lamp: Lamp,
  armchair: Armchair,
};

interface ProductVisualProps {
  visual: VisualKey;
  imageUrl?: string;
  alt: string;
  className?: string;
  size?: 'card' | 'tile';
  imageFit?: 'contain' | 'cover';
}

export function ProductVisual({
  visual,
  imageUrl,
  alt,
  className,
  size = 'card',
  imageFit = 'cover',
}: ProductVisualProps) {
  if (imageUrl) {
    return (
      <img
        src={imageUrl}
        alt={alt}
        loading="lazy"
        className={cn(
          'sf-visual',
          'sf-visual--image',
          imageFit === 'contain' && 'sf-visual--contain',
          className,
        )}
      />
    );
  }
  const Icon = ICONS[visual];
  return (
    <div className={cn('sf-visual', `sf-visual--${size}`, className)} role="img" aria-label={alt}>
      <Icon className="sf-visual__icon" strokeWidth={1.25} aria-hidden />
    </div>
  );
}
