import { Link } from 'react-router-dom';
import { sanitizeHref } from '@/lib/safeUrl';
import type { NavigationItemConfig } from '@/types/api';

interface StorefrontNavItemsProps {
  slug: string;
  items: NavigationItemConfig[];
  className?: string;
}

export function StorefrontNavItems({
  slug,
  items,
  className = 'inline-flex items-center text-[13px] font-medium text-[var(--sf-text-muted,var(--text-2))] hover:text-[var(--sf-primary,var(--sf-text,var(--text)))] transition-colors',
}: StorefrontNavItemsProps) {
  const sorted = [...items]
    .filter((item) => item.enabled)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <>
      {sorted.map((item) => {
        if (item.targetType === 'url') {
          const trimmed = item.targetValue.trim();
          const safeHref =
            sanitizeHref(trimmed) ??
            (!trimmed.includes(':') && !trimmed.startsWith('/')
              ? sanitizeHref(`https://${trimmed}`)
              : null);
          if (!safeHref) return null;
          return (
            <a
              key={item.id}
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer"
              className={className}
            >
              {item.label}
            </a>
          );
        }

        let to = `/s/${slug}`;
        if (item.targetType === 'track_order') {
          to = `/s/${slug}/track`;
        } else if (item.targetType === 'page') {
          to = `/s/${slug}/page/${encodeURIComponent(item.targetValue || item.id)}`;
        } else if (item.targetType === 'category' && item.targetValue) {
          to = `/s/${slug}?category=${encodeURIComponent(item.targetValue)}`;
        }

        return (
          <Link key={item.id} to={to} className={className}>
            {item.label}
          </Link>
        );
      })}
    </>
  );
}
