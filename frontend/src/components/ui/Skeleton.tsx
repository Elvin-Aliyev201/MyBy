import type { CSSProperties } from 'react';
import { cn } from '@/lib/cn';

interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  className?: string;
  style?: CSSProperties;
}

export function Skeleton({ width, height = 16, className, style }: SkeletonProps) {
  return (
    <span
      aria-hidden="true"
      className={cn('skeleton', className)}
      style={{ width, height, ...style }}
    />
  );
}
