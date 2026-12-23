import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { resolveMediaUrl } from '@/lib/format';
import { sanitizeHref } from '@/lib/safeUrl';
import type { NavigationItemConfig } from '@/types/api';

interface StorefrontBrandMarkProps {
  name: string;
  logoUrl?: string | null;
}

export function StorefrontBrandMark({ name, logoUrl }: StorefrontBrandMarkProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [logoUrl]);

  const resolved = logoUrl ? resolveMediaUrl(logoUrl) : '';
  const initial = name.trim().charAt(0).toUpperCase() || 'M';

  if (resolved && !imgError) {
    return (
      <img
        src={resolved}
        alt={name}
        className="sf-mark sf-mark--img"
        onError={() => setImgError(true)}
      />
    );
  }

  return (
    <span className="sf-mark" aria-hidden="true">
      {initial}
    </span>
  );
}

interface StorefrontNavItemsProps {
  slug: string;
  items: NavigationItemConfig[];
  className?: string;
  asListItems?: boolean;
}

export function StorefrontNavItems({
  slug,
  items,
  className = 'inline-flex items-center text-[13px] font-medium text-[var(--sf-text-muted,var(--text-2))] hover:text-[var(--sf-primary,var(--sf-text,var(--text)))] transition-colors',
  asListItems = false,
}: StorefrontNavItemsProps) {
  const sorted = [...items]
    .filter((item) => item.enabled)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <>
      {sorted.map((item) => {
        let node: React.ReactNode = null;
        if (item.targetType === 'url') {
          const trimmed = item.targetValue.trim();
          const safeHref =
            sanitizeHref(trimmed) ??
            (!trimmed.includes(':') && !trimmed.startsWith('/')
              ? sanitizeHref(`https://${trimmed}`)
              : null);
          if (!safeHref) return null;
          node = (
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
        } else {
          let to = `/s/${slug}`;
          if (item.targetType === 'track_order') {
            to = `/s/${slug}/track`;
          } else if (item.targetType === 'page') {
            to = `/s/${slug}/page/${encodeURIComponent(item.targetValue || item.id)}`;
          } else if (item.targetType === 'category' && item.targetValue) {
            to = `/s/${slug}?category=${encodeURIComponent(item.targetValue)}`;
          }

          node = (
            <Link key={item.id} to={to} className={className}>
              {item.label}
            </Link>
          );
        }

        if (asListItems) {
          return <li key={item.id}>{node}</li>;
        }

        return node;
      })}
    </>
  );
}
