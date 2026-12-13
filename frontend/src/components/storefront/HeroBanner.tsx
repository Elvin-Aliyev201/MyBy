import type { Hero } from '@/types/catalog';
import { ProductVisual } from './ProductVisual';

export function HeroBanner({ hero, onCta }: { hero: Hero; onCta: () => void }) {
  return (
    <section className="sf-hero" aria-labelledby="sf-hero-title">
      <div className="sf-hero__copy">
        <h1 id="sf-hero-title" className="sf-hero__title">{hero.title}</h1>
        <p className="sf-hero__text">{hero.subtitle}</p>
        <button type="button" className="sf-btn sf-btn--primary sf-btn--lg" onClick={onCta}>
          {hero.cta}
        </button>
      </div>
      <div className="sf-hero__art" aria-hidden>
        {hero.visuals.slice(0, 4).map((visual, index) => (
          <div key={`${visual}-${index}`} className={`sf-hero__tile sf-hero__tile--${index + 1}`}>
            <ProductVisual visual={visual} alt="" size="tile" />
          </div>
        ))}
      </div>
    </section>
  );
}
