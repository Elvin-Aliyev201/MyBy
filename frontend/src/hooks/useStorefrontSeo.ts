import { useEffect } from 'react';

export interface StorefrontSeoOptions {
  title?: string;
  description?: string;
  image?: string;
  url?: string;
  type?: 'website' | 'product';
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

const JSON_LD_SELECTOR = 'script[type="application/ld+json"][data-hps-seo="true"]';

function toAbsoluteUrl(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (typeof window === 'undefined') return trimmed;
  try {
    return new URL(trimmed, window.location.origin).href;
  } catch {
    return trimmed;
  }
}

export function useStorefrontSeo({
  title,
  description,
  image,
  url,
  type = 'website',
  jsonLd,
}: StorefrontSeoOptions): void {
  const jsonLdString = jsonLd ? JSON.stringify(jsonLd) : '';

  useEffect(() => {
    const cleanups: Array<() => void> = [];

    const setMeta = (attr: 'name' | 'property', key: string, content: string | undefined) => {
      const selector = `meta[${attr}="${key}"]`;
      const existing = document.querySelector<HTMLMetaElement>(selector);
      if (!content) {
        if (existing) {
          const prev = existing.getAttribute('content');
          existing.remove();
          cleanups.push(() => {
            const restored = document.createElement('meta');
            restored.setAttribute(attr, key);
            if (prev !== null) restored.setAttribute('content', prev);
            document.head.appendChild(restored);
          });
        }
        return;
      }

      if (existing) {
        const prev = existing.getAttribute('content');
        existing.setAttribute('content', content);
        cleanups.push(() => {
          if (prev !== null) {
            existing.setAttribute('content', prev);
          } else {
            existing.removeAttribute('content');
          }
        });
      } else {
        const el = document.createElement('meta');
        el.setAttribute(attr, key);
        el.setAttribute('content', content);
        document.head.appendChild(el);
        cleanups.push(() => el.remove());
      }
    };

    const setCanonical = (href: string | undefined) => {
      const selector = 'link[rel="canonical"]';
      const existing = document.querySelector<HTMLLinkElement>(selector);
      if (!href) return;

      if (existing) {
        const prev = existing.getAttribute('href');
        existing.setAttribute('href', href);
        cleanups.push(() => {
          if (prev !== null) {
            existing.setAttribute('href', prev);
          } else {
            existing.removeAttribute('href');
          }
        });
      } else {
        const el = document.createElement('link');
        el.rel = 'canonical';
        el.href = href;
        document.head.appendChild(el);
        cleanups.push(() => el.remove());
      }
    };

    const trimmedTitle = title?.trim();
    if (trimmedTitle) {
      const prevTitle = document.title;
      document.title = trimmedTitle;
      cleanups.push(() => {
        document.title = prevTitle;
      });
    }

    const trimmedDescription = description?.trim();
    const resolvedImage = toAbsoluteUrl(image);
    const resolvedUrl = toAbsoluteUrl(
      url ?? (typeof window !== 'undefined' ? window.location.href : undefined),
    );

    setMeta('name', 'description', trimmedDescription);
    setMeta('property', 'og:title', trimmedTitle);
    setMeta('property', 'og:description', trimmedDescription);
    setMeta('property', 'og:image', resolvedImage);
    setMeta('property', 'og:type', type);
    setMeta('property', 'og:url', resolvedUrl);
    setMeta('name', 'twitter:card', resolvedImage ? 'summary_large_image' : 'summary');
    setCanonical(resolvedUrl);

    if (jsonLdString) {
      const existingScript = document.querySelector<HTMLScriptElement>(JSON_LD_SELECTOR);
      const script = existingScript ?? document.createElement('script');
      script.type = 'application/ld+json';
      script.setAttribute('data-hps-seo', 'true');
      script.textContent = jsonLdString;
      if (!existingScript) {
        document.head.appendChild(script);
      }
      cleanups.push(() => {
        script.remove();
      });
    } else {
      const existingScript = document.querySelector<HTMLScriptElement>(JSON_LD_SELECTOR);
      if (existingScript) {
        existingScript.remove();
      }
    }

    return () => {
      for (let i = cleanups.length - 1; i >= 0; i -= 1) {
        cleanups[i]();
      }
    };
  }, [title, description, image, url, type, jsonLdString]);
}
