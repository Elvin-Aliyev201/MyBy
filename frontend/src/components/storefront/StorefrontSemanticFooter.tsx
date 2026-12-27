import { useState, type CSSProperties, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  Clock,
  CreditCard,
  Mail,
  MessageCircle,
  Phone,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { ZoneBackgroundMedia } from '@/components/storefront/ZoneBackgroundMedia';
import { DynamicDividerSvg } from '@/lib/dividerCatalog';
import { resolveZoneStyleVars } from '@/lib/themeVars';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { StorefrontNavItems } from '@/components/storefront/StorefrontNavItems';
import { identityTranslate, type DynamicTranslateFn } from '@/hooks/useDynamicTranslations';
import type {
  FooterLayoutArchetype,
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
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterState, setNewsletterState] = useState<'idle' | 'error' | 'subscribed'>('idle');

  const footerArch: FooterLayoutArchetype = footer.layoutVariant ?? 'multi_column_retail';
  const enabledBlocks = footer.blocks.filter(
    (block) => block.enabled && (block.visibleDesktop || block.visibleMobile),
  );
  const footerNavs = (navigation ?? []).filter(
    (n) => n.enabled && (n.placementSlot as string) === 'footer',
  );
  const colsDesktop = Math.min(4, Math.max(1, footer.columnsDesktop || enabledBlocks.length || 1));
  const aboutBlock = enabledBlocks.find((b) => b.type === 'brand_about_column');
  const tagline = aboutBlock?.bodyText?.trim()
    ? trDyn(aboutBlock.bodyText)
    : aboutBlock?.subtitle?.trim()
      ? trDyn(aboutBlock.subtitle)
      : tr(
          locale,
          'Keyfiyyətli məhsullar, şəffaf qiymətlər və sürətli müştəri dəstəyi.',
          'Curated catalog, transparent pricing, and reliable delivery.',
          'Отобранные товары, прозрачные цены и надёжная доставка.',
        );

  const copyrightLabel = footer.copyrightText?.trim()
    ? trDyn(footer.copyrightText)
    : `© ${new Date().getFullYear()} ${storeTitle}`;

  function handleNewsletterSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const trimmed = newsletterEmail.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setNewsletterState('error');
      return;
    }
    setNewsletterState('subscribed');
    setNewsletterEmail('');
  }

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
                <StorefrontNavItems
                  slug={slug}
                  items={footerNavs.map((item) => ({ ...item, label: trDyn(item.label) }))}
                  className="sf-footer-link"
                  asListItems
                />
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

  const footerStyle = {
    width: '100%',
    ...(footer.maxWidthPx ? { '--sf-footer-max-width': `${footer.maxWidthPx}px` } : {}),
    ...(footer.paddingY ? { '--sf-footer-py': `${footer.paddingY}px` } : {}),
    ...(resolveZoneStyleVars(footer) ?? {}),
  } as CSSProperties;

  const topDividerNode =
    footer.dividerTop && footer.dividerTop !== 'none' ? (
      <DynamicDividerSvg
        dividerId={footer.dividerTop}
        color={footer.dividerColor}
        heightPx={footer.dividerHeightPx}
        position="top"
      />
    ) : null;

  const hasBgMedia = Boolean(
    footer.backgroundImageUrl?.trim() || footer.backgroundVideoUrl?.trim(),
  );

  const rootClassName = cn(
    'sf-footer-wrap',
    `sf-footer-wrap--${footer.tone}`,
    hasBgMedia && 'sf-zone-has-media',
  );

  const bgMediaNode = (
    <ZoneBackgroundMedia
      imageUrl={footer.backgroundImageUrl}
      videoUrl={footer.backgroundVideoUrl}
      overlayOpacity={footer.backgroundOverlayOpacity}
    />
  );

  if (footerArch === 'minimal_editorial') {
    const hasQuickContact = Boolean(
      support?.supportEmail || support?.supportPhone || support?.whatsAppPhone,
    );
    return (
      <footer
        className={rootClassName}
        data-sf-footer-arch={footerArch}
        style={footerStyle}
      >
        {topDividerNode}
        {bgMediaNode}
        <div className="sf-footer-editorial">
          <div className="sf-footer-editorial__brand">
            <span className="sf-footer-editorial__wordmark">{storeTitle}</span>
            <p className="sf-footer-editorial__tagline">{tagline}</p>
          </div>

          <nav
            className="sf-footer-editorial__nav"
            aria-label={tr(locale, 'Alt naviqasiya', 'Footer navigation', 'Навигация в подвале')}
          >
            {slug ? (
              <>
                <Link to={`/s/${slug}`} className="sf-footer-editorial__link">
                  {t.storefront.catalog}
                </Link>
                <Link to={`/s/${slug}/track`} className="sf-footer-editorial__link">
                  {t.storefront.trackOrder}
                </Link>
              </>
            ) : null}
            <Link to="/about" className="sf-footer-editorial__link">
              {t.help.aboutLinkLabel}
            </Link>
            {slug && footerNavs.length > 0 ? (
              <StorefrontNavItems
                slug={slug}
                items={footerNavs.map((item) => ({ ...item, label: trDyn(item.label) }))}
                className="sf-footer-editorial__link"
              />
            ) : null}
          </nav>

          <div className="sf-footer-editorial__rule" aria-hidden="true" />

          <div className="sf-footer-editorial__bottom">
            <span className="sf-footer-editorial__copy">{copyrightLabel}</span>
            {hasQuickContact ? (
              <div className="sf-footer-editorial__meta">
                {support?.supportEmail ? (
                  <a
                    href={`mailto:${support.supportEmail}`}
                    className="sf-footer-editorial__icon-link"
                    aria-label={support.supportEmail}
                  >
                    <Mail size={14} aria-hidden="true" />
                    <span>{support.supportEmail}</span>
                  </a>
                ) : null}
                {support?.supportPhone ? (
                  <a
                    href={`tel:${support.supportPhone}`}
                    className="sf-footer-editorial__icon-link"
                    aria-label={support.supportPhone}
                  >
                    <Phone size={14} aria-hidden="true" />
                    <span>{support.supportPhone}</span>
                  </a>
                ) : null}
                {support?.whatsAppPhone ? (
                  <span className="sf-footer-editorial__icon-link">
                    <MessageCircle size={14} aria-hidden="true" />
                    <span>{support.whatsAppPhone}</span>
                  </span>
                ) : null}
              </div>
            ) : null}
            {footer.showPoweredBy ? (
              <span className="sf-footer-editorial__powered">HPS</span>
            ) : null}
          </div>
        </div>
      </footer>
    );
  }

  if (footerArch === 'newsletter_split') {
    const rightBlocks = enabledBlocks.filter((b) => b.type !== 'brand_about_column');
    const rightGridCols = Math.min(3, Math.max(1, rightBlocks.length || 2));

    return (
      <footer
        className={rootClassName}
        data-sf-footer-arch={footerArch}
        style={footerStyle}
      >
        {topDividerNode}
        {bgMediaNode}
        <div className="sf-footer-split">
          <div className="sf-footer-split__cta">
            <span className="sf-footer-split__eyebrow">{storeTitle}</span>
            <h3 className="sf-footer-split__heading">
              {tr(
                locale,
                'Yeniliklərdən ilk siz xəbərdar olun',
                'Stay in the loop',
                'Будьте в курсе новинок',
              )}
            </h3>
            <p className="sf-footer-split__copy">
              {tr(
                locale,
                'Yeni kolleksiyalar, xüsusi təkliflər və mövsümi endirimlər birbaşa e-poçtunuza.',
                'Early access to new arrivals, curated picks, and seasonal offers delivered to your inbox.',
                'Ранний доступ к новинкам, подборкам и сезонным предложениям прямо на вашу почту.',
              )}
            </p>
            <form
              className="sf-footer-split__form"
              onSubmit={handleNewsletterSubmit}
              noValidate
            >
              <label className="sf-sr-only" htmlFor={`sf-nl-email-${slug ?? 'store'}`}>
                {tr(locale, 'E-poçt ünvanı', 'Email address', 'Электронная почта')}
              </label>
              <input
                id={`sf-nl-email-${slug ?? 'store'}`}
                type="email"
                className="sf-footer-split__input"
                value={newsletterEmail}
                onChange={(e) => {
                  setNewsletterEmail(e.target.value);
                  if (newsletterState !== 'idle') setNewsletterState('idle');
                }}
                placeholder={tr(
                  locale,
                  'E-poçt ünvanınız',
                  'Enter your email',
                  'Введите ваш e-mail',
                )}
              />
              <button type="submit" className="sf-footer-split__submit">
                {newsletterState === 'subscribed' ? (
                  <>
                    <Check size={15} aria-hidden="true" />
                    <span>{tr(locale, 'Abunə olundu', 'Subscribed', 'Вы подписаны')}</span>
                  </>
                ) : (
                  <>
                    <span>{tr(locale, 'Abunə ol', 'Subscribe', 'Подписаться')}</span>
                    <ArrowRight size={15} aria-hidden="true" />
                  </>
                )}
              </button>
            </form>
            {newsletterState === 'error' ? (
              <p className="sf-footer-split__feedback is-error" role="alert">
                {tr(
                  locale,
                  'Zəhmət olmasa düzgün e-poçt ünvanı daxil edin.',
                  'Please enter a valid email address.',
                  'Пожалуйста, введите корректный e-mail.',
                )}
              </p>
            ) : newsletterState === 'subscribed' ? (
              <p className="sf-footer-split__feedback is-success" role="status">
                {tr(
                  locale,
                  'Təşəkkür edirik! Abunəliyiniz qeydə alındı.',
                  'Thanks for subscribing! Watch your inbox for updates.',
                  'Спасибо! Ваша подписка успешно оформлена.',
                )}
              </p>
            ) : (
              <p className="sf-footer-split__hint">
                {tr(
                  locale,
                  'Spam yoxdur. İstənilən vaxt çıxa bilərsiniz.',
                  'No spam. Unsubscribe anytime.',
                  'Без спама. Отписаться можно в любой момент.',
                )}
              </p>
            )}
          </div>

          <div
            className="sf-footer-split__columns"
            style={{ '--sf-footer-split-cols': rightGridCols } as CSSProperties}
          >
            {(rightBlocks.length > 0 ? rightBlocks : enabledBlocks).map((block) =>
              renderFooterColumn(block),
            )}
          </div>
        </div>

        <div className="sf-footer">
          <span>{copyrightLabel}</span>
          {footer.showPoweredBy ? <span>HPS</span> : null}
        </div>
      </footer>
    );
  }

  return (
    <footer
      className={rootClassName}
      data-sf-footer-arch={footerArch}
      style={footerStyle}
    >
      {topDividerNode}
      {bgMediaNode}
      {enabledBlocks.length > 0 ? (
        <div
          className="sf-footer-grid"
          style={{ '--sf-footer-cols': colsDesktop } as CSSProperties}
        >
          {enabledBlocks.map((block) => renderFooterColumn(block))}
        </div>
      ) : null}

      <div className="sf-footer">
        <span>{copyrightLabel}</span>
        {footer.showPoweredBy ? <span>HPS</span> : null}
      </div>
    </footer>
  );
}
