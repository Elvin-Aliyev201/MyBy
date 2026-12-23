import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  GripVertical,
  Keyboard,
  Layers,
  LayoutGrid,
  Package,
  PanelBottom,
  PanelLeft,
  PanelTop,
  PlayCircle,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import { useAuthStore } from '@/stores/authStore';
import { useHelpModeStore } from '@/stores/helpModeStore';
import { useLiveTourStore } from '@/stores/liveTourStore';
import { tr, useTranslation } from '@/i18n/useTranslation';
import { Logo } from '@/components/shell/Logo';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { HelpTriggerButton } from '@/components/ui/HelpTriggerButton';
import { LanguageSwitcher } from '@/components/ui/LanguageSwitcher';
import { Panel, PanelSection } from '@/components/ui/Panel';

type SemanticZoneKey = 'header' | 'home' | 'pdp' | 'sidebar' | 'cart_drawer' | 'footer';

interface SemanticZoneItem {
  key: SemanticZoneKey;
  code: string;
  title: { az: string; en: string; ru: string };
  caption: { az: string; en: string; ru: string };
  description: { az: string; en: string; ru: string };
  blocks: { az: string; en: string; ru: string }[];
  icon: typeof PanelTop;
}

const SEMANTIC_ZONES: SemanticZoneItem[] = [
  {
    key: 'header',
    code: 'HEADER_NAV',
    title: { az: 'Header & Nav', en: 'Header & Nav', ru: 'Header и Навигация' },
    caption: {
      az: 'Üst naviqasiya zolağı, axtarış və sürətli keçidlər',
      en: 'Top navigation bar, search, and quick links',
      ru: 'Верхняя панель навигации, поиск и быстрые ссылки',
    },
    description: {
      az: 'Mağazanın loqosu, fərdi menyu linkləri, dil dəyişdirici, canlı axtarış çubuğu və səbət açarı bu zonada yerləşdirilir.',
      en: 'Houses the store logo, custom navigation links, language switcher, live search bar, and shopping cart trigger.',
      ru: 'Содержит логотип магазина, ссылки меню, переключатель языка, строку живого поиска и кнопку корзины.',
    },
    blocks: [
      { az: 'Naviqasiya Linkləri', en: 'Navigation Links', ru: 'Ссылки навигации' },
      { az: 'Canlı Axtarış Çubuğu', en: 'Live Search Bar', ru: 'Живой поиск' },
      { az: 'Kateqoriya Menyu Açarı', en: 'Category Menu Trigger', ru: 'Меню категорий' },
      { az: 'Səbət & Dil Dəyişdirici', en: 'Cart & Language Switcher', ru: 'Корзина и язык' },
    ],
    icon: PanelTop,
  },
  {
    key: 'home',
    code: 'HOME_CANVAS',
    title: { az: 'Ana Səhifə', en: 'Home Page', ru: 'Главная страница' },
    caption: {
      az: 'Hero slaydlar, kateqoriya blokları və əsas məhsul şəbəkəsi',
      en: 'Hero banners, category showcases, and primary product grid',
      ru: 'Hero-баннеры, витрина категорий и основная сетка товаров',
    },
    description: {
      az: 'Müştərini qarşılayan promo slaydlar, seçilmiş kateqoriya kartları, üfüqi filtr zolağı və dinamik sıralanan məhsul şəbəkəsi burada qurulur.',
      en: 'Composes promotional hero sliders, featured category grids, inline sort/filter bars, and the dynamic product catalog grid.',
      ru: 'Формирует промо-слайдеры, карточки категорий, панель быстрой фильтрации и динамическую сетку товаров.',
    },
    blocks: [
      { az: 'Hero Promo Slayder', en: 'Hero Promo Slider', ru: 'Промо-слайдер Hero' },
      { az: 'Kateqoriya Vitrin Bloku', en: 'Category Showcase Grid', ru: 'Сетка категорий' },
      { az: 'Üfüqi Filtr & Sıralama', en: 'Inline Filter & Sort Bar', ru: 'Фильтры и сортировка' },
      { az: 'Məhsul Kartları Şəbəkəsi', en: 'Product Card Grid', ru: 'Сетка карточек товаров' },
    ],
    icon: LayoutGrid,
  },
  {
    key: 'pdp',
    code: 'PRODUCT_PDP',
    title: {
      az: 'Məhsul Səhifəsi (PDP)',
      en: 'Product Page (PDP)',
      ru: 'Страница товара (PDP)',
    },
    caption: {
      az: 'Şəkil qalereyası, dinamik atribut cədvəli və səbətə əlavə bloku',
      en: 'Media gallery, dynamic attribute specs, and add-to-cart actions',
      ru: 'Галерея фото, таблица динамических характеристик и кнопка покупки',
    },
    description: {
      az: 'Yayımlanmış atribut sxeminə uyğun texniki göstəricilər, variant seçiciləri, stok durumu və yüksək keyfiyyətli media qalereyası burada göstərilir.',
      en: 'Renders technical specifications generated from published attributes, variant pickers, live stock status, and media gallery.',
      ru: 'Отображает характеристики из опубликованной схемы атрибутов, выбор вариантов, остаток и медиа-галерею.',
    },
    blocks: [
      { az: 'Media Qalereya & Zoom', en: 'Media Gallery & Zoom', ru: 'Галерея изображений' },
      { az: 'Dinamik Atribut Cədvəli', en: 'Dynamic Specs Table', ru: 'Таблица характеристик' },
      { az: 'Stok & Qiymət Bloku', en: 'Stock & Pricing Block', ru: 'Блок цены и остатка' },
      { az: 'Səbətə Əlavə Düyməsi', en: 'Add-to-Cart Action', ru: 'Кнопка «В корзину»' },
    ],
    icon: Package,
  },
  {
    key: 'sidebar',
    code: 'FACET_SIDEBAR',
    title: { az: 'Yan Panel', en: 'Sidebar', ru: 'Боковая панель' },
    caption: {
      az: 'Fasetli filtrlər, qiymət/aralıq slayderi və atribut siyahıları',
      en: 'Faceted filters, range sliders, and attribute checklists',
      ru: 'Фасетные фильтры, ползунки диапазона и списки атрибутов',
    },
    description: {
      az: 'Dinamik atributlara bağlı range slayderlər, checkbox qrupları, boolean açarları və real-vaxt məhsul sayğacları yan paneldə cəmlənir.',
      en: 'Collects attribute-bound range sliders, multi-select checkboxes, boolean toggles, and live facet product counts.',
      ru: 'Объединяет ползунки диапазона, группы чекбоксов, переключатели и живые счётчики подходящих товаров.',
    },
    blocks: [
      { az: 'Aralıq Slayderi (Range)', en: 'Range Slider Widget', ru: 'Ползунок диапазона' },
      { az: 'Çoxseçimli Filtr (Facet)', en: 'Multi-Select Facet Filter', ru: 'Множественный фильтр' },
      { az: 'Boolean Açar Filtri', en: 'Boolean Toggle Filter', ru: 'Логический переключатель' },
      { az: 'Aktiv Filtrləri Təmizlə', en: 'Clear Active Filters', ru: 'Сброс фильтров' },
    ],
    icon: PanelLeft,
  },
  {
    key: 'cart_drawer',
    code: 'CART_DRAWER',
    title: { az: 'Səbət Drawer', en: 'Cart Drawer', ru: 'Выдвижная корзина' },
    caption: {
      az: 'Sürüşən şüşə səbət paneli, say tənzimləmə və checkout axını',
      en: 'Slide-over frosted cart drawer, quantity controls, and checkout',
      ru: 'Выдвижная панель корзины, изменение количества и оформление',
    },
    description: {
      az: 'Səhifəni tərk etmədən səbətdəki məhsulları redaktə etmək, cəm məbləği görmək və atomik stok yoxlaması ilə sifarişi tamamlamaq üçün istifadə olunur.',
      en: 'Lets shoppers adjust quantities, inspect subtotal snapshots, and trigger atomic stock checkout without leaving the current page.',
      ru: 'Позволяет менять количество товаров, видеть итоговую сумму и переходить к оформлению заказа с атомарной бронью.',
    },
    blocks: [
      { az: 'Səbət Məhsul Siyahısı', en: 'Cart Line Items', ru: 'Список позиций корзины' },
      { az: 'Say Artır/Azalt İdarəsi', en: 'Quantity Stepper Controls', ru: 'Управление количеством' },
      { az: 'X-Cart-Session Cəmi', en: 'Session Subtotal Summary', ru: 'Итог по X-Cart-Session' },
      { az: 'Sürətli Sifariş Düyməsi', en: 'Checkout Action CTA', ru: 'Переход к оформлению' },
    ],
    icon: ShoppingBag,
  },
  {
    key: 'footer',
    code: 'FOOTER_ZONE',
    title: { az: 'Footer', en: 'Footer', ru: 'Футер' },
    caption: {
      az: 'Mağaza məlumatları, hüquqi səhifələr, əlaqə və alt keçidlər',
      en: 'Store summary, policy pages, contact info, and bottom links',
      ru: 'Информация о магазине, правовые страницы, контакты и ссылки',
    },
    description: {
      az: 'Haqqımızda, Çatdırılma, Qaytarılma şərtləri kimi fərdi CMS səhifələrinə keçidlər, əlaqə məlumatları və brend imzası burada göstərilir.',
      en: 'Displays links to custom CMS pages (About, Shipping, Returns), merchant contact details, and storefront branding.',
      ru: 'Содержит ссылки на пользовательские страницы (О нас, Доставка, Возврат), контакты магазина и подпись бренда.',
    },
    blocks: [
      { az: 'Fərdi Səhifə Linkləri', en: 'Custom Page Links', ru: 'Ссылки на страницы' },
      { az: 'Əlaqə & Dəstək Bloku', en: 'Contact & Support Block', ru: 'Контакты и поддержка' },
      { az: 'Sifariş İzləmə Keçidi', en: 'Order Tracking Link', ru: 'Отслеживание заказа' },
      { az: 'Brend & Hüquqi Mətn', en: 'Brand & Legal Notice', ru: 'Бренд и правовая информация' },
    ],
    icon: PanelBottom,
  },
];

export function AboutPlatformPage() {
  const { t, locale } = useTranslation();
  const navigate = useNavigate();
  const accessToken = useAuthStore((s) => s.accessToken);
  const activeTenantId = useAuthStore((s) => s.activeTenantId);
  const setHelpEnabled = useHelpModeStore((s) => s.setEnabled);
  const startTour = useLiveTourStore((s) => s.startTour);
  const [selectedZone, setSelectedZone] = useState<SemanticZoneKey>('header');

  const backHref = accessToken ? '/admin/stores' : '/login';
  const backLabel = accessToken ? t.about.backToStudio : t.about.backToLogin;

  const activeZone =
    SEMANTIC_ZONES.find((zone) => zone.key === selectedZone) ?? SEMANTIC_ZONES[0];
  const ActiveZoneIcon = activeZone.icon;

  function handleStartLiveTour() {
    if (!accessToken) {
      navigate('/login');
      return;
    }
    if (!activeTenantId) {
      navigate('/admin/stores');
      return;
    }
    startTour(activeTenantId);
    navigate(`/admin/stores/${activeTenantId}/studio?section=builder`);
  }

  return (
    <div className="shell">
      <header className="topbar glass glass--bar">
        <div className="w-full max-w-6xl mx-auto px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link to={backHref} className="topbar__home">
              <Logo tone="light" />
            </Link>
            <Badge tone="success" dot className="hidden sm:inline-flex">
              {t.about.pageTitle}
            </Badge>
          </div>

          <div className="topbar__tools">
            <HelpTriggerButton />
            <LanguageSwitcher />
            <Link to={backHref} className="btn btn--primary btn--sm">
              <span className="btn__icon" aria-hidden>
                <ArrowLeft size={16} />
              </span>
              <span className="btn__label">{backLabel}</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="page max-w-6xl w-full mx-auto">
        <Panel>
          <PanelSection>
            <div className="page-head">
              <div className="flex flex-col gap-3">
                <Badge tone="info" className="self-start">
                  {t.about.heroTag}
                </Badge>
                <h1 className="page-head__title">{t.about.heroTitle}</h1>
                <p className="page-head__desc">{t.about.heroSubtitle}</p>
              </div>

              <div className="page-head__actions">
                <Button
                  variant="primary"
                  leadingIcon={<PlayCircle size={16} />}
                  onClick={handleStartLiveTour}
                >
                  {tr(
                    locale,
                    'Canlı Sayt Üzərində Tur',
                    'Start Live On-Site Tour',
                    'Живой тур по сайту',
                  )}
                </Button>
                <Button
                  variant="secondary"
                  leadingIcon={<Sparkles size={16} />}
                  onClick={() => setHelpEnabled(true)}
                  data-help-key="f1Toggle"
                >
                  {t.about.tryF1Btn}
                </Button>
                <Link to={backHref} className="btn btn--secondary">
                  <span className="btn__icon" aria-hidden>
                    <BookOpen size={16} />
                  </span>
                  <span className="btn__label">{t.about.openStudioBtn}</span>
                </Link>
              </div>
            </div>
          </PanelSection>
        </Panel>

        <Panel
          title={t.about.workflowTitle}
          description={t.about.workflowSubtitle}
          flush
        >
          <PanelSection>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
              {t.about.steps.map((step) => (
                <article
                  key={step.num}
                  className="flex flex-col gap-2.5 p-4"
                  style={{
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-card)',
                    background: 'var(--surface-2)',
                  }}
                >
                  <Badge tone="neutral" className="self-start tabular">
                    {tr(locale, 'ADDIM', 'STEP', 'ШАГ')} {step.num}
                  </Badge>
                  <h3
                    style={{
                      fontSize: 'var(--fs-15)',
                      fontWeight: 700,
                      color: 'var(--text)',
                    }}
                  >
                    {step.title}
                  </h3>
                  <p
                    style={{
                      fontSize: 'var(--fs-13)',
                      color: 'var(--text-2)',
                    }}
                  >
                    {step.desc}
                  </p>
                </article>
              ))}
            </div>
          </PanelSection>
        </Panel>

        <Panel
          title={
            <span className="inline-flex items-center gap-2">
              <Layers size={18} aria-hidden />
              <span>{t.about.slotExplorerTitle}</span>
            </span>
          }
          description={t.about.slotExplorerSubtitle}
          flush
        >
          <PanelSection>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <div className="lg:col-span-5 flex flex-col gap-2">
                {SEMANTIC_ZONES.map((zone) => {
                  const active = selectedZone === zone.key;
                  const ZoneIcon = zone.icon;
                  return (
                    <button
                      key={zone.key}
                      type="button"
                      onClick={() => setSelectedZone(zone.key)}
                      className="w-full text-left p-3.5 transition-colors flex flex-col gap-1"
                      style={{
                        borderRadius: 'var(--r-control)',
                        border: active
                          ? '1.5px solid var(--blue-500)'
                          : '1px solid var(--border)',
                        background: active ? 'var(--blue-50)' : 'var(--surface)',
                      }}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className="inline-flex items-center gap-2"
                          style={{
                            fontSize: 'var(--fs-14)',
                            fontWeight: 650,
                            color: 'var(--text)',
                          }}
                        >
                          <ZoneIcon
                            size={15}
                            aria-hidden
                            style={{ color: active ? 'var(--blue-600)' : 'var(--text-3)' }}
                          />
                          <span>{tr(locale, zone.title.az, zone.title.en, zone.title.ru)}</span>
                        </span>
                        <Badge tone={active ? 'info' : 'neutral'}>{zone.code}</Badge>
                      </div>
                      <span
                        style={{
                          fontSize: 'var(--fs-12)',
                          color: 'var(--text-2)',
                        }}
                      >
                        {tr(locale, zone.caption.az, zone.caption.en, zone.caption.ru)}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div
                className="lg:col-span-7 p-5 flex flex-col gap-4"
                style={{
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--r-card)',
                }}
              >
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="inline-flex items-center justify-center shrink-0"
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 'var(--r-control)',
                        background: 'var(--blue-50)',
                        border: '1px solid var(--blue-100)',
                        color: 'var(--blue-600)',
                      }}
                    >
                      <ActiveZoneIcon size={18} aria-hidden />
                    </span>
                    <div>
                      <h3
                        style={{
                          fontSize: 'var(--fs-17)',
                          fontWeight: 700,
                          color: 'var(--text)',
                          lineHeight: 1.25,
                        }}
                      >
                        {tr(
                          locale,
                          activeZone.title.az,
                          activeZone.title.en,
                          activeZone.title.ru,
                        )}
                      </h3>
                      <span
                        style={{
                          fontSize: 'var(--fs-12)',
                          color: 'var(--text-3)',
                        }}
                      >
                        {tr(
                          locale,
                          '6 Semantik Zona · Vitrin Xəritəsi',
                          '6 Semantic Zones · Storefront Map',
                          '6 семантических зон · Карта витрины',
                        )}
                      </span>
                    </div>
                  </div>
                  <Badge tone="info">{activeZone.code}</Badge>
                </div>

                <p
                  style={{
                    fontSize: 'var(--fs-13)',
                    lineHeight: 1.55,
                    color: 'var(--text-2)',
                  }}
                >
                  {tr(
                    locale,
                    activeZone.description.az,
                    activeZone.description.en,
                    activeZone.description.ru,
                  )}
                </p>

                <div
                  className="p-3.5 flex flex-col gap-2"
                  style={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-control)',
                  }}
                >
                  <span
                    style={{
                      fontSize: 'var(--fs-11)',
                      fontWeight: 700,
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                      color: 'var(--text-3)',
                    }}
                  >
                    {tr(
                      locale,
                      'Bu zonada yerləşdirilən bloklar',
                      'Blocks Configured in This Zone',
                      'Блоки, размещаемые в этой зоне',
                    )}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {activeZone.blocks.map((block) => (
                      <div
                        key={block.en}
                        className="flex items-center gap-2 px-3 py-2"
                        style={{
                          background: 'var(--surface-2)',
                          border: '1px solid var(--border)',
                          borderRadius: 'var(--r-small)',
                          fontSize: 'var(--fs-12)',
                          fontWeight: 600,
                          color: 'var(--text)',
                        }}
                      >
                        <GripVertical
                          size={13}
                          aria-hidden
                          style={{ color: 'var(--blue-500)', flexShrink: 0 }}
                        />
                        <span>{tr(locale, block.az, block.en, block.ru)}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div
                  className="p-3.5 grid grid-cols-3 gap-2"
                  aria-hidden
                  style={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-control)',
                  }}
                >
                  {(
                    [
                      { key: 'header', span: 'col-span-3', label: 'Header & Nav' },
                      { key: 'sidebar', span: 'col-span-1', label: 'Sidebar' },
                      { key: 'home', span: 'col-span-2', label: 'Home / PDP' },
                      { key: 'pdp', span: 'col-span-2', label: 'PDP Specs' },
                      { key: 'cart_drawer', span: 'col-span-1', label: 'Cart Drawer' },
                      { key: 'footer', span: 'col-span-3', label: 'Footer' },
                    ] as const
                  ).map((tile) => {
                    const isLit = tile.key === selectedZone;
                    return (
                      <div
                        key={tile.key}
                        className={`${tile.span} px-2.5 py-1.5 text-center truncate`}
                        style={{
                          borderRadius: 'var(--r-small)',
                          fontSize: 'var(--fs-11)',
                          fontWeight: isLit ? 700 : 500,
                          border: isLit
                            ? '1.5px solid var(--blue-500)'
                            : '1px dashed var(--border-strong)',
                          background: isLit ? 'var(--blue-50)' : 'var(--surface-2)',
                          color: isLit ? 'var(--blue-700)' : 'var(--text-3)',
                        }}
                      >
                        {tile.label}
                      </div>
                    );
                  })}
                </div>

                <div
                  className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  style={{
                    background: 'var(--blue-50)',
                    border: '1px solid var(--blue-100)',
                    borderRadius: 'var(--r-control)',
                  }}
                >
                  <p
                    style={{
                      fontSize: 'var(--fs-12)',
                      lineHeight: 1.5,
                      color: 'var(--text)',
                    }}
                  >
                    {tr(
                      locale,
                      'Bütün filtrləri, naviqasiya linklərini və axtarış bloklarını birbaşa Semantik Builder (D&D) daxilində sürüşdürüb tənzimləyə, yaxud canlı Studio üzərində addım-addım tura başlaya bilərsiniz.',
                      'Configure all filters, navigation links, and search blocks directly inside Semantik Builder (D&D), or start the interactive spotlight tour on the live Studio UI.',
                      'Настраивайте фильтры, навигацию и блоки поиска напрямую в Semantik Builder (D&D) или запустите интерактивный тур прямо поверх живого интерфейса Studio.',
                    )}
                  </p>
                  <Button
                    variant="primary"
                    size="sm"
                    leadingIcon={<PlayCircle size={15} />}
                    onClick={handleStartLiveTour}
                    className="shrink-0"
                  >
                    {tr(
                      locale,
                      'Canlı Sayt Üzərində Tur',
                      'Live On-Site Tour',
                      'Живой тур по сайту',
                    )}
                  </Button>
                </div>
              </div>
            </div>
          </PanelSection>
        </Panel>

        <Panel
          title={
            <span className="inline-flex items-center gap-2">
              <ShieldCheck size={18} aria-hidden />
              <span>{t.about.pillarsTitle}</span>
            </span>
          }
          description={t.about.pillarsSubtitle}
          flush
        >
          <PanelSection>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {t.about.pillars.map((pillar) => (
                <div
                  key={pillar.code}
                  className="p-5 flex flex-col gap-2"
                  style={{
                    background: 'var(--surface-2)',
                    border: '1px solid var(--border)',
                    borderRadius: 'var(--r-card)',
                  }}
                >
                  <Badge tone="info" className="self-start">
                    {pillar.code}
                  </Badge>
                  <h3
                    style={{
                      fontSize: 'var(--fs-17)',
                      fontWeight: 700,
                      color: 'var(--text)',
                    }}
                  >
                    {pillar.title}
                  </h3>
                  <p
                    style={{
                      fontSize: 'var(--fs-13)',
                      color: 'var(--text-2)',
                    }}
                  >
                    {pillar.desc}
                  </p>
                </div>
              ))}
            </div>
          </PanelSection>
        </Panel>

        <Panel
          title={
            <span className="inline-flex items-center gap-2">
              <Keyboard size={18} aria-hidden />
              <span>{t.about.shortcutsTitle}</span>
            </span>
          }
          description={t.about.shortcutsSubtitle}
          flush
        >
          <PanelSection>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div
                className="p-4 flex items-start gap-3"
                style={{
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--r-control)',
                }}
              >
                <kbd
                  className="px-2.5 py-1 shrink-0"
                  style={{
                    background: 'var(--blue-600)',
                    color: 'var(--surface)',
                    borderRadius: 'var(--r-small)',
                    fontSize: 'var(--fs-12)',
                    fontWeight: 600,
                  }}
                >
                  F1
                </kbd>
                <p style={{ fontSize: 'var(--fs-13)', color: 'var(--text)' }}>
                  {t.about.f1Desc}
                </p>
              </div>
              <div
                className="p-4 flex items-start gap-3"
                style={{
                  background: 'var(--surface-2)',
                  border: '1px solid var(--border)',
                  borderRadius: 'var(--r-control)',
                }}
              >
                <kbd
                  className="px-2.5 py-1 shrink-0"
                  style={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border-strong)',
                    color: 'var(--text)',
                    borderRadius: 'var(--r-small)',
                    fontSize: 'var(--fs-12)',
                    fontWeight: 600,
                  }}
                >
                  ESC
                </kbd>
                <p style={{ fontSize: 'var(--fs-13)', color: 'var(--text)' }}>
                  {t.about.escDesc}
                </p>
              </div>
            </div>
          </PanelSection>
        </Panel>
      </main>
    </div>
  );
}
