import { useLocaleStore } from '@/i18n/localeStore';
import type { Locale } from '@/i18n/types';
import { tr } from '@/i18n/useTranslation';
import type {
  FooterToneOption,
  HeaderHeightOption,
  PdpGalleryLayout,
  SemanticBlockConfig,
  SemanticLayoutConfig,
  SemanticZoneKey,
  SidebarPositionOption,
  StoreConfigDocument,
} from '@/types/api';

export const HEADER_BLOCK_TYPES = [
  'logo',
  'catalog_button',
  'search_bar',
  'nav_links',
  'header_filters',
  'help_trigger',
  'language_switcher',
  'account_trigger',
  'wishlist_trigger',
  'cart_trigger',
  'cta_button',
] as const;

export const MAIN_BLOCK_TYPES = [
  'hero_banner',
  'hero_slider',
  'video_hero',
  'split_editorial',
  'promo_split',
  'category_bento',
  'brand_marquee',
  'trust_badges',
  'featured_products',
  'tabbed_products',
  'story_strip',
  'flash_deal_carousel',
  'horizontal_product_rail',
  'promo_bento_grid',
  'recently_viewed',
  'catalog_explorer',
  'testimonials_strip',
  'faq_accordion',
  'newsletter_cta',
  'section_divider',
  'section_spacer',
] as const;

export const PDP_BLOCK_TYPES = [
  'breadcrumb_trail',
  'product_summary',
  'variant_selector',
  'buy_actions',
  'trust_strip',
  'spec_table',
  'usage_guide',
  'reviews_section',
  'related_products',
] as const;

export const SIDEBAR_BLOCK_TYPES = [
  'sidebar_search',
  'filter_group',
  'sidebar_promo_card',
] as const;

export const CART_DRAWER_BLOCK_TYPES = [
  'cart_free_shipping_bar',
  'cart_items_list',
  'cart_coupon_hint',
  'cart_upsell_strip',
  'cart_summary_footer',
] as const;

export const FOOTER_BLOCK_TYPES = [
  'brand_about_column',
  'footer_nav_column',
  'contact_hours_column',
  'payment_badges_column',
] as const;

export const ALLOWED_HEADER_HEIGHTS: readonly HeaderHeightOption[] = [
  'compact',
  'standard',
  'tall',
];

export const ALLOWED_PDP_GALLERY_LAYOUTS: readonly PdpGalleryLayout[] = [
  'thumbnails_bottom',
  'thumbnails_left',
  'stack',
];

export const ALLOWED_SIDEBAR_POSITIONS: readonly SidebarPositionOption[] = [
  'left',
  'right',
  'both',
  'none',
];

export const ALLOWED_FOOTER_TONES: readonly FooterToneOption[] = [
  'surface',
  'dark',
  'glass',
];

export const ZONE_DIMENSION_BOUNDS = {
  headerHeightPx: { min: 48, max: 120, step: 2, defaultPx: 68 },
  headerMaxWidthPx: { min: 960, max: 1920, step: 20, defaultPx: 1360 },
  headerPaddingX: { min: 8, max: 64, step: 4, defaultPx: 24 },
  mainMaxWidthPx: { min: 960, max: 1920, step: 20, defaultPx: 1360 },
  mainSectionGapPx: { min: 12, max: 80, step: 4, defaultPx: 32 },
  mainPaddingY: { min: 12, max: 80, step: 4, defaultPx: 28 },
  pdpMaxWidthPx: { min: 960, max: 1920, step: 20, defaultPx: 1360 },
  pdpGalleryWidthPercent: { min: 35, max: 65, step: 5, defaultPct: 50 },
  sidebarWidthPx: { min: 200, max: 420, step: 8, defaultPx: 272 },
  cartDrawerWidthPx: { min: 340, max: 640, step: 12, defaultPx: 448 },
  footerMaxWidthPx: { min: 960, max: 1920, step: 20, defaultPx: 1360 },
  footerPaddingY: { min: 16, max: 96, step: 4, defaultPx: 32 },
} as const;

function clampOptionalInt(
  value: number | null | undefined,
  min: number,
  max: number,
): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  return Math.min(max, Math.max(min, Math.round(value)));
}

export const SEMANTIC_ZONE_BLOCK_TYPES: Record<SemanticZoneKey, readonly string[]> = {
  header: HEADER_BLOCK_TYPES,
  main: MAIN_BLOCK_TYPES,
  pdp: PDP_BLOCK_TYPES,
  sidebar: SIDEBAR_BLOCK_TYPES,
  cart_drawer: CART_DRAWER_BLOCK_TYPES,
  footer: FOOTER_BLOCK_TYPES,
};

export interface SemanticBlockCatalogItem {
  type: string;
  zone: SemanticZoneKey;
  required: boolean;
  singleton: boolean;
  az: { title: string; description: string };
  en: { title: string; description: string };
  ru: { title: string; description: string };
}

export const SEMANTIC_BLOCK_CATALOG: readonly SemanticBlockCatalogItem[] = [
  {
    type: 'logo',
    zone: 'header',
    required: true,
    singleton: true,
    az: { title: 'Mağaza Loqosu', description: 'Brend nişanı və mağaza adı' },
    en: { title: 'Store Logo', description: 'Brand mark and store title link' },
    ru: { title: 'Логотип магазина', description: 'Знак бренда и название магазина' },
  },
  {
    type: 'catalog_button',
    zone: 'header',
    required: false,
    singleton: true,
    az: { title: 'Kataloq Düyməsi', description: 'Bütün məhsullara sürətli keçid' },
    en: { title: 'Catalog Button', description: 'Quick reset to all catalog products' },
    ru: { title: 'Кнопка каталога', description: 'Быстрый переход ко всем товарам' },
  },
  {
    type: 'search_bar',
    zone: 'header',
    required: false,
    singleton: true,
    az: { title: 'Axtarış Qutusu', description: 'Header içi kataloq axtarışı' },
    en: { title: 'Search Bar', description: 'Inline catalog search input' },
    ru: { title: 'Строка поиска', description: 'Поиск по каталогу в шапке' },
  },
  {
    type: 'nav_links',
    zone: 'header',
    required: false,
    singleton: true,
    az: { title: 'Naviqasiya Menyu', description: 'Xüsusi səhifə və kateqoriya keçidləri' },
    en: { title: 'Navigation Links', description: 'Configured header navigation links' },
    ru: { title: 'Меню навигации', description: 'Ссылки на разделы и страницы магазина' },
  },
  {
    type: 'header_filters',
    zone: 'header',
    required: false,
    singleton: true,
    az: { title: 'Header Filtrləri', description: 'Üst başlıqdakı sürətli filtr widget-i' },
    en: { title: 'Header Filters', description: 'Compact filter widgets placed in header' },
    ru: { title: 'Фильтры в шапке', description: 'Компактные фильтры в верхней панели' },
  },
  {
    type: 'help_trigger',
    zone: 'header',
    required: false,
    singleton: true,
    az: { title: 'Bələdçi (F1)', description: 'İnteraktiv bələdçi rejimi açarı' },
    en: { title: 'Help Guide (F1)', description: 'Interactive overlay guide toggle' },
    ru: { title: 'Справка (F1)', description: 'Интерактивный режим подсказок' },
  },
  {
    type: 'language_switcher',
    zone: 'header',
    required: false,
    singleton: true,
    az: { title: 'Dil Seçimi (AZ/EN/RU)', description: 'Vitrin dili keçid düyməsi' },
    en: { title: 'Language Switcher', description: 'Storefront language toggle' },
    ru: { title: 'Выбор языка', description: 'Переключатель языка витрины' },
  },
  {
    type: 'account_trigger',
    zone: 'header',
    required: false,
    singleton: true,
    az: { title: 'Müştəri Kabineti', description: 'Müştəri profili və sifarişlərə keçid' },
    en: { title: 'Customer Account', description: 'Link to customer portal' },
    ru: { title: 'Кабинет клиента', description: 'Переход к профилю и заказам' },
  },
  {
    type: 'wishlist_trigger',
    zone: 'header',
    required: false,
    singleton: true,
    az: { title: 'Seçilmişlər', description: 'Sevimlilər siyahısı drawer düyməsi' },
    en: { title: 'Wishlist Trigger', description: 'Opens saved items drawer' },
    ru: { title: 'Избранное', description: 'Кнопка панели сохранённых товаров' },
  },
  {
    type: 'cart_trigger',
    zone: 'header',
    required: true,
    singleton: true,
    az: { title: 'Səbət Düyməsi', description: 'Canlı sayğaclı səbət drawer açarı' },
    en: { title: 'Cart Trigger', description: 'Cart drawer button with live badge' },
    ru: { title: 'Кнопка корзины', description: 'Открытие корзины со счётчиком' },
  },
  {
    type: 'cta_button',
    zone: 'header',
    required: false,
    singleton: false,
    az: { title: 'Xüsusi CTA Düymə', description: 'Kampaniya və ya xüsusi keçid düyməsi' },
    en: { title: 'Custom CTA Button', description: 'Promotional action button in header' },
    ru: { title: 'Кнопка CTA', description: 'Кнопка акции или целевого перехода в шапке' },
  },

  {
    type: 'hero_banner',
    zone: 'main',
    required: false,
    singleton: false,
    az: { title: 'Hero Banner', description: 'Əsas vitrin kampaniya və başlıq zolağı' },
    en: { title: 'Hero Banner', description: 'Primary storefront showcase hero' },
    ru: { title: 'Главный баннер', description: 'Основная промо-секция витрины' },
  },
  {
    type: 'hero_slider',
    zone: 'main',
    required: false,
    singleton: false,
    az: { title: 'Slayder / Karusel', description: 'Avto-keçidli çox-slaydlı əsas banner karuseli' },
    en: { title: 'Hero Slider / Carousel', description: 'Interactive multi-slide hero carousel with autoplay' },
    ru: { title: 'Слайдер / Карусель', description: 'Многослайдовая карусель с автопрокруткой' },
  },
  {
    type: 'video_hero',
    zone: 'main',
    required: false,
    singleton: false,
    az: { title: 'Video Hero', description: 'Səssiz avto-oynanan fon videosu və CTA bölməsi' },
    en: { title: 'Video Hero', description: 'Muted autoplay background video banner with CTA' },
    ru: { title: 'Видео-баннер', description: 'Фоновое автовоспроизводимое видео с кнопкой CTA' },
  },
  {
    type: 'split_editorial',
    zone: 'main',
    required: false,
    singleton: false,
    az: { title: 'Redaksiya Split Bölməsi', description: 'İki sütunlu brend hekayəsi və vizual təqdimat' },
    en: { title: 'Split Editorial', description: 'Two-column brand story and visual showcase' },
    ru: { title: 'Редакционный сплит', description: 'Двухколоночная история бренда и визуальная подача' },
  },
  {
    type: 'promo_split',
    zone: 'main',
    required: false,
    singleton: false,
    az: { title: 'İkili Promo Bölməsi', description: 'Mətn + vizual və ya aksiyalı split kart' },
    en: { title: 'Promo Split', description: 'Two-column spotlight promotion card' },
    ru: { title: 'Двойной промо-блок', description: 'Двухколоночная промо-карточка' },
  },
  {
    type: 'category_bento',
    zone: 'main',
    required: false,
    singleton: true,
    az: { title: 'Kateqoriya Bento Şəbəkəsi', description: 'Kateqoriyalar üçün vizual seçim kartları' },
    en: { title: 'Category Bento Grid', description: 'Visual category quick-filter tiles' },
    ru: { title: 'Сетка категорий', description: 'Визуальные карточки быстрого выбора категорий' },
  },
  {
    type: 'brand_marquee',
    zone: 'main',
    required: false,
    singleton: true,
    az: { title: 'Brendlər Zolağı', description: 'Aktiv brendlər üzrə sürətli filtr zolağı' },
    en: { title: 'Brand Marquee', description: 'Interactive active brands strip' },
    ru: { title: 'Лента брендов', description: 'Интерактивная полоса активных брендов' },
  },
  {
    type: 'trust_badges',
    zone: 'main',
    required: false,
    singleton: false,
    az: { title: 'Güvən Göstəriciləri', description: 'Çatdırılma, zəmanət və dəstək sütunları' },
    en: { title: 'Trust Badges', description: 'Shipping, warranty and service highlights' },
    ru: { title: 'Преимущества магазина', description: 'Доставка, гарантия и поддержка' },
  },
  {
    type: 'featured_products',
    zone: 'main',
    required: false,
    singleton: false,
    az: { title: 'Seçilmiş Məhsullar', description: 'Vitrinin önə çıxarılan məhsul vitrini' },
    en: { title: 'Featured Products', description: 'Curated top-row product showcase' },
    ru: { title: 'Избранные товары', description: 'Подборка рекомендуемых товаров' },
  },
  {
    type: 'tabbed_products',
    zone: 'main',
    required: false,
    singleton: false,
    az: { title: 'Sekməli Məhsul Vitrini', description: 'Yeni gələnlər, endirimdə və hamısı tabları ilə canlı filtr' },
    en: { title: 'Tabbed Products', description: 'Live filter tabs for New Arrivals, On Sale, and All' },
    ru: { title: 'Товары с вкладками', description: 'Живые вкладки: Новинки, Скидки и Все товары' },
  },
  {
    type: 'story_strip',
    zone: 'main',
    required: false,
    singleton: false,
    az: { title: 'Story Zolağı', description: 'Dairəvi sürətli kateqoriya və kampaniya nişanları' },
    en: { title: 'Story Strip', description: 'Circular quick category and promo shortcuts' },
    ru: { title: 'Лента историй', description: 'Круглые быстрые ссылки на категории и акции' },
  },
  {
    type: 'flash_deal_carousel',
    zone: 'main',
    required: false,
    singleton: false,
    az: { title: 'Günün Təklifləri (Taymerli)', description: 'Geri sayım taymerli horizontal endirim karuseli' },
    en: { title: 'Flash Deals Carousel', description: 'Countdown-driven horizontal deals rail' },
    ru: { title: 'Горящие предложения', description: 'Горизонтальная карусель акций с таймером' },
  },
  {
    type: 'horizontal_product_rail',
    zone: 'main',
    required: false,
    singleton: false,
    az: { title: 'Məhsul Rəfi (Karusel)', description: 'Oxlarla sürüşdürülən seçilmiş məhsullar sırası' },
    en: { title: 'Product Rail', description: 'Horizontally scrollable product showcase rail' },
    ru: { title: 'Карусель товаров', description: 'Горизонтальная лента избранных товаров' },
  },
  {
    type: 'promo_bento_grid',
    zone: 'main',
    required: false,
    singleton: false,
    az: { title: 'Promo Bento Grid', description: 'Asimetrik 1 böyük + 2 kiçik kampaniya banner düzülüşü' },
    en: { title: 'Promo Bento Grid', description: 'Asymmetric 1 large + 2 stacked promo banners' },
    ru: { title: 'Промо Bento сетка', description: 'Асимметричная сетка: 1 большой и 2 малых баннера' },
  },
  {
    type: 'recently_viewed',
    zone: 'main',
    required: false,
    singleton: false,
    az: { title: 'Son Baxdıqlarınız', description: 'Alıcının baxdığı məhsulları avtomatik göstərən zolaq' },
    en: { title: 'Recently Viewed', description: 'Automatically displays products viewed by the shopper' },
    ru: { title: 'Вы недавно смотрели', description: 'Автоматически показывает просмотренные товары' },
  },
  {
    type: 'testimonials_strip',
    zone: 'main',
    required: false,
    singleton: false,
    az: { title: 'Müştəri Rəyləri Zolağı', description: 'Müştəri məmnuniyyəti və təsdiqlənmiş sitatlar' },
    en: { title: 'Testimonials Strip', description: 'Customer quotes and satisfaction highlights' },
    ru: { title: 'Отзывы клиентов', description: 'Лента отзывов и оценок покупателей' },
  },
  {
    type: 'catalog_explorer',
    zone: 'main',
    required: true,
    singleton: true,
    az: { title: 'Əsas Kataloq və Filtrlər', description: 'Dinamik məhsul şəbəkəsi, sıralama və yan panellər' },
    en: { title: 'Catalog Explorer', description: 'Full filterable catalog grid and sidebars' },
    ru: { title: 'Каталог и фильтры', description: 'Динамическая сетка товаров, сортировка и панели' },
  },
  {
    type: 'faq_accordion',
    zone: 'main',
    required: false,
    singleton: true,
    az: { title: 'Tez-tez Verilən Suallar', description: 'Açılıb-bağlanan FAQ məlumat bloku' },
    en: { title: 'FAQ Accordion', description: 'Expandable store FAQ items' },
    ru: { title: 'Частые вопросы (FAQ)', description: 'Раскрывающийся блок вопросов и ответов' },
  },
  {
    type: 'newsletter_cta',
    zone: 'main',
    required: false,
    singleton: false,
    az: { title: 'Xəbər Bülleteni / Abunəlik', description: 'Yeni gələn məhsullar üçün əlaqə zolağı' },
    en: { title: 'Newsletter CTA', description: 'Email updates and drop notifications' },
    ru: { title: 'Подписка на новости', description: 'Полоса подписки на новинки и акции' },
  },
  {
    type: 'section_divider',
    zone: 'main',
    required: false,
    singleton: false,
    az: { title: 'Bölmə Ayırıcısı', description: 'Bölmələr arasına dekorativ xətt və ya başlıqlı ayırıcı əlavə edin' },
    en: { title: 'Section Divider', description: 'Insert a decorative horizontal line or labeled divider between sections' },
    ru: { title: 'Разделитель секций', description: 'Декоративная линия или разделитель с подписью между секциями' },
  },
  {
    type: 'section_spacer',
    zone: 'main',
    required: false,
    singleton: false,
    az: { title: 'Boşluq (Spacer)', description: 'Bölmələr arasında responsiv şaquli nəfəs məsafəsi yaradın' },
    en: { title: 'Section Spacer', description: 'Add responsive vertical breathing room between sections' },
    ru: { title: 'Отступ (Spacer)', description: 'Адаптивный вертикальный отступ между секциями' },
  },

  {
    type: 'breadcrumb_trail',
    zone: 'pdp',
    required: false,
    singleton: true,
    az: { title: 'Breadcrumb Yolu', description: 'Kataloqa geri dönüş naviqasiya zolağı' },
    en: { title: 'Breadcrumb Trail', description: 'Back-to-catalog navigation path' },
    ru: { title: 'Хлебные крошки', description: 'Навигационная цепочка возврата в каталог' },
  },
  {
    type: 'product_summary',
    zone: 'pdp',
    required: true,
    singleton: true,
    az: { title: 'Başlıq, SKU və Qiymət', description: 'Məhsul adı, stok, qiymət və endirim bloku' },
    en: { title: 'Product Summary', description: 'Title, SKU, stock badge and pricing' },
    ru: { title: 'Сводка товара', description: 'Название, артикул, наличие и цена' },
  },
  {
    type: 'variant_selector',
    zone: 'pdp',
    required: false,
    singleton: true,
    az: { title: 'Variant Seçici', description: 'Ölçü, həcm və ya rəng variant pill-ləri' },
    en: { title: 'Variant Selector', description: 'Interactive product variant options' },
    ru: { title: 'Выбор варианта', description: 'Переключатели размера, объёма или цвета' },
  },
  {
    type: 'buy_actions',
    zone: 'pdp',
    required: true,
    singleton: true,
    az: { title: 'Miqdar və Səbətə At', description: 'Say seçicisi, əsas alış və sevimlilər düyməsi' },
    en: { title: 'Buy Actions', description: 'Quantity stepper, add-to-cart and wishlist' },
    ru: { title: 'Покупка и количество', description: 'Выбор количества, кнопка корзины и избранное' },
  },
  {
    type: 'trust_strip',
    zone: 'pdp',
    required: false,
    singleton: false,
    az: { title: 'Çatdırılma & Zəmanət Zolağı', description: 'Alış qutusu altında güvən zəmanəti' },
    en: { title: 'PDP Trust Strip', description: 'Shipping and warranty reassurance strip' },
    ru: { title: 'Полоса гарантии и доставки', description: 'Условия доставки и гарантии под кнопкой покупки' },
  },
  {
    type: 'spec_table',
    zone: 'pdp',
    required: false,
    singleton: true,
    az: { title: 'Dinamik Xüsusiyyət Cədvəli', description: 'Atribut dəyərlərinin texniki/detal cədvəli' },
    en: { title: 'Specification Table', description: 'Structured dynamic attribute values' },
    ru: { title: 'Таблица характеристик', description: 'Структурированные характеристики товара' },
  },
  {
    type: 'usage_guide',
    zone: 'pdp',
    required: false,
    singleton: false,
    az: { title: 'İstifadə / Ölçü Bələdçisi', description: 'Qulluq, ölçü və ya quraşdırma qeydləri' },
    en: { title: 'Usage & Sizing Guide', description: 'Expandable sizing, care or tech notes' },
    ru: { title: 'Руководство по уходу и размерам', description: 'Заметки по размерам, уходу и установке' },
  },
  {
    type: 'reviews_section',
    zone: 'pdp',
    required: false,
    singleton: true,
    az: { title: 'Müştəri Rəyləri', description: 'Reytinq və şərhlər bölməsi' },
    en: { title: 'Customer Reviews', description: 'Verified product ratings and reviews' },
    ru: { title: 'Отзывы покупателей', description: 'Рейтинг и отзывы о товаре' },
  },
  {
    type: 'related_products',
    zone: 'pdp',
    required: false,
    singleton: true,
    az: { title: 'Oxşar Məhsullar', description: 'Kataloqdan əlaqəli tövsiyə kartları' },
    en: { title: 'Related Products', description: 'Recommended complementary products' },
    ru: { title: 'Похожие товары', description: 'Рекомендованные сопутствующие товары' },
  },

  {
    type: 'sidebar_search',
    zone: 'sidebar',
    required: false,
    singleton: true,
    az: { title: 'Yan Panel Axtarışı', description: 'Sidebar daxili açar söz axtarış sahəsi' },
    en: { title: 'Sidebar Search', description: 'Search input rendered inside sidebar' },
    ru: { title: 'Поиск в боковой панели', description: 'Поле поиска внутри боковой панели' },
  },
  {
    type: 'filter_group',
    zone: 'sidebar',
    required: true,
    singleton: true,
    az: { title: 'Dinamik Filtr Qrupu', description: 'Konfiqurasiya edilmiş bütün sidebar filtrləri' },
    en: { title: 'Dynamic Filter Group', description: 'Configured sidebar facet filter widgets' },
    ru: { title: 'Группа динамических фильтров', description: 'Настроенные фильтры боковой панели' },
  },
  {
    type: 'sidebar_promo_card',
    zone: 'sidebar',
    required: false,
    singleton: false,
    az: { title: 'Yan Panel Kampaniya Kartı', description: 'Endirim və ya çatdırılma aksiyası kartı' },
    en: { title: 'Sidebar Promo Card', description: 'Highlighted callout card below filters' },
    ru: { title: 'Промо-карточка в сайдбаре', description: 'Акция или условие доставки под фильтрами' },
  },

  {
    type: 'cart_free_shipping_bar',
    zone: 'cart_drawer',
    required: false,
    singleton: true,
    az: { title: 'Pulsuz Çatdırılma Hədəf Zolağı', description: 'Məbləğə görə canlı çatdırılma irəliləyişi' },
    en: { title: 'Free Shipping Progress Bar', description: 'Dynamic threshold progress bar' },
    ru: { title: 'Шкала бесплатной доставки', description: 'Прогресс-бар до бесплатной доставки' },
  },
  {
    type: 'cart_items_list',
    zone: 'cart_drawer',
    required: true,
    singleton: true,
    az: { title: 'Səbət Məhsulları Siyahısı', description: 'Miqdar dəyişimi və silmə düymələri' },
    en: { title: 'Cart Items List', description: 'Scrollable cart items with steppers' },
    ru: { title: 'Список товаров в корзине', description: 'Позиции корзины с изменением количества' },
  },
  {
    type: 'cart_coupon_hint',
    zone: 'cart_drawer',
    required: false,
    singleton: true,
    az: { title: 'Promo Kod Xatırlatması', description: 'Checkout-da kupon istifadəsi haqqında qeyd' },
    en: { title: 'Coupon Reminder Strip', description: 'Subtle promo code notice banner' },
    ru: { title: 'Подсказка о промокоде', description: 'Уведомление о применении промокода при оформлении' },
  },
  {
    type: 'cart_upsell_strip',
    zone: 'cart_drawer',
    required: false,
    singleton: true,
    az: { title: 'Səbət İçi Tövsiyələr (Upsell)', description: '1 kliklə səbətə əlavə olunan məhsul təklifi' },
    en: { title: 'Cart Upsell Strip', description: 'One-click complementary product suggestion' },
    ru: { title: 'Рекомендации в корзине', description: 'Сопутствующие товары в 1 клик' },
  },
  {
    type: 'cart_summary_footer',
    zone: 'cart_drawer',
    required: true,
    singleton: true,
    az: { title: 'Cəmi və Checkout Düyməsi', description: 'Yekun məbləğ və sifariş keçid düymələri' },
    en: { title: 'Cart Summary Footer', description: 'Subtotal, total and checkout action' },
    ru: { title: 'Итог и оформление заказа', description: 'Подытог, итоговая сумма и переход к оплате' },
  },

  {
    type: 'brand_about_column',
    zone: 'footer',
    required: false,
    singleton: true,
    az: { title: 'Brend Haqqında Sütun', description: 'Mağaza haqqında qısa təsvir və şüar' },
    en: { title: 'Brand About Column', description: 'Store identity and short mission copy' },
    ru: { title: 'О магазине', description: 'Краткое описание бренда и магазина' },
  },
  {
    type: 'footer_nav_column',
    zone: 'footer',
    required: false,
    singleton: false,
    az: { title: 'Sürətli Keçidlər Sütunu', description: 'Kataloq, izləmə və xüsusi səhifə linkləri' },
    en: { title: 'Footer Navigation Column', description: 'Helpful storefront navigation links' },
    ru: { title: 'Колонка навигации', description: 'Полезные ссылки каталога и страниц' },
  },
  {
    type: 'contact_hours_column',
    zone: 'footer',
    required: false,
    singleton: true,
    az: { title: 'Əlaqə və İş Saatları', description: 'Telefon, WhatsApp, email və iş rejimi' },
    en: { title: 'Contact & Working Hours', description: 'Support channels and schedule' },
    ru: { title: 'Контакты и график работы', description: 'Телефон, WhatsApp и часы работы' },
  },
  {
    type: 'payment_badges_column',
    zone: 'footer',
    required: false,
    singleton: true,
    az: { title: 'Ödəniş və Təhlükəsizlik Nişanları', description: 'Qəbul olunan ödəniş üsulları bloku' },
    en: { title: 'Payment & Trust Badges', description: 'Accepted payment methods summary' },
    ru: { title: 'Оплата и гарантии', description: 'Доступные способы оплаты и безопасность' },
  },
];

let blockCounter = 1;

function nextBlockId(prefix: string): string {
  blockCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${blockCounter}`;
}

export function createSemanticBlock(
  type: string,
  idOverride?: string,
  locale: Locale = useLocaleStore.getState().locale,
): SemanticBlockConfig {
  const catalogEntry = SEMANTIC_BLOCK_CATALOG.find((item) => item.type === type);
  const id = idOverride ?? nextBlockId(type.replace(/[^a-z0-9]/gi, '-'));
  const base: SemanticBlockConfig = {
    id,
    type,
    title: type === 'breadcrumb_trail' ? null : (catalogEntry?.[locale].title ?? null),
    subtitle: null,
    badgeText: null,
    bodyText: null,
    imageUrl: null,
    ctaLabel: null,
    ctaUrl: null,
    columnsDesktop: type === 'catalog_explorer' || type === 'featured_products' ? 3 : type === 'category_bento' || type === 'trust_badges' ? 4 : 1,
    columnsTablet: type === 'catalog_explorer' || type === 'category_bento' || type === 'trust_badges' ? 2 : 1,
    columnsMobile: type === 'catalog_explorer' || type === 'category_bento' ? 2 : 1,
    thresholdAmount: type === 'cart_free_shipping_bar' ? 150 : null,
    variantStyle: null,
    visibleDesktop: true,
    visibleMobile: true,
    enabled: true,
  };

  switch (type) {
    case 'hero_banner':
      return {
        ...base,
        badgeText: tr(locale, 'YENİ KOLLEKSİYA', 'NEW COLLECTION', 'НОВАЯ КОЛЛЕКЦИЯ'),
        title: tr(
          locale,
          'Seçilmiş Vitrin Kolleksiyası',
          'Featured Storefront Collection',
          'Избранная коллекция витрины',
        ),
        subtitle: tr(
          locale,
          'Sürətli çatdırılma, rəsmi zəmanət və çevik seçim imkanı.',
          'Fast delivery, official warranty, and flexible selection.',
          'Быстрая доставка, официальная гарантия и удобный выбор.',
        ),
        ctaLabel: tr(locale, 'Kataloqa Bax', 'Browse Catalog', 'Смотреть каталог'),
        ctaUrl: '#catalog',
      };
    case 'hero_slider':
      return {
        ...base,
        title: tr(locale, 'Əsas Slayder', 'Hero Slider', 'Главный слайдер'),
        autoplayIntervalMs: 5000,
        slides: [
          {
            id: `${base.id}-slide-1`,
            badgeText: tr(locale, 'YENİ NƏSİL', 'NEW ARRIVALS', 'НОВИНКИ'),
            title: tr(
              locale,
              'Flaqman Texnologiya Kolleksiyası',
              'Flagship Technology Collection',
              'Флагманская коллекция техники',
            ),
            subtitle: tr(
              locale,
              'Yüksək performans, rəsmi zəmanət və sürətli kuryer çatdırılması.',
              'High performance, official warranty, and fast courier delivery.',
              'Высокая производительность, официальная гарантия и быстрая доставка.',
            ),
            ctaLabel: tr(locale, 'Kataloqa Bax', 'Explore Catalog', 'Смотреть каталог'),
            ctaUrl: '#catalog',
            imageUrl: 'https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=1000&q=85',
          },
          {
            id: `${base.id}-slide-2`,
            badgeText: tr(locale, 'XÜSUSİ KAMPANİYA', 'SPECIAL OFFER', 'СПЕЦПРЕДЛОЖЕНИЕ'),
            title: tr(
              locale,
              'Seçilmiş Modellərdə Endirim Fürsəti',
              'Exclusive Savings on Selected Picks',
              'Выгодные скидки на избранные модели',
            ),
            subtitle: tr(
              locale,
              'Promo kodu checkout zamanı tətbiq edin və ani endirim qazanın.',
              'Apply promo codes at checkout for instant savings.',
              'Применяйте промокоды при оформлении для мгновенной выгоды.',
            ),
            ctaLabel: tr(locale, 'Fürsətləri Gör', 'View Deals', 'Смотреть акции'),
            ctaUrl: '#catalog',
            imageUrl: 'https://images.unsplash.com/photo-1593640408182-31c70c8268f5?auto=format&fit=crop&w=1000&q=85',
          },
          {
            id: `${base.id}-slide-3`,
            badgeText: tr(locale, 'EKSPRESS ÇATDIRILMA', 'EXPRESS DELIVERY', 'ЭКСПРЕСС-ДОСТАВКА'),
            title: tr(
              locale,
              '2 Saat Ərzində Qapıya Təhvil',
              'Delivered to Your Door in 2 Hours',
              'Доставка до двери за 2 часа',
            ),
            subtitle: tr(
              locale,
              'Sifarişinizin hər addımını canlı izləyin və rahat ödənişdən yararlanın.',
              'Track every step of your order live with flexible payment options.',
              'Отслеживайте заказ в реальном времени и выбирайте удобный способ оплаты.',
            ),
            ctaLabel: tr(locale, 'İndi Sifariş Et', 'Shop Now', 'Заказать сейчас'),
            ctaUrl: '#catalog',
            imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=1000&q=85',
          },
        ],
      };
    case 'promo_split':
      return {
        ...base,
        badgeText: tr(locale, 'HƏFTƏNİN TƏKLİFİ', 'OFFER OF THE WEEK', 'ПРЕДЛОЖЕНИЕ НЕДЕЛИ'),
        title: tr(
          locale,
          'Bütün sifarişlərdə xüsusi fürsət',
          'Special Offer on All Orders',
          'Специальное предложение на все заказы',
        ),
        subtitle: tr(
          locale,
          'Komplekt seçimlər və seçilmiş məhsullarda əlavə üstünlüklər.',
          'Curated bundles and extra benefits on selected products.',
          'Готовые комплекты и дополнительные преимущества на избранные товары.',
        ),
        ctaLabel: tr(locale, 'İndi Yoxla', 'Explore Now', 'Смотреть сейчас'),
        ctaUrl: '#catalog',
      };
    case 'trust_badges':
      return {
        ...base,
        title: tr(locale, 'Niyə Bizim Mağaza?', 'Why Shop With Us?', 'Почему наш магазин?'),
        subtitle: tr(
          locale,
          'Hər sifarişdə sürət, şəffaflıq və tam dəstək.',
          'Speed, transparency, and full support on every order.',
          'Скорость, прозрачность и полная поддержка в каждом заказе.',
        ),
      };
    case 'featured_products':
      return {
        ...base,
        title: tr(locale, 'Önə Çıxan Məhsullar', 'Featured Products', 'Популярные товары'),
        subtitle: tr(
          locale,
          'Müştərilərin ən çox seçdiyi modellər',
          'Most popular picks among our customers',
          'Модели, которые чаще всего выбирают покупатели',
        ),
        columnsDesktop: 4,
      };
    case 'video_hero':
      return {
        ...base,
        badgeText: tr(locale, 'YENİ MÖVSÜM', 'NEW SEASON', 'НОВЫЙ СЕЗОН'),
        title: tr(
          locale,
          'Hərəkətdə Dizayn və Keyfiyyət',
          'Design and Quality in Motion',
          'Дизайн и качество в движении',
        ),
        subtitle: tr(
          locale,
          'Yeni kolleksiyamızı canlı kadrlarla kəşf edin.',
          'Discover our latest collection in motion.',
          'Откройте для себя нашу новую коллекцию в движении.',
        ),
        ctaLabel: tr(locale, 'Kolleksiyanı Kəşf Et', 'Explore Collection', 'Смотреть коллекцию'),
        ctaUrl: '#catalog',
        videoUrl: null,
      };
    case 'split_editorial':
      return {
        ...base,
        badgeText: tr(locale, 'HEKAYƏMİZ', 'OUR STORY', 'НАША ИСТОРИЯ'),
        title: tr(
          locale,
          'Seçilmiş materiallar, zamansız üslub',
          'Curated materials, timeless craft',
          'Избранные материалы, вневременной стиль',
        ),
        subtitle: tr(
          locale,
          'Hər bir detal rahatlıq və uzunömürlülük üçün hazırlanıb.',
          'Every detail is crafted for everyday comfort and longevity.',
          'Каждая деталь создана для комфорта и долговечности.',
        ),
        ctaLabel: tr(locale, 'Daha Ətraflı', 'Learn More', 'Подробнее'),
        ctaUrl: '#catalog',
      };
    case 'tabbed_products':
      return {
        ...base,
        title: tr(locale, 'Kolleksiyaya Bax', 'Explore the Collection', 'Обзор коллекции'),
        subtitle: tr(
          locale,
          'Yeni gələnlər və endirimli məhsullar arasında sürətli keçid.',
          'Switch quickly between new arrivals, sale items, and all picks.',
          'Быстрое переключение между новинками, скидками и всем каталогом.',
        ),
        columnsDesktop: 4,
      };
    case 'story_strip':
      return {
        ...base,
        title: tr(locale, 'Sürətli keçid', 'Quick Categories', 'Быстрый доступ'),
      };
    case 'flash_deal_carousel':
      return {
        ...base,
        title: tr(locale, 'Günün Təklifləri', 'Flash Deals', 'Горящие предложения'),
        columnsDesktop: 4,
      };
    case 'horizontal_product_rail':
      return {
        ...base,
        title: tr(locale, 'Ən çox satılanlar', 'Best Sellers', 'Хиты продаж'),
        columnsDesktop: 4,
      };
    case 'promo_bento_grid':
      return {
        ...base,
        title: tr(locale, 'Seçilmiş Kampaniyalar', 'Featured Campaigns', 'Избранные акции'),
      };
    case 'recently_viewed':
      return {
        ...base,
        title: tr(locale, 'Son baxdıqlarınız', 'Recently Viewed', 'Вы недавно смотрели'),
      };
    case 'testimonials_strip':
      return {
        ...base,
        title: tr(locale, 'Müştərilərimiz Nə Deyir?', 'What Our Customers Say', 'Что говорят клиенты'),
        subtitle: tr(
          locale,
          'Real sifarişlərdən sonra paylaşılan təəssüratlar.',
          'Verified impressions shared after real deliveries.',
          'Реальные отзывы покупателей после получения заказов.',
        ),
        columnsDesktop: 3,
      };
    case 'faq_accordion':
      return {
        ...base,
        title: tr(locale, 'Tez-tez Verilən Suallar', 'Frequently Asked Questions', 'Частые вопросы'),
        subtitle: tr(
          locale,
          'Çatdırılma, ödəniş və zəmanət haqqında ətraflı məlumat.',
          'Detailed information about delivery, payment, and warranty.',
          'Подробная информация о доставке, оплате и гарантии.',
        ),
      };
    case 'newsletter_cta':
      return {
        ...base,
        badgeText: tr(locale, 'YENİLİKLƏR', 'UPDATES', 'НОВОСТИ'),
        title: tr(
          locale,
          'Yeni məhsul və kampaniyalardan ilk siz xəbər tutun',
          'Be the first to know about new arrivals and offers',
          'Узнавайте первыми о новинках и акциях',
        ),
        subtitle: tr(
          locale,
          'Endirim kodları və xüsusi buraxılışlar barədə dərhal bildiriş alın.',
          'Get instant notifications about promo codes and special drops.',
          'Получайте мгновенные уведомления о промокодах и спецпредложениях.',
        ),
        ctaLabel: tr(locale, 'Abunə Ol', 'Subscribe', 'Подписаться'),
      };
    case 'section_divider':
      return {
        ...base,
        title: null,
        badgeText: null,
        variantStyle: 'hairline',
      };
    case 'section_spacer':
      return {
        ...base,
        title: null,
        variantStyle: 'md',
      };
    case 'cta_button':
      return {
        ...base,
        title: tr(locale, 'Kampaniyalar', 'Promotions', 'Акции'),
        ctaLabel: tr(locale, 'Fürsətlər', 'Deals', 'Скидки'),
        ctaUrl: '#catalog',
      };
    case 'trust_strip':
      return {
        ...base,
        title: tr(
          locale,
          'Sürətli çatdırılma · Rəsmi zəmanət · Asan geri qaytarma',
          'Fast delivery · Official warranty · Easy returns',
          'Быстрая доставка · Официальная гарантия · Простой возврат',
        ),
      };
    case 'usage_guide':
      return {
        ...base,
        title: tr(locale, 'İstifadə və Qulluq Bələdçisi', 'Usage & Care Guide', 'Руководство по уходу'),
        bodyText: tr(
          locale,
          'Məhsulun uzunömürlü olması üçün qablaşdırmadakı tövsiyələrə əməl edin və rütubətsiz mühitdə saxlayın.',
          'Follow the care instructions on the packaging and store in a dry place for lasting quality.',
          'Для долговечности изделия следуйте рекомендациям на упаковке и храните в сухом месте.',
        ),
      };
    case 'sidebar_promo_card':
      return {
        ...base,
        badgeText: tr(locale, 'KAMPANİYA', 'PROMO', 'АКЦИЯ'),
        title: tr(
          locale,
          '150 AZN-dən yuxarı sifarişlərdə pulsuz kuryer',
          'Free courier delivery on orders over 150 AZN',
          'Бесплатная доставка курьером от 150 AZN',
        ),
        subtitle: tr(
          locale,
          'Bakı daxili eyni gün və ya növbəti gün çatdırılma.',
          'Same-day or next-day delivery across Baku.',
          'Доставка по Баку в тот же или на следующий день.',
        ),
      };
    case 'cart_coupon_hint':
      return {
        ...base,
        title: tr(locale, 'Promo kodunuz var?', 'Have a promo code?', 'Есть промокод?'),
        subtitle: tr(
          locale,
          'Sifariş rəsmiləşdirmə mərhələsində endirim kodunu tətbiq edə bilərsiniz.',
          'You can apply your discount code at checkout.',
          'Вы сможете применить код скидки при оформлении заказа.',
        ),
      };
    case 'cart_upsell_strip':
      return {
        ...base,
        title: tr(locale, 'Səbətinizə uyğun əlavələr', 'Recommended for your cart', 'Дополнения к корзине'),
      };
    case 'brand_about_column':
      return {
        ...base,
        title: tr(locale, 'Mağaza Haqqında', 'About Store', 'О магазине'),
        bodyText: tr(
          locale,
          'Keyfiyyətli məhsullar, şəffaf qiymətlər və sürətli müştəri dəstəyi.',
          'Quality products, transparent pricing, and fast customer support.',
          'Качественные товары, прозрачные цены и быстрая поддержка клиентов.',
        ),
      };
    case 'footer_nav_column':
      return {
        ...base,
        title: tr(locale, 'Faydalı Keçidlər', 'Quick Links', 'Полезные ссылки'),
      };
    case 'contact_hours_column':
      return {
        ...base,
        title: tr(locale, 'Əlaqə və Dəstək', 'Contact & Support', 'Контакты и поддержка'),
      };
    case 'payment_badges_column':
      return {
        ...base,
        title: tr(locale, 'Ödəniş və Zəmanət', 'Payment & Warranty', 'Оплата и гарантия'),
        bodyText: tr(
          locale,
          'Qapıda nağd ödəniş, kartla köçürmə və təhlükəsiz sifariş izləmə.',
          'Cash on delivery, card transfer, and secure order tracking.',
          'Оплата наличными при получении, переводом на карту и отслеживание заказа.',
        ),
      };
    default:
      return base;
  }
}

function buildDefaultHeaderBlocks(locale: Locale): {
  left: SemanticBlockConfig[];
  center: SemanticBlockConfig[];
  right: SemanticBlockConfig[];
} {
  return {
    left: [
      createSemanticBlock('logo', 'hdr-logo', locale),
      createSemanticBlock('catalog_button', 'hdr-catalog', locale),
    ],
    center: [
      createSemanticBlock('search_bar', 'hdr-search', locale),
      createSemanticBlock('header_filters', 'hdr-filters', locale),
      createSemanticBlock('nav_links', 'hdr-nav', locale),
    ],
    right: [
      createSemanticBlock('help_trigger', 'hdr-help', locale),
      createSemanticBlock('language_switcher', 'hdr-lang', locale),
      createSemanticBlock('account_trigger', 'hdr-account', locale),
      createSemanticBlock('wishlist_trigger', 'hdr-wishlist', locale),
      createSemanticBlock('cart_trigger', 'hdr-cart', locale),
    ],
  };
}

function buildDefaultMainSections(
  doc: StoreConfigDocument | null | undefined,
  locale: Locale,
): SemanticBlockConfig[] {
  const hasBanners = Boolean(doc?.modules.banners && (doc?.banners ?? []).some((b) => b.enabled));
  const hasBrands = Boolean(doc?.modules.brands);
  return [
    ...(hasBanners ? [createSemanticBlock('hero_banner', 'main-hero', locale)] : []),
    ...(hasBrands ? [createSemanticBlock('brand_marquee', 'main-brands', locale)] : []),
    createSemanticBlock('catalog_explorer', 'main-catalog', locale),
  ];
}

function buildDefaultPdpBlocks(locale: Locale): SemanticBlockConfig[] {
  return [
    createSemanticBlock('breadcrumb_trail', 'pdp-breadcrumb', locale),
    createSemanticBlock('product_summary', 'pdp-summary', locale),
    createSemanticBlock('variant_selector', 'pdp-variants', locale),
    createSemanticBlock('buy_actions', 'pdp-buy', locale),
    createSemanticBlock('trust_strip', 'pdp-trust', locale),
    createSemanticBlock('spec_table', 'pdp-specs', locale),
    createSemanticBlock('reviews_section', 'pdp-reviews', locale),
    createSemanticBlock('related_products', 'pdp-related', locale),
  ];
}

function buildDefaultSidebarBlocks(locale: Locale): SemanticBlockConfig[] {
  return [
    createSemanticBlock('sidebar_search', 'side-search', locale),
    createSemanticBlock('filter_group', 'side-filters', locale),
  ];
}

function buildDefaultCartDrawerBlocks(
  doc: StoreConfigDocument | null | undefined,
  locale: Locale,
): SemanticBlockConfig[] {
  const freeOver = (doc?.shippingMethods ?? [])
    .filter((m) => m.enabled && typeof m.freeOverAmount === 'number' && m.freeOverAmount > 0)
    .map((m) => m.freeOverAmount as number)
    .sort((a, b) => a - b)[0];

  const shippingBar = createSemanticBlock('cart_free_shipping_bar', 'drawer-shipping', locale);
  shippingBar.thresholdAmount = freeOver ?? 150;
  shippingBar.enabled = Boolean(doc?.modules.shipping || freeOver);

  const couponHint = createSemanticBlock('cart_coupon_hint', 'drawer-coupon', locale);
  couponHint.enabled = Boolean(doc?.modules.coupons);

  return [
    shippingBar,
    createSemanticBlock('cart_items_list', 'drawer-items', locale),
    couponHint,
    createSemanticBlock('cart_upsell_strip', 'drawer-upsell', locale),
    createSemanticBlock('cart_summary_footer', 'drawer-summary', locale),
  ];
}

function buildDefaultFooterBlocks(locale: Locale, storeName?: string): SemanticBlockConfig[] {
  const brand = createSemanticBlock('brand_about_column', 'ftr-brand', locale);
  if (storeName) {
    brand.title = storeName;
  }
  return [
    brand,
    createSemanticBlock('footer_nav_column', 'ftr-nav', locale),
    createSemanticBlock('contact_hours_column', 'ftr-contact', locale),
    createSemanticBlock('payment_badges_column', 'ftr-payment', locale),
  ];
}

function deriveSidebarPosition(doc?: StoreConfigDocument | null): SidebarPositionOption {
  const active = new Set((doc?.layout.activeSlots ?? []).map((s) => s.toLowerCase()));
  const hasLeft = active.has('left_sidebar');
  const hasRight = active.has('right_sidebar');
  if (hasLeft && hasRight) return 'both';
  if (hasRight) return 'right';
  if (hasLeft) return 'left';
  return 'left';
}

export function resolveSemanticLayout(
  doc: StoreConfigDocument | null | undefined,
  storeName?: string,
  locale: Locale = useLocaleStore.getState().locale,
): SemanticLayoutConfig {
  const existing = doc?.semanticLayout;
  const defaultHeader = buildDefaultHeaderBlocks(locale);
  const defaultMain = buildDefaultMainSections(doc, locale);
  const defaultPdp = buildDefaultPdpBlocks(locale);
  const defaultSidebar = buildDefaultSidebarBlocks(locale);
  const defaultDrawer = buildDefaultCartDrawerBlocks(doc, locale);
  const defaultFooter = buildDefaultFooterBlocks(locale, storeName);

  if (!existing) {
    return {
      header: {
        announcementEnabled: false,
        announcementText: tr(
          locale,
          '150 AZN-dən yuxarı sifarişlərdə ölkədaxili pulsuz çatdırılma',
          'Free nationwide delivery on orders over 150 AZN',
          'Бесплатная доставка по стране при заказе от 150 AZN',
        ),
        announcementCtaLabel: null,
        announcementCtaUrl: null,
        height: 'standard',
        heightPx: null,
        maxWidthPx: null,
        paddingX: null,
        sticky: true,
        glass: Boolean(doc?.theme?.effects?.enableGlassmorphism),
        showCategoryRibbon: true,
        layoutVariant: 'classic',
        transparentOverlay: false,
        announcementMessages: null,
        announcementIntervalSec: 4,
        enableMegaMenu: false,
        leftBlocks: defaultHeader.left,
        centerBlocks: defaultHeader.center,
        rightBlocks: defaultHeader.right,
      },
      main: {
        maxWidthPx: null,
        sectionGapPx: null,
        paddingY: null,
        sections: defaultMain,
      },
      pdp: {
        galleryLayout: 'thumbnails_bottom',
        maxWidthPx: null,
        galleryWidthPercent: null,
        blocks: defaultPdp,
      },
      aside: {
        sidebarPosition: deriveSidebarPosition(doc),
        sidebarWidthPx: null,
        cartDrawerWidthPx: null,
        sidebarBlocks: defaultSidebar,
        cartDrawerBlocks: defaultDrawer,
      },
      footer: {
        columnsDesktop: 4,
        tone: 'surface',
        maxWidthPx: null,
        paddingY: null,
        copyrightText: null,
        showPoweredBy: true,
        blocks: defaultFooter,
      },
    };
  }

  return {
    header: {
      announcementEnabled: Boolean(existing.header?.announcementEnabled),
      announcementText: existing.header?.announcementText ?? null,
      announcementCtaLabel: existing.header?.announcementCtaLabel ?? null,
      announcementCtaUrl: existing.header?.announcementCtaUrl ?? null,
      height: existing.header?.height ?? 'standard',
      heightPx: clampOptionalInt(
        existing.header?.heightPx,
        ZONE_DIMENSION_BOUNDS.headerHeightPx.min,
        ZONE_DIMENSION_BOUNDS.headerHeightPx.max,
      ),
      maxWidthPx: clampOptionalInt(
        existing.header?.maxWidthPx,
        ZONE_DIMENSION_BOUNDS.headerMaxWidthPx.min,
        ZONE_DIMENSION_BOUNDS.headerMaxWidthPx.max,
      ),
      paddingX: clampOptionalInt(
        existing.header?.paddingX,
        ZONE_DIMENSION_BOUNDS.headerPaddingX.min,
        ZONE_DIMENSION_BOUNDS.headerPaddingX.max,
      ),
      sticky: existing.header?.sticky ?? true,
      glass: existing.header?.glass ?? false,
      showCategoryRibbon: existing.header?.showCategoryRibbon ?? true,
      layoutVariant: existing.header?.layoutVariant ?? 'classic',
      transparentOverlay: existing.header?.transparentOverlay ?? false,
      announcementMessages: existing.header?.announcementMessages ?? null,
      announcementIntervalSec: existing.header?.announcementIntervalSec ?? null,
      enableMegaMenu: existing.header?.enableMegaMenu ?? false,
      utilityBarEnabled: Boolean(existing.header?.utilityBarEnabled),
      utilityPhone: existing.header?.utilityPhone ?? null,
      utilityLocation: existing.header?.utilityLocation ?? null,
      utilityLinks: existing.header?.utilityLinks ?? null,
      megaMenuPromoTitle: existing.header?.megaMenuPromoTitle ?? null,
      megaMenuPromoSubtitle: existing.header?.megaMenuPromoSubtitle ?? null,
      megaMenuPromoCtaLabel: existing.header?.megaMenuPromoCtaLabel ?? null,
      megaMenuPromoCtaUrl: existing.header?.megaMenuPromoCtaUrl ?? null,
      backgroundImageUrl: existing.header?.backgroundImageUrl ?? null,
      backgroundVideoUrl: existing.header?.backgroundVideoUrl ?? null,
      backgroundOverlayOpacity: existing.header?.backgroundOverlayOpacity ?? null,
      leftBlocks: existing.header?.leftBlocks?.length
        ? existing.header.leftBlocks
        : defaultHeader.left,
      centerBlocks: existing.header?.centerBlocks?.length
        ? existing.header.centerBlocks
        : defaultHeader.center,
      rightBlocks: existing.header?.rightBlocks?.length
        ? existing.header.rightBlocks
        : defaultHeader.right,
    },
    main: {
      maxWidthPx: clampOptionalInt(
        existing.main?.maxWidthPx,
        ZONE_DIMENSION_BOUNDS.mainMaxWidthPx.min,
        ZONE_DIMENSION_BOUNDS.mainMaxWidthPx.max,
      ),
      sectionGapPx: clampOptionalInt(
        existing.main?.sectionGapPx,
        ZONE_DIMENSION_BOUNDS.mainSectionGapPx.min,
        ZONE_DIMENSION_BOUNDS.mainSectionGapPx.max,
      ),
      paddingY: clampOptionalInt(
        existing.main?.paddingY,
        ZONE_DIMENSION_BOUNDS.mainPaddingY.min,
        ZONE_DIMENSION_BOUNDS.mainPaddingY.max,
      ),
      sections: existing.main?.sections?.length
        ? existing.main.sections
        : defaultMain,
    },
    pdp: {
      galleryLayout: existing.pdp?.galleryLayout ?? 'thumbnails_bottom',
      maxWidthPx: clampOptionalInt(
        existing.pdp?.maxWidthPx,
        ZONE_DIMENSION_BOUNDS.pdpMaxWidthPx.min,
        ZONE_DIMENSION_BOUNDS.pdpMaxWidthPx.max,
      ),
      galleryWidthPercent: clampOptionalInt(
        existing.pdp?.galleryWidthPercent,
        ZONE_DIMENSION_BOUNDS.pdpGalleryWidthPercent.min,
        ZONE_DIMENSION_BOUNDS.pdpGalleryWidthPercent.max,
      ),
      blocks: existing.pdp?.blocks?.length ? existing.pdp.blocks : defaultPdp,
    },
    aside: {
      sidebarPosition: existing.aside?.sidebarPosition ?? deriveSidebarPosition(doc),
      sidebarWidthPx: clampOptionalInt(
        existing.aside?.sidebarWidthPx,
        ZONE_DIMENSION_BOUNDS.sidebarWidthPx.min,
        ZONE_DIMENSION_BOUNDS.sidebarWidthPx.max,
      ),
      cartDrawerWidthPx: clampOptionalInt(
        existing.aside?.cartDrawerWidthPx,
        ZONE_DIMENSION_BOUNDS.cartDrawerWidthPx.min,
        ZONE_DIMENSION_BOUNDS.cartDrawerWidthPx.max,
      ),
      sidebarBlocks: existing.aside?.sidebarBlocks?.length
        ? existing.aside.sidebarBlocks
        : defaultSidebar,
      cartDrawerBlocks: existing.aside?.cartDrawerBlocks?.length
        ? existing.aside.cartDrawerBlocks
        : defaultDrawer,
    },
    footer: {
      columnsDesktop: existing.footer?.columnsDesktop ?? 4,
      tone: existing.footer?.tone ?? 'surface',
      maxWidthPx: clampOptionalInt(
        existing.footer?.maxWidthPx,
        ZONE_DIMENSION_BOUNDS.footerMaxWidthPx.min,
        ZONE_DIMENSION_BOUNDS.footerMaxWidthPx.max,
      ),
      paddingY: clampOptionalInt(
        existing.footer?.paddingY,
        ZONE_DIMENSION_BOUNDS.footerPaddingY.min,
        ZONE_DIMENSION_BOUNDS.footerPaddingY.max,
      ),
      copyrightText: existing.footer?.copyrightText ?? null,
      showPoweredBy: existing.footer?.showPoweredBy ?? true,
      backgroundImageUrl: existing.footer?.backgroundImageUrl ?? null,
      backgroundVideoUrl: existing.footer?.backgroundVideoUrl ?? null,
      backgroundOverlayOpacity: existing.footer?.backgroundOverlayOpacity ?? null,
      blocks: existing.footer?.blocks?.length
        ? existing.footer.blocks
        : defaultFooter,
    },
  };
}
