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
  'promo_split',
  'category_bento',
  'brand_marquee',
  'trust_badges',
  'featured_products',
  'catalog_explorer',
  'faq_accordion',
  'newsletter_cta',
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
}

export const SEMANTIC_BLOCK_CATALOG: readonly SemanticBlockCatalogItem[] = [
  {
    type: 'logo',
    zone: 'header',
    required: true,
    singleton: true,
    az: { title: 'Mağaza Loqosu', description: 'Brend nişanı və mağaza adı' },
    en: { title: 'Store Logo', description: 'Brand mark and store title link' },
  },
  {
    type: 'catalog_button',
    zone: 'header',
    required: false,
    singleton: true,
    az: { title: 'Kataloq Düyməsi', description: 'Bütün məhsullara sürətli keçid' },
    en: { title: 'Catalog Button', description: 'Quick reset to all catalog products' },
  },
  {
    type: 'search_bar',
    zone: 'header',
    required: false,
    singleton: true,
    az: { title: 'Axtarış Qutusu', description: 'Header içi kataloq axtarışı' },
    en: { title: 'Search Bar', description: 'Inline catalog search input' },
  },
  {
    type: 'nav_links',
    zone: 'header',
    required: false,
    singleton: true,
    az: { title: 'Naviqasiya Menyu', description: 'Xüsusi səhifə və kateqoriya keçidləri' },
    en: { title: 'Navigation Links', description: 'Configured header navigation links' },
  },
  {
    type: 'header_filters',
    zone: 'header',
    required: false,
    singleton: true,
    az: { title: 'Header Filtrləri', description: 'Üst başlıqdakı sürətli filtr widget-i' },
    en: { title: 'Header Filters', description: 'Compact filter widgets placed in header' },
  },
  {
    type: 'help_trigger',
    zone: 'header',
    required: false,
    singleton: true,
    az: { title: 'Bələdçi (F1)', description: 'İnteraktiv bələdçi rejimi açarı' },
    en: { title: 'Help Guide (F1)', description: 'Interactive overlay guide toggle' },
  },
  {
    type: 'language_switcher',
    zone: 'header',
    required: false,
    singleton: true,
    az: { title: 'Dil Seçimi (AZ/EN)', description: 'Vitrin dili keçid düyməsi' },
    en: { title: 'Language Switcher', description: 'Storefront AZ/EN toggle' },
  },
  {
    type: 'account_trigger',
    zone: 'header',
    required: false,
    singleton: true,
    az: { title: 'Müştəri Kabineti', description: 'Müştəri profili və sifarişlərə keçid' },
    en: { title: 'Customer Account', description: 'Link to customer portal' },
  },
  {
    type: 'wishlist_trigger',
    zone: 'header',
    required: false,
    singleton: true,
    az: { title: 'Seçilmişlər', description: 'Sevimlilər siyahısı drawer düyməsi' },
    en: { title: 'Wishlist Trigger', description: 'Opens saved items drawer' },
  },
  {
    type: 'cart_trigger',
    zone: 'header',
    required: true,
    singleton: true,
    az: { title: 'Səbət Düyməsi', description: 'Canlı sayğaclı səbət drawer açarı' },
    en: { title: 'Cart Trigger', description: 'Cart drawer button with live badge' },
  },
  {
    type: 'cta_button',
    zone: 'header',
    required: false,
    singleton: false,
    az: { title: 'Xüsusi CTA Düymə', description: 'Kampaniya və ya xüsusi keçid düyməsi' },
    en: { title: 'Custom CTA Button', description: 'Promotional action button in header' },
  },

  {
    type: 'hero_banner',
    zone: 'main',
    required: false,
    singleton: false,
    az: { title: 'Hero Banner', description: 'Əsas vitrin kampaniya və başlıq zolağı' },
    en: { title: 'Hero Banner', description: 'Primary storefront showcase hero' },
  },
  {
    type: 'promo_split',
    zone: 'main',
    required: false,
    singleton: false,
    az: { title: 'İkili Promo Bölməsi', description: 'Mətn + vizual və ya aksiyalı split kart' },
    en: { title: 'Promo Split', description: 'Two-column spotlight promotion card' },
  },
  {
    type: 'category_bento',
    zone: 'main',
    required: false,
    singleton: true,
    az: { title: 'Kateqoriya Bento Şəbəkəsi', description: 'Kateqoriyalar üçün vizual seçim kartları' },
    en: { title: 'Category Bento Grid', description: 'Visual category quick-filter tiles' },
  },
  {
    type: 'brand_marquee',
    zone: 'main',
    required: false,
    singleton: true,
    az: { title: 'Brendlər Zolağı', description: 'Aktiv brendlər üzrə sürətli filtr zolağı' },
    en: { title: 'Brand Marquee', description: 'Interactive active brands strip' },
  },
  {
    type: 'trust_badges',
    zone: 'main',
    required: false,
    singleton: false,
    az: { title: 'Güvən Göstəriciləri', description: 'Çatdırılma, zəmanət və dəstək sütunları' },
    en: { title: 'Trust Badges', description: 'Shipping, warranty and service highlights' },
  },
  {
    type: 'featured_products',
    zone: 'main',
    required: false,
    singleton: false,
    az: { title: 'Seçilmiş Məhsullar', description: 'Vitrinin önə çıxarılan məhsul vitrini' },
    en: { title: 'Featured Products', description: 'Curated top-row product showcase' },
  },
  {
    type: 'catalog_explorer',
    zone: 'main',
    required: true,
    singleton: true,
    az: { title: 'Əsas Kataloq və Filtrlər', description: 'Dinamik məhsul şəbəkəsi, sıralama və yan panellər' },
    en: { title: 'Catalog Explorer', description: 'Full filterable catalog grid and sidebars' },
  },
  {
    type: 'faq_accordion',
    zone: 'main',
    required: false,
    singleton: true,
    az: { title: 'Tez-tez Verilən Suallar', description: 'Açılıb-bağlanan FAQ məlumat bloku' },
    en: { title: 'FAQ Accordion', description: 'Expandable store FAQ items' },
  },
  {
    type: 'newsletter_cta',
    zone: 'main',
    required: false,
    singleton: false,
    az: { title: 'Xəbər Bülleteni / Abunəlik', description: 'Yeni gələn məhsullar üçün əlaqə zolağı' },
    en: { title: 'Newsletter CTA', description: 'Email updates and drop notifications' },
  },

  {
    type: 'breadcrumb_trail',
    zone: 'pdp',
    required: false,
    singleton: true,
    az: { title: 'Breadcrumb Yolu', description: 'Kataloqa geri dönüş naviqasiya zolağı' },
    en: { title: 'Breadcrumb Trail', description: 'Back-to-catalog navigation path' },
  },
  {
    type: 'product_summary',
    zone: 'pdp',
    required: true,
    singleton: true,
    az: { title: 'Başlıq, SKU və Qiymət', description: 'Məhsul adı, stok, qiymət və endirim bloku' },
    en: { title: 'Product Summary', description: 'Title, SKU, stock badge and pricing' },
  },
  {
    type: 'variant_selector',
    zone: 'pdp',
    required: false,
    singleton: true,
    az: { title: 'Variant Seçici', description: 'Ölçü, həcm və ya rəng variant pill-ləri' },
    en: { title: 'Variant Selector', description: 'Interactive product variant options' },
  },
  {
    type: 'buy_actions',
    zone: 'pdp',
    required: true,
    singleton: true,
    az: { title: 'Miqdar və Səbətə At', description: 'Say seçicisi, əsas alış və sevimlilər düyməsi' },
    en: { title: 'Buy Actions', description: 'Quantity stepper, add-to-cart and wishlist' },
  },
  {
    type: 'trust_strip',
    zone: 'pdp',
    required: false,
    singleton: false,
    az: { title: 'Çatdırılma & Zəmanət Zolağı', description: 'Alış qutusu altında güvən zəmanəti' },
    en: { title: 'PDP Trust Strip', description: 'Shipping and warranty reassurance strip' },
  },
  {
    type: 'spec_table',
    zone: 'pdp',
    required: false,
    singleton: true,
    az: { title: 'Dinamik Xüsusiyyət Cədvəli', description: 'Atribut dəyərlərinin texniki/detal cədvəli' },
    en: { title: 'Specification Table', description: 'Structured dynamic attribute values' },
  },
  {
    type: 'usage_guide',
    zone: 'pdp',
    required: false,
    singleton: false,
    az: { title: 'İstifadə / Ölçü Bələdçisi', description: 'Qulluq, ölçü və ya quraşdırma qeydləri' },
    en: { title: 'Usage & Sizing Guide', description: 'Expandable sizing, care or tech notes' },
  },
  {
    type: 'reviews_section',
    zone: 'pdp',
    required: false,
    singleton: true,
    az: { title: 'Müştəri Rəyləri', description: 'Reytinq və şərhlər bölməsi' },
    en: { title: 'Customer Reviews', description: 'Verified product ratings and reviews' },
  },
  {
    type: 'related_products',
    zone: 'pdp',
    required: false,
    singleton: true,
    az: { title: 'Oxşar Məhsullar', description: 'Kataloqdan əlaqəli tövsiyə kartları' },
    en: { title: 'Related Products', description: 'Recommended complementary products' },
  },

  {
    type: 'sidebar_search',
    zone: 'sidebar',
    required: false,
    singleton: true,
    az: { title: 'Yan Panel Axtarışı', description: 'Sidebar daxili açar söz axtarış sahəsi' },
    en: { title: 'Sidebar Search', description: 'Search input rendered inside sidebar' },
  },
  {
    type: 'filter_group',
    zone: 'sidebar',
    required: true,
    singleton: true,
    az: { title: 'Dinamik Filtr Qrupu', description: 'Konfiqurasiya edilmiş bütün sidebar filtrləri' },
    en: { title: 'Dynamic Filter Group', description: 'Configured sidebar facet filter widgets' },
  },
  {
    type: 'sidebar_promo_card',
    zone: 'sidebar',
    required: false,
    singleton: false,
    az: { title: 'Yan Panel Kampaniya Kartı', description: 'Endirim və ya çatdırılma aksiyası kartı' },
    en: { title: 'Sidebar Promo Card', description: 'Highlighted callout card below filters' },
  },

  {
    type: 'cart_free_shipping_bar',
    zone: 'cart_drawer',
    required: false,
    singleton: true,
    az: { title: 'Pulsuz Çatdırılma Hədəf Zolağı', description: 'Məbləğə görə canlı çatdırılma irəliləyişi' },
    en: { title: 'Free Shipping Progress Bar', description: 'Dynamic threshold progress bar' },
  },
  {
    type: 'cart_items_list',
    zone: 'cart_drawer',
    required: true,
    singleton: true,
    az: { title: 'Səbət Məhsulları Siyahısı', description: 'Miqdar dəyişimi və silmə düymələri' },
    en: { title: 'Cart Items List', description: 'Scrollable cart items with steppers' },
  },
  {
    type: 'cart_coupon_hint',
    zone: 'cart_drawer',
    required: false,
    singleton: true,
    az: { title: 'Promo Kod Xatırlatması', description: 'Checkout-da kupon istifadəsi haqqında qeyd' },
    en: { title: 'Coupon Reminder Strip', description: 'Subtle promo code notice banner' },
  },
  {
    type: 'cart_upsell_strip',
    zone: 'cart_drawer',
    required: false,
    singleton: true,
    az: { title: 'Səbət İçi Tövsiyələr (Upsell)', description: '1 kliklə səbətə əlavə olunan məhsul təklifi' },
    en: { title: 'Cart Upsell Strip', description: 'One-click complementary product suggestion' },
  },
  {
    type: 'cart_summary_footer',
    zone: 'cart_drawer',
    required: true,
    singleton: true,
    az: { title: 'Cəmi və Checkout Düyməsi', description: 'Yekun məbləğ və sifariş keçid düymələri' },
    en: { title: 'Cart Summary Footer', description: 'Subtotal, total and checkout action' },
  },

  {
    type: 'brand_about_column',
    zone: 'footer',
    required: false,
    singleton: true,
    az: { title: 'Brend Haqqında Sütun', description: 'Mağaza haqqında qısa təsvir və şüar' },
    en: { title: 'Brand About Column', description: 'Store identity and short mission copy' },
  },
  {
    type: 'footer_nav_column',
    zone: 'footer',
    required: false,
    singleton: false,
    az: { title: 'Sürətli Keçidlər Sütunu', description: 'Kataloq, izləmə və xüsusi səhifə linkləri' },
    en: { title: 'Footer Navigation Column', description: 'Helpful storefront navigation links' },
  },
  {
    type: 'contact_hours_column',
    zone: 'footer',
    required: false,
    singleton: true,
    az: { title: 'Əlaqə və İş Saatları', description: 'Telefon, WhatsApp, email və iş rejimi' },
    en: { title: 'Contact & Working Hours', description: 'Support channels and schedule' },
  },
  {
    type: 'payment_badges_column',
    zone: 'footer',
    required: false,
    singleton: true,
    az: { title: 'Ödəniş və Təhlükəsizlik Nişanları', description: 'Qəbul olunan ödəniş üsulları bloku' },
    en: { title: 'Payment & Trust Badges', description: 'Accepted payment methods summary' },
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
): SemanticBlockConfig {
  const catalogEntry = SEMANTIC_BLOCK_CATALOG.find((item) => item.type === type);
  const id = idOverride ?? nextBlockId(type.replace(/[^a-z0-9]/gi, '-'));
  const base: SemanticBlockConfig = {
    id,
    type,
    title: type === 'breadcrumb_trail' ? null : (catalogEntry?.az.title ?? null),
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
        badgeText: 'YENİ KOLLEKSİYA',
        title: 'Seçilmiş Vitrin Kolleksiyası',
        subtitle: 'Sürətli çatdırılma, rəsmi zəmanət və çevik seçim imkanı.',
        ctaLabel: 'Kataloqa Bax',
        ctaUrl: '#catalog',
      };
    case 'promo_split':
      return {
        ...base,
        badgeText: 'HƏFTƏNİN TƏKLİFİ',
        title: 'Bütün sifarişlərdə xüsusi fürsət',
        subtitle: 'Komplekt seçimlər və seçilmiş məhsullarda əlavə üstünlüklər.',
        ctaLabel: 'İndi Yoxla',
        ctaUrl: '#catalog',
      };
    case 'trust_badges':
      return {
        ...base,
        title: 'Niyə Bizim Mağaza?',
        subtitle: 'Hər sifarişdə sürət, şəffaflıq və tam dəstək.',
      };
    case 'featured_products':
      return {
        ...base,
        title: 'Önə Çıxan Məhsullar',
        subtitle: 'Müştərilərin ən çox seçdiyi modellər',
        columnsDesktop: 4,
      };
    case 'faq_accordion':
      return {
        ...base,
        title: 'Tez-tez Verilən Suallar',
        subtitle: 'Çatdırılma, ödəniş və zəmanət haqqında ətraflı məlumat.',
      };
    case 'newsletter_cta':
      return {
        ...base,
        badgeText: 'YENİLİKLƏR',
        title: 'Yeni məhsul və kampaniyalardan ilk siz xəbər tutun',
        subtitle: 'Endirim kodları və xüsusi buraxılışlar barədə dərhal bildiriş alın.',
        ctaLabel: 'Abunə Ol',
      };
    case 'cta_button':
      return {
        ...base,
        title: 'Kampaniyalar',
        ctaLabel: 'Fürsətlər',
        ctaUrl: '#catalog',
      };
    case 'trust_strip':
      return {
        ...base,
        title: 'Sürətli çatdırılma · Rəsmi zəmanət · Asan geri qaytarma',
      };
    case 'usage_guide':
      return {
        ...base,
        title: 'İstifadə və Qulluq Bələdçisi',
        bodyText: 'Məhsulun uzunömürlü olması üçün qablaşdırmadakı tövsiyələrə əməl edin və rütubətsiz mühitdə saxlayın.',
      };
    case 'sidebar_promo_card':
      return {
        ...base,
        badgeText: 'KAMPANİYA',
        title: '150 AZN-dən yuxarı sifarişlərdə pulsuz kuryer',
        subtitle: 'Bakı daxili eyni gün və ya növbəti gün çatdırılma.',
      };
    case 'cart_coupon_hint':
      return {
        ...base,
        title: 'Promo kodunuz var?',
        subtitle: 'Sifariş rəsmiləşdirmə mərhələsində endirim kodunu tətbiq edə bilərsiniz.',
      };
    case 'cart_upsell_strip':
      return {
        ...base,
        title: 'Səbətinizə uyğun əlavələr',
      };
    case 'brand_about_column':
      return {
        ...base,
        title: 'Mağaza Haqqında',
        bodyText: 'Keyfiyyətli məhsullar, şəffaf qiymətlər və sürətli müştəri dəstəyi.',
      };
    case 'footer_nav_column':
      return {
        ...base,
        title: 'Faydalı Keçidlər',
      };
    case 'contact_hours_column':
      return {
        ...base,
        title: 'Əlaqə və Dəstək',
      };
    case 'payment_badges_column':
      return {
        ...base,
        title: 'Ödəniş və Zəmanət',
        bodyText: 'Qapıda nağd ödəniş, kartla köçürmə və təhlükəsiz sifariş izləmə.',
      };
    default:
      return base;
  }
}

function buildDefaultHeaderBlocks(): {
  left: SemanticBlockConfig[];
  center: SemanticBlockConfig[];
  right: SemanticBlockConfig[];
} {
  return {
    left: [
      createSemanticBlock('logo', 'hdr-logo'),
      createSemanticBlock('catalog_button', 'hdr-catalog'),
    ],
    center: [
      createSemanticBlock('search_bar', 'hdr-search'),
      createSemanticBlock('header_filters', 'hdr-filters'),
      createSemanticBlock('nav_links', 'hdr-nav'),
    ],
    right: [
      createSemanticBlock('help_trigger', 'hdr-help'),
      createSemanticBlock('language_switcher', 'hdr-lang'),
      createSemanticBlock('account_trigger', 'hdr-account'),
      createSemanticBlock('wishlist_trigger', 'hdr-wishlist'),
      createSemanticBlock('cart_trigger', 'hdr-cart'),
    ],
  };
}

function buildDefaultMainSections(doc?: StoreConfigDocument | null): SemanticBlockConfig[] {
  const hasBanners = Boolean(doc?.modules.banners && (doc?.banners ?? []).some((b) => b.enabled));
  const hasBrands = Boolean(doc?.modules.brands);
  return [
    ...(hasBanners ? [createSemanticBlock('hero_banner', 'main-hero')] : []),
    ...(hasBrands ? [createSemanticBlock('brand_marquee', 'main-brands')] : []),
    createSemanticBlock('catalog_explorer', 'main-catalog'),
  ];
}

function buildDefaultPdpBlocks(): SemanticBlockConfig[] {
  return [
    createSemanticBlock('breadcrumb_trail', 'pdp-breadcrumb'),
    createSemanticBlock('product_summary', 'pdp-summary'),
    createSemanticBlock('variant_selector', 'pdp-variants'),
    createSemanticBlock('buy_actions', 'pdp-buy'),
    createSemanticBlock('trust_strip', 'pdp-trust'),
    createSemanticBlock('spec_table', 'pdp-specs'),
    createSemanticBlock('reviews_section', 'pdp-reviews'),
    createSemanticBlock('related_products', 'pdp-related'),
  ];
}

function buildDefaultSidebarBlocks(): SemanticBlockConfig[] {
  return [
    createSemanticBlock('sidebar_search', 'side-search'),
    createSemanticBlock('filter_group', 'side-filters'),
  ];
}

function buildDefaultCartDrawerBlocks(
  doc?: StoreConfigDocument | null,
): SemanticBlockConfig[] {
  const freeOver = (doc?.shippingMethods ?? [])
    .filter((m) => m.enabled && typeof m.freeOverAmount === 'number' && m.freeOverAmount > 0)
    .map((m) => m.freeOverAmount as number)
    .sort((a, b) => a - b)[0];

  const shippingBar = createSemanticBlock('cart_free_shipping_bar', 'drawer-shipping');
  shippingBar.thresholdAmount = freeOver ?? 150;
  shippingBar.enabled = Boolean(doc?.modules.shipping || freeOver);

  const couponHint = createSemanticBlock('cart_coupon_hint', 'drawer-coupon');
  couponHint.enabled = Boolean(doc?.modules.coupons);

  return [
    shippingBar,
    createSemanticBlock('cart_items_list', 'drawer-items'),
    couponHint,
    createSemanticBlock('cart_upsell_strip', 'drawer-upsell'),
    createSemanticBlock('cart_summary_footer', 'drawer-summary'),
  ];
}

function buildDefaultFooterBlocks(storeName?: string): SemanticBlockConfig[] {
  const brand = createSemanticBlock('brand_about_column', 'ftr-brand');
  if (storeName) {
    brand.title = storeName;
  }
  return [
    brand,
    createSemanticBlock('footer_nav_column', 'ftr-nav'),
    createSemanticBlock('contact_hours_column', 'ftr-contact'),
    createSemanticBlock('payment_badges_column', 'ftr-payment'),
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
): SemanticLayoutConfig {
  const existing = doc?.semanticLayout;
  const defaultHeader = buildDefaultHeaderBlocks();
  const defaultMain = buildDefaultMainSections(doc);
  const defaultPdp = buildDefaultPdpBlocks();
  const defaultSidebar = buildDefaultSidebarBlocks();
  const defaultDrawer = buildDefaultCartDrawerBlocks(doc);
  const defaultFooter = buildDefaultFooterBlocks(storeName);

  if (!existing) {
    return {
      header: {
        announcementEnabled: false,
        announcementText: '150 AZN-dən yuxarı sifarişlərdə ölkədaxili pulsuz çatdırılma',
        announcementCtaLabel: null,
        announcementCtaUrl: null,
        height: 'standard',
        sticky: true,
        glass: Boolean(doc?.theme?.effects?.enableGlassmorphism),
        showCategoryRibbon: true,
        leftBlocks: defaultHeader.left,
        centerBlocks: defaultHeader.center,
        rightBlocks: defaultHeader.right,
      },
      main: {
        sections: defaultMain,
      },
      pdp: {
        galleryLayout: 'thumbnails_bottom',
        blocks: defaultPdp,
      },
      aside: {
        sidebarPosition: deriveSidebarPosition(doc),
        sidebarBlocks: defaultSidebar,
        cartDrawerBlocks: defaultDrawer,
      },
      footer: {
        columnsDesktop: 4,
        tone: 'surface',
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
      sticky: existing.header?.sticky ?? true,
      glass: existing.header?.glass ?? false,
      showCategoryRibbon: existing.header?.showCategoryRibbon ?? true,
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
      sections: existing.main?.sections?.length
        ? existing.main.sections
        : defaultMain,
    },
    pdp: {
      galleryLayout: existing.pdp?.galleryLayout ?? 'thumbnails_bottom',
      blocks: existing.pdp?.blocks?.length ? existing.pdp.blocks : defaultPdp,
    },
    aside: {
      sidebarPosition: existing.aside?.sidebarPosition ?? deriveSidebarPosition(doc),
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
      copyrightText: existing.footer?.copyrightText ?? null,
      showPoweredBy: existing.footer?.showPoweredBy ?? true,
      blocks: existing.footer?.blocks?.length
        ? existing.footer.blocks
        : defaultFooter,
    },
  };
}
