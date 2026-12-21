import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { Clock, CreditCard, Mail, MessageCircle, Phone, ShieldCheck, Truck } from 'lucide-react';
import { cn } from '@/lib/cn';
import { ZoneBackgroundMedia } from '@/components/storefront/ZoneBackgroundMedia';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { StorefrontNavItems } from '@/components/storefront/StorefrontNavItems';
import { identityTranslate, type DynamicTranslateFn } from '@/hooks/useDynamicTranslations';
import type {
  FooterZoneConfig,
  NavigationItemConfig,
  SemanticBlockConfig,
  SupportConfig,
} from '@/types/api';

interface StorefrontSemanticFooterProps {
  slug?: string;
  storeTitle: string;
  footer: FooterZoneConfig;
  navigation?: NavigationItemConfig[] | null;
  support?: SupportConfig | null;
  tr?: DynamicTranslateFn;
}

function visibilityClass(block: SemanticBlockConfig): string {
  return cn(
    !block.visibleDesktop && 'sf-hide-desktop',
    !block.visibleMobile && 'sf-hide-mobile',
  );
}

export function StorefrontSemanticFooter({
  slug,
  storeTitle,
  footer,
  navigation,
  support,
  tr: trDyn = identityTranslate,
}: StorefrontSemanticFooterProps) {
  const { t, locale } = useTranslation();

  const enabledBlocks = footer.blocks.filter(
    (block) => block.enabled && (block.visibleDesktop || block.visibleMobile),
  );
  const footerNavs = (navigation ?? []).filter(
    (n) => n.enabled && (n.placementSlot as string) === 'footer',
  );
  const colsDesktop = Math.min(4, Math.max(1, footer.columnsDesktop || enabledBlocks.length || 1));

  function renderFooterColumn(block: SemanticBlockConfig) {
    const vis = visibilityClass(block);

    switch (block.type) {
      case 'brand_about_column':
        return (
          <div key={block.id} className={cn('sf-footer-col', vis)}>
            <h3 className="sf-footer-col__title">
              {block.title?.trim() ? trDyn(block.title) : storeTitle}
            </h3>
            {block.subtitle?.trim() ? (
              <p className="sf-footer-col__subtitle">{trDyn(block.subtitle)}</p>
            ) : null}
            <p className="sf-footer-col__body">
              {block.bodyText?.trim()
                ? trDyn(block.bodyText)
                : tr(
                    locale,
                    'Keyfiyyətli məhsullar, şəffaf qiymətlər və sürətli müştəri dəstəyi.',
                    'Curated catalog, transparent pricing, and reliable delivery.',
                    'Отобранные товары, прозрачные цены и надёжная доставка.',
                  )}
            </p>
          </div>
        );

      case 'footer_nav_column':
        return (
          <div key={block.id} className={cn('sf-footer-col', vis)}>
            <h3 className="sf-footer-col__title">
              {block.title?.trim()
                ? trDyn(block.title)
                : tr(locale, 'Faydalı Keçidlər', 'Quick Links', 'Полезные ссылки')}
            </h3>
            <ul className="sf-footer-links">
              {slug ? (
                <>
                  <li>
                    <Link to={`/s/${slug}`} className="sf-footer-link">
                      {t.storefront.catalog}
                    </Link>
                  </li>
                  <li>
                    <Link to={`/s/${slug}/track`} className="sf-footer-link">
                      {t.storefront.trackOrder}
                    </Link>
                  </li>
                </>
              ) : null}
              <li>
                <Link to="/about" className="sf-footer-link">
                  {t.help.aboutLinkLabel}
                </Link>
              </li>
              {slug && footerNavs.length > 0 ? (
                <li className="sf-footer-links__custom">
                  <StorefrontNavItems
                    slug={slug}
                    items={footerNavs.map((item) => ({ ...item, label: trDyn(item.label) }))}
                    className="sf-footer-link"
                  />
                </li>
              ) : null}
            </ul>
          </div>
        );

      case 'contact_hours_column': {
        const hasSupportData = Boolean(
          support?.supportPhone ||
            support?.whatsAppPhone ||
            support?.supportEmail ||
            support?.workingHours,
        );
        return (
          <div key={block.id} className={cn('sf-footer-col', vis)}>
            <h3 className="sf-footer-col__title">
              {block.title?.trim()
                ? trDyn(block.title)
                : tr(locale, 'Əlaqə və Dəstək', 'Contact & Hours', 'Контакты и график')}
            </h3>
            {hasSupportData ? (
              <ul className="sf-footer-contact">
                {support?.supportPhone ? (
                  <li>
                    <Phone size={14} aria-hidden="true" />
                    <span>{support.supportPhone}</span>
                  </li>
                ) : null}
                {support?.whatsAppPhone ? (
                  <li>
                    <MessageCircle size={14} aria-hidden="true" />
                    <span>WhatsApp: {support.whatsAppPhone}</span>
                  </li>
                ) : null}
                {support?.supportEmail ? (
                  <li>
                    <Mail size={14} aria-hidden="true" />
                    <span>{support.supportEmail}</span>
                  </li>
                ) : null}
                {support?.workingHours ? (
                  <li>
                    <Clock size={14} aria-hidden="true" />
                    <span>{trDyn(support.workingHours)}</span>
                  </li>
                ) : null}
              </ul>
            ) : (
              <p className="sf-footer-col__body">
                {block.bodyText?.trim()
                  ? trDyn(block.bodyText)
                  : tr(
                      locale,
                      'Müştəri xidməti: Bazar ertəsi – Şənbə, 09:00 – 19:00.',
                      'Support available Monday – Saturday, 09:00 – 19:00.',
                      'Поддержка: понедельник – суббота, 09:00 – 19:00.',
                    )}
              </p>
            )}
          </div>
        );
      }

      case 'payment_badges_column':
        return (
          <div key={block.id} className={cn('sf-footer-col', vis)}>
            <h3 className="sf-footer-col__title">
              {block.title?.trim()
                ? trDyn(block.title)
                : tr(locale, 'Ödəniş və Zəmanət', 'Payment & Trust', 'Оплата и гарантия')}
            </h3>
            {block.bodyText?.trim() ? (
              <p className="sf-footer-col__body">{trDyn(block.bodyText)}</p>
            ) : null}
            <div className="sf-footer-badges">
              <span className="sf-footer-badge">
                <CreditCard size={13} aria-hidden="true" />
                <span>{tr(locale, 'Nağd / Köçürmə', 'Cash / Transfer', 'Наличные / Перевод')}</span>
              </span>
              <span className="sf-footer-badge">
                <Truck size={13} aria-hidden="true" />
                <span>{tr(locale, 'İzlənilən Çatdırılma', 'Tracked Delivery', 'Отслеживаемая доставка')}</span>
              </span>
              <span className="sf-footer-badge">
                <ShieldCheck size={13} aria-hidden="true" />
                <span>{tr(locale, 'Rəsmi Zəmanət', 'Verified Store', 'Официальная гарантия')}</span>
              </span>
            </div>
          </div>
        );

      default:
        return (
          <div key={block.id} className={cn('sf-footer-col', vis)}>
            {block.title ? <h3 className="sf-footer-col__title">{trDyn(block.title)}</h3> : null}
            {block.bodyText ? <p className="sf-footer-col__body">{trDyn(block.bodyText)}</p> : null}
          </div>
        );
    }
  }

  return (
    <footer
      className={cn(
        'sf-footer-wrap',
        `sf-footer-wrap--${footer.tone}`,
        Boolean(footer.backgroundImageUrl?.trim() || footer.backgroundVideoUrl?.trim()) &&
          'sf-zone-has-media',
      )}
      style={{
        width: '100%',
        ...(footer.maxWidthPx ? { '--sf-footer-max-width': `${footer.maxWidthPx}px` } : {}),
        ...(footer.paddingY ? { '--sf-footer-py': `${footer.paddingY}px` } : {}),
      } as CSSProperties}
    >
      <ZoneBackgroundMedia
        imageUrl={footer.backgroundImageUrl}
        videoUrl={footer.backgroundVideoUrl}
        overlayOpacity={footer.backgroundOverlayOpacity}
      />
      {enabledBlocks.length > 0 ? (
        <div
          className="sf-footer-grid"
          style={{ '--sf-footer-cols': colsDesktop } as CSSProperties}
        >
          {enabledBlocks.map((block) => renderFooterColumn(block))}
        </div>
      ) : null}

      <div className="sf-footer">
        <span>
          {footer.copyrightText?.trim()
            ? trDyn(footer.copyrightText)
            : `© ${new Date().getFullYear()} ${storeTitle}`}
        </span>
        {footer.showPoweredBy ? <span>HPS</span> : null}
      </div>
    </footer>
  );
}
