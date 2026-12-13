import { cn } from '@/lib/cn';
import { HpsLogo } from '@/components/brand/HpsLogo';

export interface LogoProps {
  tone?: 'light' | 'dark';
  size?: number;
  tagline?: boolean;
  intro?: boolean;
}

export function Logo({ tone = 'light', size = 34, tagline, intro }: LogoProps) {
  return (
    <span className={cn('logo', `logo--${tone}`)}>
      <HpsLogo size={size} tagline={tagline} intro={intro} />
    </span>
  );
}
