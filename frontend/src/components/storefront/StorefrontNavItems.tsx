import { Link } from 'react-router-dom';
import type { NavigationItemConfig } from '@/types/api';

interface StorefrontNavItemsProps {
  slug: string;
  items: NavigationItemConfig[];
  className?: string;
}

export function StorefrontNavItems({
  slug,
  items,
  className = 'font-label text-[13px] font-medium text-on-surface-variant hover:text-on-surface transition-colors',
}: StorefrontNavItemsProps) {
  const sorted = [...items]
    .filter((item) => item.enabled)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <>
      {sorted.map((item) => {
        if (item.targetType === 'url') {
          const href = item.targetValue.startsWith('http')
            ? item.targetValue
            : `https://${item.targetValue}`;
          return (
            <a
              key={item.id}
              href={href}
              target="_blank"
              rel="noreferrer"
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
