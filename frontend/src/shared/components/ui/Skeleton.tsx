import { cn } from '../../utils/cn';

export interface SkeletonProps {
  className?: string;
}

/**
 * Placeholder visual de carregamento. Respeita `prefers-reduced-motion` via global.css.
 */
export function Skeleton({ className }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      className={cn('skeleton-pulse rounded-[var(--radius-control)]', className)}
    />
  );
}
