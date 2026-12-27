import type {
  FooterToneOption,
  HeaderHeightOption,
  PdpGalleryLayout,
  SemanticBlockConfig,
  SemanticLayoutConfig,
  ShippingMethodConfig,
  SidebarPositionOption,
  StoreConfigDocument,
  ThemeConfig,
} from '@/types/api';
import { THEME_PRESETS } from '@/lib/themeTokens';
import { createSemanticBlock } from '@/lib/semanticLayout';

interface VerticalSemanticBlueprintOptions {
  prefix: string;
  brandTitle: string;
  brandBody: string;
  announcementText: string;
  headerHeight: HeaderHeightOption;
  headerGlass: boolean;
  heroBadge: string;
  heroTitle: string;
  heroSubtitle: string;
  heroCtaLabel: string;
  promoBadge?: string;
  promoTitle?: string;
  promoSubtitle?: string;
  promoCtaLabel?: string;
  featuredTitle: string;
  featuredSubtitle: string;
  featuredCols?: number;
  pdpGalleryLayout: PdpGalleryLayout;
  specTitle: string;
  usageTitle: string;
  usageBody: string;
  sidebarPosition: SidebarPositionOption;
  sidebarPromoBadge: string;
  sidebarPromoTitle: string;
  sidebarPromoSubtitle: string;
  footerTone: FooterToneOption;
  includePromoSplit?: boolean;
  includeBrandMarquee?: boolean;
  includeCategoryBento?: boolean;
  includeTrustBadges?: boolean;
  includeFaq?: boolean;
  includeNewsletter?: boolean;
}

function withBlockText(
  type: string,
  id: string,
  patch: Partial<SemanticBlockConfig>,
): SemanticBlockConfig {
  return {
    ...createSemanticBlock(type, id),
    ...patch,
    ctaUrl: patch.ctaUrl ?? null,
    imageUrl: patch.imageUrl ?? null,
  };
}

function buildVerticalSemanticLayout(
  opts: VerticalSemanticBlueprintOptions,
): SemanticLayoutConfig {
  const p = opts.prefix;
  const mainSections: SemanticBlockConfig[] = [
    withBlockText('hero_banner', `${p}-main-hero`, {
      badgeText: opts.heroBadge,
      title: opts.heroTitle,
      subtitle: opts.heroSubtitle,
      ctaLabel: opts.heroCtaLabel,
      ctaUrl: null,
    }),
  ];

  if (opts.includePromoSplit && opts.promoTitle) {
    mainSections.push(
      withBlockText('promo_split', `${p}-main-promo`, {
        badgeText: opts.promoBadge ?? 'KAMPANİYA',
        title: opts.promoTitle,
        subtitle: opts.promoSubtitle ?? null,
        ctaLabel: opts.promoCtaLabel ?? 'Kəşf Et',
        ctaUrl: null,
      }),
    );
  }

  if (opts.includeCategoryBento) {
    mainSections.push(
      withBlockText('category_bento', `${p}-main-categories`, {
        title: 'Kateqoriyalar üzrə Seçim',
        columnsDesktop: 4,
        columnsTablet: 2,
        columnsMobile: 2,
      }),
    );
  }

  if (opts.includeBrandMarquee) {
    mainSections.push(
      withBlockText('brand_marquee', `${p}-main-brands`, {
        title: 'Rəsmi Brendlər',
      }),
    );
  }

  mainSections.push(
    withBlockText('featured_products', `${p}-main-featured`, {
      title: opts.featuredTitle,
      subtitle: opts.featuredSubtitle,
      columnsDesktop: opts.featuredCols ?? 4,
      columnsTablet: 2,
      columnsMobile: 2,
    }),
  );

  mainSections.push(
    withBlockText('catalog_explorer', `${p}-main-catalog`, {
      title: 'Tam Kataloq',
      columnsDesktop: 3,
      columnsTablet: 2,
      columnsMobile: 2,
    }),
  );

  if (opts.includeTrustBadges) {
    mainSections.push(
      withBlockText('trust_badges', `${p}-main-trust`, {
        title: 'Niyə Biz?',
        columnsDesktop: 4,
        columnsTablet: 2,
        columnsMobile: 1,
      }),
    );
  }

  if (opts.includeFaq) {
    mainSections.push(
      withBlockText('faq_accordion', `${p}-main-faq`, {
        title: 'Tez-tez Verilən Suallar',
      }),
    );
  }

  if (opts.includeNewsletter) {
    mainSections.push(
      withBlockText('newsletter_cta', `${p}-main-newsletter`, {
        badgeText: 'YENİLİKLƏR',
        title: 'Yeni kolleksiya və kampaniyalardan ilk xəbər tutun',
        ctaLabel: 'Abunə Ol',
        ctaUrl: null,
      }),
    );
  }

  return {
    header: {
      announcementEnabled: true,
      announcementText: opts.announcementText,
      announcementCtaLabel: null,
      announcementCtaUrl: null,
      height: opts.headerHeight,
      sticky: true,
      glass: opts.headerGlass,
      showCategoryRibbon: true,
      leftBlocks: [
        withBlockText('logo', `${p}-hdr-logo`, { title: opts.brandTitle }),
        withBlockText('catalog_button', `${p}-hdr-catalog`, {}),
      ],
      centerBlocks: [
        withBlockText('search_bar', `${p}-hdr-search`, {}),
        withBlockText('header_filters', `${p}-hdr-filters`, {}),
        withBlockText('nav_links', `${p}-hdr-nav`, {}),
      ],
      rightBlocks: [
        withBlockText('help_trigger', `${p}-hdr-help`, {}),
        withBlockText('language_switcher', `${p}-hdr-lang`, {}),
        withBlockText('account_trigger', `${p}-hdr-account`, {}),
        withBlockText('wishlist_trigger', `${p}-hdr-wishlist`, {}),
        withBlockText('cart_trigger', `${p}-hdr-cart`, {}),
      ],
    },
    main: {
      sections: mainSections,
    },
    pdp: {
      galleryLayout: opts.pdpGalleryLayout,
      blocks: [
        withBlockText('breadcrumb_trail', `${p}-pdp-breadcrumb`, {}),
        withBlockText('product_summary', `${p}-pdp-summary`, {}),
        withBlockText('variant_selector', `${p}-pdp-variants`, {}),
        withBlockText('buy_actions', `${p}-pdp-buy`, {}),
        withBlockText('trust_strip', `${p}-pdp-trust`, {}),
        withBlockText('spec_table', `${p}-pdp-specs`, { title: opts.specTitle }),
        withBlockText('usage_guide', `${p}-pdp-usage`, {
          title: opts.usageTitle,
          bodyText: opts.usageBody,
        }),
        withBlockText('reviews_section', `${p}-pdp-reviews`, {}),
        withBlockText('related_products', `${p}-pdp-related`, {}),
      ],
    },
    aside: {
      sidebarPosition: opts.sidebarPosition,
      sidebarBlocks: [
        withBlockText('sidebar_search', `${p}-side-search`, {}),
        withBlockText('filter_group', `${p}-side-filters`, {}),
        withBlockText('sidebar_promo_card', `${p}-side-promo`, {
          badgeText: opts.sidebarPromoBadge,
          title: opts.sidebarPromoTitle,
          subtitle: opts.sidebarPromoSubtitle,
        }),
      ],
      cartDrawerBlocks: [
        withBlockText('cart_free_shipping_bar', `${p}-drawer-shipping`, {
          thresholdAmount: 150,
          enabled: true,
        }),
        withBlockText('cart_items_list', `${p}-drawer-items`, {}),
        withBlockText('cart_coupon_hint', `${p}-drawer-coupon`, { enabled: true }),
        withBlockText('cart_upsell_strip', `${p}-drawer-upsell`, {}),
        withBlockText('cart_summary_footer', `${p}-drawer-summary`, {}),
      ],
    },
    footer: {
      columnsDesktop: 4,
      tone: opts.footerTone,
      copyrightText: null,
      showPoweredBy: true,
      blocks: [
        withBlockText('brand_about_column', `${p}-ftr-brand`, {
          title: opts.brandTitle,
          bodyText: opts.brandBody,
        }),
        withBlockText('footer_nav_column', `${p}-ftr-nav`, {}),
        withBlockText('contact_hours_column', `${p}-ftr-contact`, {}),
        withBlockText('payment_badges_column', `${p}-ftr-payment`, {}),
      ],
    },
  };
}

function starterTheme(presetId: string): ThemeConfig {
  const preset = THEME_PRESETS.find((p) => p.id === presetId) ?? THEME_PRESETS[0];
  return structuredClone(preset.theme);
}

const STARTER_SHIPPING_METHODS: ShippingMethodConfig[] = [
  {
    id: 'baku-courier',
    name: 'Bakı Kuryer',
    description: '150 AZN-dən yuxarı sifarişlərdə pulsuz çatdırılma',
    price: 5,
    freeOverAmount: 150,
    estimatedDays: '1-2 gün',
    enabled: true,
  },
  {
    id: 'express-2h',
    name: 'Ekspress 2 Saat',
    description: 'Prioritet sürətli kuryer xidməti',
    price: 12,
    freeOverAmount: null,
    estimatedDays: '2 saat',
    enabled: true,
  },
  {
    id: 'store-pickup',
    name: 'Mağazadan Təhvil',
    description: 'Mərkəzi filialdan ödənişsiz təhvil alma',
    price: 0,
    freeOverAmount: null,
    estimatedDays: 'Bu gün',
    enabled: true,
  },
];

export type VerticalPresetId =
  | 'electronics'
  | 'fashion'
  | 'barber'
  | 'cosmetics'
  | 'furniture'
  | 'flagship_pro_retail';

export interface VerticalPresetLocaleMeta {
  name: string;
  description: string;
  strategyLabel: string;
}

export interface VerticalPresetMeta {
  id: VerticalPresetId;
  placementBadge: string;
  az: VerticalPresetLocaleMeta;
  en: VerticalPresetLocaleMeta;
  build: (storeId: string) => StoreConfigDocument;
}

export const VERTICAL_PRESETS: VerticalPresetMeta[] = [
  {
    id: 'electronics',
    placementBadge: 'left_sidebar + top_bar',
    az: {
      name: 'Elektronika & Texnologiya',
      description:
        'RAM aralığı, SSD tutumu, korpus rəngi və sürətli göndəriş filtrləri ilə texniki kataloq sxemi.',
      strategyLabel: 'Sol Panel + Üst Zolaq',
    },
    en: {
      name: 'Electronics & Tech',
      description:
        'Technical catalog schema with RAM range slider, SSD tiers, chassis finish swatches, and express dispatch.',
      strategyLabel: 'Left Sidebar + Top Bar',
    },
    build: (storeId: string): StoreConfigDocument => ({
      schemaVersion: '2.0',
      storeId,
      theme: starterTheme('tech-cobalt'),
      modules: {
        products: true,
        categories: true,
        brands: true,
        attributes: true,
        filters: true,
        search: true,
        cart: true,
        orders: true,
        banners: true,
        wishlist: true,
        compare: true,
        reviews: true,
        coupons: true,
        shipping: true,
        variants: true,
        customers: true,
        support: true,
      },
      attributes: [
        {
          key: 'ram_gb',
          displayName: 'RAM Capacity',
          dataType: 'range',
          unit: 'GB',
          rangeBounds: { min: 8, max: 128, step: 8 },
          required: true,
          filterable: true,
          searchable: true,
        },
        {
          key: 'storage_ssd',
          displayName: 'SSD Storage',
          dataType: 'select',
          options: [
            { value: '256gb', label: '256 GB' },
            { value: '512gb', label: '512 GB' },
            { value: '1tb', label: '1 TB' },
          ],
          required: false,
          filterable: true,
          searchable: true,
        },
        {
          key: 'finish_color',
          displayName: 'Chassis Finish',
          dataType: 'select',
          options: [
            { value: 'obsidian', label: 'Obsidian Black', meta: { hex: '#0A0A0B' } },
            { value: 'titanium', label: 'Natural Titanium', meta: { hex: '#8E8E93' } },
            { value: 'silver', label: 'Studio Silver', meta: { hex: '#E5E5E7' } },
          ],
          required: false,
          filterable: true,
          searchable: false,
        },
        {
          key: 'in_stock_ready',
          displayName: 'Express Dispatch',
          dataType: 'boolean',
          required: false,
          filterable: true,
          searchable: false,
        },
      ],
      filters: [
        {
          id: 'ram-range-filter',
          displayName: 'Memory (RAM)',
          targetAttributes: ['ram_gb'],
          filterType: 'range_slider',
          placementSlot: 'left_sidebar',
          sortOrder: 1,
          collapsedByDefault: false,
          enabled: true,
        },
        {
          id: 'storage-pill-filter',
          displayName: 'SSD Tier',
          targetAttributes: ['storage_ssd'],
          filterType: 'pill_select',
          placementSlot: 'top_bar',
          sortOrder: 1,
          collapsedByDefault: false,
          enabled: true,
        },
        {
          id: 'color-swatch-filter',
          displayName: 'Finish',
          targetAttributes: ['finish_color'],
          filterType: 'color_swatch',
          placementSlot: 'left_sidebar',
          sortOrder: 2,
          collapsedByDefault: false,
          enabled: true,
        },
        {
          id: 'dispatch-toggle',
          displayName: 'Express Dispatch',
          targetAttributes: ['in_stock_ready'],
          filterType: 'toggle',
          placementSlot: 'left_sidebar',
          sortOrder: 3,
          collapsedByDefault: false,
          enabled: true,
        },
      ],
      search: [
        {
          id: 'header-tech-search',
          displayName: 'Technical Specs Search',
          placeholder: 'Search SKU, title, or RAM specs...',
          builtInFields: ['title', 'sku', 'description'],
          targetAttributes: ['ram_gb', 'storage_ssd'],
          placementSlot: 'header',
          matchStrategy: 'contains',
          minChars: 2,
          sortOrder: 1,
          enabled: true,
        },
      ],
      navigation: [
        {
          id: 'nav-home',
          label: 'Ana Səhifə',
          targetType: 'home',
          targetValue: '',
          placementSlot: 'header',
          sortOrder: 1,
          enabled: true,
        },
        {
          id: 'nav-about',
          label: 'Haqqımızda',
          targetType: 'page',
          targetValue: 'haqqimizda',
          pageTitle: 'Mağazamız Haqqında',
          pageContent:
            'Biz keyfiyyətli məhsullar, şəffaf texniki göstəricilər və sürətli çatdırılma təqdim edirik.\n\nSifarişlərinizi sayt üzərindən rahatlıqla izləyə bilərsiniz.',
          placementSlot: 'header',
          sortOrder: 2,
          enabled: true,
        },
        {
          id: 'nav-track',
          label: 'Sifarişi İzlə',
          targetType: 'track_order',
          targetValue: '',
          placementSlot: 'header',
          sortOrder: 3,
          enabled: true,
        },
      ],
      banners: [
        {
          id: 'banner-tech-promo',
          title: 'Yeni Nəsil Texnologiya Kolleksiyası',
          subtitle: 'Yüksək performanslı noutbuklar və aksesuarlarda xüsusi təkliflər.',
          badgeText: 'YENİ MƏHSULLAR',
          imageUrl: null,
          ctaLabel: null,
          ctaUrl: null,
          placementSlot: 'above_product_grid',
          sortOrder: 1,
          enabled: true,
        },
      ],
      shippingMethods: STARTER_SHIPPING_METHODS.map((m) => ({ ...m })),
      support: {
        whatsAppPhone: '+994 55 892 32 81',
        supportPhone: '+994 55 892 32 81',
        workingHours: 'Hər gün 09:00 – 21:00',
        faqs: [
          {
            id: 'elec-faq-1',
            question: 'Cihazlara rəsmi zəmanət verilirmi?',
            answer: 'Bəli, bütün noutbuk və texnoloji avadanlıqlara 12–24 ay rəsmi mağaza zəmanəti təqdim olunur.',
          },
          {
            id: 'elec-faq-2',
            question: 'Bakı daxilində çatdırılma nə qədər vaxt aparır?',
            answer: 'Standart kuryer 1–2 iş günü ərzində, Ekspress xidmət isə 2 saat ərzində ünvana çatdırır.',
          },
          {
            id: 'elec-faq-3',
            question: 'Sifarişi mağazadan özüm götürə bilərəmmi?',
            answer: 'Bəli, checkout zamanı "Mağazadan Təhvil" seçimini edərək mərkəzi filialımızdan ödənişsiz təhvil ala bilərsiniz.',
          },
        ],
      },
      layout: {
        activeSlots: [
          'header',
          'top_bar',
          'left_sidebar',
          'right_sidebar',
          'category_header',
          'above_product_grid',
        ],
        slotTitles: {
          top_bar: 'Quick Spec Filters',
          left_sidebar: 'Technical Facets',
        },
      },
      semanticLayout: buildVerticalSemanticLayout({
        prefix: 'elec',
        brandTitle: 'TechPulse Studio',
        brandBody: 'Rəsmi zəmanətli noutbuklar, iş stansiyaları və texnoloji aksesuarlar.',
        announcementText: '150 AZN-dən yuxarı texnika sifarişlərində pulsuz ekspress çatdırılma',
        headerHeight: 'standard',
        headerGlass: true,
        heroBadge: 'YENİ NƏSİL TEXNOLOGİYA',
        heroTitle: 'Yüksək Performanslı Texnika & Aksesuarlar',
        heroSubtitle: 'RAM, SSD və rəng göstəricilərinə görə dəqiq seçim imkanı və 24 ayadək zəmanət.',
        heroCtaLabel: 'Kataloqa Bax',
        featuredTitle: 'Ən Çox Seçilən Modellər',
        featuredSubtitle: 'Yüksək performans və sürətli çatdırılma ilə hazır konfiqurasiyalar',
        featuredCols: 4,
        pdpGalleryLayout: 'thumbnails_bottom',
        specTitle: 'Texniki Göstəricilər',
        usageTitle: 'Zəmanət və Servis Qeydləri',
        usageBody: 'Bütün elektronika məhsulları orijinal qutuda, rəsmi servis zəmanət talonu ilə təqdim olunur.',
        sidebarPosition: 'left',
        sidebarPromoBadge: 'EKSPRESS',
        sidebarPromoTitle: '2 Saatda Ünvana Çatdırılma',
        sidebarPromoSubtitle: 'Bakı daxilində anbarda olan modellər üçün prioritet kuryer.',
        footerTone: 'glass',
        includeCategoryBento: true,
        includeBrandMarquee: true,
        includeTrustBadges: true,
        includeFaq: true,
      }),
    }),
  },
  {
    id: 'fashion',
    placementBadge: 'top_bar + category_header + right_sidebar',
    az: {
      name: 'Geyim & Moda',
      description:
        'Ölçü, rəng palitrası, material, mövsüm və sürətli çatdırılma filtrləri ilə müasir moda vitrini.',
      strategyLabel: 'Üst Zolaq + Kateqoriya Başlığı + Sağ Panel',
    },
    en: {
      name: 'Fashion & Apparel',
      description:
        'Apparel storefront schema featuring sizes, color hex swatches, materials, seasons, and express delivery.',
      strategyLabel: 'Top Bar + Category Header + Right Sidebar',
    },
    build: (storeId: string): StoreConfigDocument => ({
      schemaVersion: '2.0',
      storeId,
      theme: starterTheme('minimal-ivory'),
      modules: {
        products: true,
        categories: true,
        brands: true,
        attributes: true,
        filters: true,
        search: true,
        cart: true,
        orders: true,
        banners: true,
        wishlist: true,
        compare: true,
        reviews: true,
        coupons: true,
        shipping: true,
        variants: true,
        customers: true,
        support: true,
      },
      attributes: [
        {
          key: 'size',
          displayName: 'Ölçü (Size)',
          dataType: 'multi-select',
          options: [
            { value: 'xs', label: 'XS' },
            { value: 's', label: 'S' },
            { value: 'm', label: 'M' },
            { value: 'l', label: 'L' },
            { value: 'xl', label: 'XL' },
          ],
          required: true,
          filterable: true,
          searchable: true,
        },
        {
          key: 'color',
          displayName: 'Rəng (Color)',
          dataType: 'select',
          options: [
            { value: 'obsidian', label: 'Qara', meta: { hex: '#111113' } },
            { value: 'ivory', label: 'Fil sümüyü', meta: { hex: '#F5F2EB' } },
            { value: 'navy', label: 'Tünd göy', meta: { hex: '#1E3A5F' } },
            { value: 'burgundy', label: 'Bordo', meta: { hex: '#6D1D2D' } },
            { value: 'sage', label: 'Adaçayı', meta: { hex: '#7C9082' } },
          ],
          required: false,
          filterable: true,
          searchable: false,
        },
        {
          key: 'material',
          displayName: 'Material',
          dataType: 'select',
          options: [
            { value: 'cotton', label: 'Pambıq (Cotton)' },
            { value: 'wool', label: 'Yun (Wool)' },
            { value: 'linen', label: 'Kətan (Linen)' },
            { value: 'silk', label: 'İpək (Silk)' },
            { value: 'denim', label: 'Cins (Denim)' },
          ],
          required: false,
          filterable: true,
          searchable: true,
        },
        {
          key: 'season',
          displayName: 'Mövsüm (Season)',
          dataType: 'select',
          options: [
            { value: 'spring_summer', label: 'Yaz / Yay' },
            { value: 'autumn_winter', label: 'Payız / Qış' },
            { value: 'all_season', label: 'Bütün Mövsümlər' },
          ],
          required: false,
          filterable: true,
          searchable: false,
        },
        {
          key: 'express_delivery',
          displayName: 'Sürətli Çatdırılma',
          dataType: 'boolean',
          required: false,
          filterable: true,
          searchable: false,
        },
      ],
      filters: [
        {
          id: 'fashion-color-top',
          displayName: 'Rəng',
          targetAttributes: ['color'],
          filterType: 'color_swatch',
          placementSlot: 'top_bar',
          sortOrder: 1,
          collapsedByDefault: false,
          enabled: true,
        },
        {
          id: 'fashion-size-top',
          displayName: 'Ölçü',
          targetAttributes: ['size'],
          filterType: 'pill_select',
          placementSlot: 'top_bar',
          sortOrder: 2,
          collapsedByDefault: false,
          enabled: true,
        },
        {
          id: 'fashion-season-header',
          displayName: 'Mövsüm',
          targetAttributes: ['season'],
          filterType: 'pill_select',
          placementSlot: 'category_header',
          sortOrder: 1,
          collapsedByDefault: false,
          enabled: true,
        },
        {
          id: 'fashion-express-grid',
          displayName: 'Sürətli Çatdırılma',
          targetAttributes: ['express_delivery'],
          filterType: 'toggle',
          placementSlot: 'above_product_grid',
          sortOrder: 1,
          collapsedByDefault: false,
          enabled: true,
        },
        {
          id: 'fashion-material-right',
          displayName: 'Material',
          targetAttributes: ['material'],
          filterType: 'checkbox',
          placementSlot: 'right_sidebar',
          sortOrder: 1,
          collapsedByDefault: false,
          enabled: true,
        },
      ],
      search: [
        {
          id: 'header-fashion-search',
          displayName: 'Kataloq Axtarışı',
          placeholder: 'Model, material və ya ölçü axtar...',
          builtInFields: ['title', 'sku', 'description'],
          targetAttributes: ['size', 'material'],
          placementSlot: 'header',
          matchStrategy: 'contains',
          minChars: 2,
          sortOrder: 1,
          enabled: true,
        },
      ],
      navigation: [
        {
          id: 'nav-home',
          label: 'Ana Səhifə',
          targetType: 'home',
          targetValue: '',
          placementSlot: 'header',
          sortOrder: 1,
          enabled: true,
        },
        {
          id: 'nav-about',
          label: 'Haqqımızda',
          targetType: 'page',
          targetValue: 'haqqimizda',
          pageTitle: 'Moda Evimiz Haqqında',
          pageContent:
            'Mövsümi kolleksiyalar, təbii parçalar və sürətli çatdırılma ilə üslubunuzu tamamlayın.\n\nSifariş statusunu istənilən vaxt izləyə bilərsiniz.',
          placementSlot: 'header',
          sortOrder: 2,
          enabled: true,
        },
        {
          id: 'nav-track',
          label: 'Sifarişi İzlə',
          targetType: 'track_order',
          targetValue: '',
          placementSlot: 'header',
          sortOrder: 3,
          enabled: true,
        },
      ],
      banners: [
        {
          id: 'banner-fashion-season',
          title: 'Mövsümün Seçilmiş Üslubları',
          subtitle: 'Təbii parçalar və gündəlik zəriflik bir arada.',
          badgeText: 'YENİ KOLLEKSİYA',
          imageUrl: null,
          ctaLabel: null,
          ctaUrl: null,
          placementSlot: 'above_product_grid',
          sortOrder: 1,
          enabled: true,
        },
      ],
      shippingMethods: STARTER_SHIPPING_METHODS.map((m) => ({ ...m })),
      support: {
        whatsAppPhone: '+994 55 892 32 81',
        supportPhone: '+994 55 892 32 81',
        workingHours: 'Hər gün 09:00 – 21:00',
        faqs: [
          {
            id: 'fashion-faq-1',
            question: 'Ölçü uyğun gəlməsə dəyişdirmək mümkündürmü?',
            answer: 'Bəli, etiketi çıxarılmamış geyimləri 14 gün ərzində ödənişsiz olaraq başqa ölçü ilə dəyişdirə bilərsiniz.',
          },
          {
            id: 'fashion-faq-2',
            question: 'Kuryer çatdırılma zamanı yoxlamaq imkanı varmı?',
            answer: 'Bəli, sifarişinizi kuryerin yanında yoxlayıb uyğunluğunu təsdiqləyə bilərsiniz.',
          },
          {
            id: 'fashion-faq-3',
            question: 'Parça tərkibi və qulluq qaydaları harada göstərilir?',
            answer: 'Hər məhsulun səhifəsində "Texniki Göstəricilər" bölməsində material və mövsüm məlumatları əks olunur.',
          },
        ],
      },
      layout: {
        activeSlots: [
          'header',
          'top_bar',
          'right_sidebar',
          'category_header',
          'above_product_grid',
        ],
        slotTitles: {
          top_bar: 'Rəng və Ölçü',
          category_header: 'Mövsüm Seçimi',
          right_sidebar: 'Parça və Detallar',
        },
      },
      semanticLayout: buildVerticalSemanticLayout({
        prefix: 'fash',
        brandTitle: 'Atelier Moda',
        brandBody: 'Təbii parçalar, müasir kəsimlər və mövsümi kapsul kolleksiyalar.',
        announcementText: 'Yeni Mövsüm Kolleksiyası · 14 gün ödənişsiz ölçü dəyişimi',
        headerHeight: 'tall',
        headerGlass: false,
        heroBadge: 'MÖVSÜM KOLLEKSİYASI',
        heroTitle: 'Gündəlik Zəriflik & Təbii Teksturalar',
        heroSubtitle: 'Pambıq, kətan və yun qarışıqlı geyimlərdə ölçü və rəng üzrə rahat seçim.',
        heroCtaLabel: 'Kolleksiyanı Kəşf Et',
        promoBadge: 'KAPSUL SERİYA',
        promoTitle: 'Yaz / Yay Minimalist Seçimlər',
        promoSubtitle: 'Yüngül nəfəsalan parçalar və qapıda yoxlama imkanı.',
        promoCtaLabel: 'Seçimlərə Bax',
        featuredTitle: 'Mövsümün Seçilmiş Üslubları',
        featuredSubtitle: 'Redaksiya tərəfindən seçilən yeni modellər',
        featuredCols: 4,
        pdpGalleryLayout: 'thumbnails_left',
        specTitle: 'Parça və Mövsüm Detalları',
        usageTitle: 'Ölçü və Qulluq Bələdçisi',
        usageBody: 'Təbii parçaların formasını qorumaq üçün 30°C-də zərif yuma rejimi tövsiyə olunur.',
        sidebarPosition: 'right',
        sidebarPromoBadge: 'DƏYİŞİM',
        sidebarPromoTitle: '14 Gün Rahat Ölçü Dəyişimi',
        sidebarPromoSubtitle: 'Kuryer çatdırılması zamanı uyğunluğu yoxlama imkanı.',
        footerTone: 'surface',
        includePromoSplit: true,
        includeCategoryBento: true,
        includeBrandMarquee: true,
        includeNewsletter: true,
      }),
    }),
  },
  {
    id: 'barber',
    placementBadge: 'left_sidebar + top_bar',
    az: {
      name: 'Barber Shop & Kişi Baxımı',
      description:
        'Saç tipi, tutma gücü, parıltı/mat finish, qoxu notları və həcm filtrləri ilə peşəkar kişi baxımı vitrini.',
      strategyLabel: 'Sol Panel + Üst Zolaq',
    },
    en: {
      name: 'Barber Shop & Grooming',
      description:
        'Men’s grooming & barbershop catalog with hair type, hold strength, finish, scent notes, and volume filters.',
      strategyLabel: 'Left Sidebar + Top Bar',
    },
    build: (storeId: string): StoreConfigDocument => ({
      schemaVersion: '2.0',
      storeId,
      theme: starterTheme('barber-noir-gold'),
      modules: {
        products: true,
        categories: true,
        brands: true,
        attributes: true,
        filters: true,
        search: true,
        cart: true,
        orders: true,
        banners: true,
        wishlist: true,
        compare: true,
        reviews: true,
        coupons: true,
        shipping: true,
        variants: true,
        customers: true,
        support: true,
      },
      attributes: [
        {
          key: 'hair_type',
          displayName: 'Saç Tipi (Hair Type)',
          dataType: 'select',
          options: [
            { value: 'straight', label: 'Düz (Straight)' },
            { value: 'wavy', label: 'Dalğalı (Wavy)' },
            { value: 'curly', label: 'Qıvrım (Curly)' },
            { value: 'fine', label: 'İncə (Fine)' },
            { value: 'thick', label: 'Qalın (Thick)' },
          ],
          required: true,
          filterable: true,
          searchable: true,
        },
        {
          key: 'hold_strength',
          displayName: 'Tutma Gücü (Hold)',
          dataType: 'select',
          options: [
            { value: 'light', label: 'Yüngül (Light)' },
            { value: 'medium', label: 'Orta (Medium)' },
            { value: 'strong', label: 'Güclü (Strong)' },
            { value: 'extreme', label: 'Ekstrem (Extreme)' },
          ],
          required: false,
          filterable: true,
          searchable: true,
        },
        {
          key: 'finish_type',
          displayName: 'Finish Növü',
          dataType: 'select',
          options: [
            { value: 'matte', label: 'Mat (Matte)' },
            { value: 'natural', label: 'Təbii (Natural)' },
            { value: 'semi_shine', label: 'Yarım-Parlaq (Semi-Shine)' },
            { value: 'high_shine', label: 'Parlaq (High Shine)' },
          ],
          required: false,
          filterable: true,
          searchable: false,
        },
        {
          key: 'scent_notes',
          displayName: 'Qoxu Notları (Scent)',
          dataType: 'multi-select',
          options: [
            { value: 'cedarwood', label: 'Sidr Ağacı (Cedarwood)' },
            { value: 'bergamot', label: 'Berqamot (Bergamot)' },
            { value: 'tobacco_vanilla', label: 'Tütün & Vanil' },
            { value: 'sandalwood', label: 'Səndəl Ağacı' },
            { value: 'menthol', label: 'Mentol & Təravət' },
          ],
          required: false,
          filterable: true,
          searchable: true,
        },
        {
          key: 'volume_ml',
          displayName: 'Həcm (Volume)',
          dataType: 'select',
          options: [
            { value: '50ml', label: '50 ml' },
            { value: '100ml', label: '100 ml' },
            { value: '250ml', label: '250 ml' },
          ],
          required: false,
          filterable: true,
          searchable: false,
        },
      ],
      filters: [
        {
          id: 'barber-hold-top',
          displayName: 'Tutma Gücü',
          targetAttributes: ['hold_strength'],
          filterType: 'pill_select',
          placementSlot: 'top_bar',
          sortOrder: 1,
          collapsedByDefault: false,
          enabled: true,
        },
        {
          id: 'barber-volume-top',
          displayName: 'Həcm',
          targetAttributes: ['volume_ml'],
          filterType: 'pill_select',
          placementSlot: 'top_bar',
          sortOrder: 2,
          collapsedByDefault: false,
          enabled: true,
        },
        {
          id: 'barber-hair-type-left',
          displayName: 'Saç Tipi',
          targetAttributes: ['hair_type'],
          filterType: 'checkbox',
          placementSlot: 'left_sidebar',
          sortOrder: 1,
          collapsedByDefault: false,
          enabled: true,
        },
        {
          id: 'barber-finish-left',
          displayName: 'Finish',
          targetAttributes: ['finish_type'],
          filterType: 'radio',
          placementSlot: 'left_sidebar',
          sortOrder: 2,
          collapsedByDefault: false,
          enabled: true,
        },
        {
          id: 'barber-scent-left',
          displayName: 'Qoxu Notları',
          targetAttributes: ['scent_notes'],
          filterType: 'checkbox',
          placementSlot: 'left_sidebar',
          sortOrder: 3,
          collapsedByDefault: false,
          enabled: true,
        },
      ],
      search: [
        {
          id: 'header-barber-search',
          displayName: 'Barber Kataloq Axtarışı',
          placeholder: 'Pomada, saqqal yağı, qoxu və ya tutma gücü axtar...',
          builtInFields: ['title', 'sku', 'description'],
          targetAttributes: ['hair_type', 'hold_strength', 'scent_notes'],
          placementSlot: 'header',
          matchStrategy: 'contains',
          minChars: 2,
          sortOrder: 1,
          enabled: true,
        },
      ],
      navigation: [
        {
          id: 'nav-home',
          label: 'Ana Səhifə',
          targetType: 'home',
          targetValue: '',
          placementSlot: 'header',
          sortOrder: 1,
          enabled: true,
        },
        {
          id: 'nav-about',
          label: 'Haqqımızda',
          targetType: 'page',
          targetValue: 'haqqimizda',
          pageTitle: 'Barber Studiyamız Haqqında',
          pageContent:
            'Usta bərbərlər tərəfindən seçilmiş pomadalar, saqqal yağları və gündəlik kişi baxım məhsulları.\n\nBakı daxilində sürətli çatdırılma və orijinal brend zəmanəti.',
          placementSlot: 'header',
          sortOrder: 2,
          enabled: true,
        },
        {
          id: 'nav-track',
          label: 'Sifarişi İzlə',
          targetType: 'track_order',
          targetValue: '',
          placementSlot: 'header',
          sortOrder: 3,
          enabled: true,
        },
      ],
      banners: [
        {
          id: 'banner-barber-grooming',
          title: 'Peşəkar Kişi Baxımı & Stil Kolleksiyası',
          subtitle: 'Mat gil, saqqal yağları və premium bərbər ləvazimatlarında xüsusi seçimlər.',
          badgeText: 'BARBER SEÇİMİ',
          imageUrl: null,
          ctaLabel: null,
          ctaUrl: null,
          placementSlot: 'above_product_grid',
          sortOrder: 1,
          enabled: true,
        },
      ],
      shippingMethods: STARTER_SHIPPING_METHODS.map((m) => ({ ...m })),
      support: {
        whatsAppPhone: '+994 55 892 32 81',
        supportPhone: '+994 55 892 32 81',
        workingHours: 'Hər gün 09:00 – 21:00',
        faqs: [
          {
            id: 'barber-faq-1',
            question: 'Saç tipimə uyğun pomada və ya gili necə seçməliyəm?',
            answer: 'İncə və düz saçlar üçün mat finish və orta tutma güclü gil, qalın və dalğalı saçlar üçün isə güclü tutma təklif edən pomadalar uyğundur.',
          },
          {
            id: 'barber-faq-2',
            question: 'Məhsullar orijinal brendlərə aiddirmi?',
            answer: 'Bəli, bütün saqqal yağları, şampunlar və stil məhsulları rəsmi distribyutorlardan təmin olunur.',
          },
          {
            id: 'barber-faq-3',
            question: 'Sifarişim Bakı daxilində nə vaxt çatdırılır?',
            answer: 'Standart kuryer 1–2 gün ərzində, Ekspress xidmət isə 2 saat ərzində ünvana çatdırır.',
          },
        ],
      },
      layout: {
        activeSlots: ['header', 'top_bar', 'left_sidebar', 'above_product_grid'],
        slotTitles: {
          top_bar: 'Tutma Gücü & Həcm',
          left_sidebar: 'Saç, Finish & Qoxu',
        },
      },
      semanticLayout: buildVerticalSemanticLayout({
        prefix: 'barb',
        brandTitle: 'Noir Barber Club',
        brandBody: 'Usta bərbərlər tərəfindən seçilmiş pomada, mat gil və saqqal baxım vasitələri.',
        announcementText: 'Usta Bərbər Seçimi · Orijinal Kişi Baxım Brendləri',
        headerHeight: 'standard',
        headerGlass: false,
        heroBadge: 'BARBER SEÇİMİ',
        heroTitle: 'Peşəkar Kişi Baxımı & Stil Kolleksiyası',
        heroSubtitle: 'Saç tipinizə və istədiyiniz tutma gücünə uyğun formulalar.',
        heroCtaLabel: 'Məhsullara Bax',
        featuredTitle: 'Ustaların Ən Çox İşlətdiyi Məhsullar',
        featuredSubtitle: 'Mat gil, saqqal yağları və premium toniklər',
        featuredCols: 3,
        pdpGalleryLayout: 'thumbnails_bottom',
        specTitle: 'Tərkib, Tutma Gücü & Qoxu',
        usageTitle: 'İstifadə Qaydası',
        usageBody: 'Az miqdarda məhsulu ovuclarınızda isidib quru və ya yarı-nəm saça tətbiq edin.',
        sidebarPosition: 'left',
        sidebarPromoBadge: 'BƏRBƏR SETİ',
        sidebarPromoTitle: 'Saç + Saqqal Baxım Kombo',
        sidebarPromoSubtitle: '150 AZN-dən yuxarı sifarişlərdə ödənişsiz çatdırılma.',
        footerTone: 'dark',
        includeBrandMarquee: true,
        includeTrustBadges: true,
        includeFaq: true,
      }),
    }),
  },
  {
    id: 'cosmetics',
    placementBadge: 'top_bar + left_sidebar',
    az: {
      name: 'Kosmetika & Parfümeriya',
      description:
        'Dəri tipi, həcm (ml), SPF qoruma səviyyəsi və orqanik tərkib filtrləri ilə zərif gözəllik vitrini.',
      strategyLabel: 'Üst Zolaq + Sol Panel',
    },
    en: {
      name: 'Cosmetics & Perfumery',
      description:
        'Beauty & skincare storefront with skin type, volume (ml), SPF protection level, and organic filters.',
      strategyLabel: 'Top Bar + Left Sidebar',
    },
    build: (storeId: string): StoreConfigDocument => ({
      schemaVersion: '2.0',
      storeId,
      theme: starterTheme('editorial-rose'),
      modules: {
        products: true,
        categories: true,
        brands: true,
        attributes: true,
        filters: true,
        search: true,
        cart: true,
        orders: true,
        banners: true,
        wishlist: true,
        compare: true,
        reviews: true,
        coupons: true,
        shipping: true,
        variants: true,
        customers: true,
        support: true,
      },
      attributes: [
        {
          key: 'skin_type',
          displayName: 'Dəri Tipi (Skin Type)',
          dataType: 'select',
          options: [
            { value: 'normal', label: 'Normal' },
            { value: 'dry', label: 'Quru (Dry)' },
            { value: 'oily', label: 'Yağlı (Oily)' },
            { value: 'combination', label: 'Qarışıq (Combination)' },
            { value: 'sensitive', label: 'Həssas (Sensitive)' },
          ],
          required: true,
          filterable: true,
          searchable: true,
        },
        {
          key: 'volume_ml',
          displayName: 'Həcm (Volume)',
          dataType: 'select',
          options: [
            { value: '30ml', label: '30 ml' },
            { value: '50ml', label: '50 ml' },
            { value: '100ml', label: '100 ml' },
            { value: '200ml', label: '200 ml' },
          ],
          required: false,
          filterable: true,
          searchable: false,
        },
        {
          key: 'spf_level',
          displayName: 'SPF Qoruma',
          dataType: 'select',
          options: [
            { value: 'none', label: 'SPF Yoxdur' },
            { value: 'spf15', label: 'SPF 15' },
            { value: 'spf30', label: 'SPF 30' },
            { value: 'spf50', label: 'SPF 50+' },
          ],
          required: false,
          filterable: true,
          searchable: true,
        },
        {
          key: 'organic',
          displayName: 'Orqanik Tərkib (Organic)',
          dataType: 'boolean',
          required: false,
          filterable: true,
          searchable: false,
        },
      ],
      filters: [
        {
          id: 'cosmetics-skin-top',
          displayName: 'Dəri Tipi',
          targetAttributes: ['skin_type'],
          filterType: 'pill_select',
          placementSlot: 'top_bar',
          sortOrder: 1,
          collapsedByDefault: false,
          enabled: true,
        },
        {
          id: 'cosmetics-spf-top',
          displayName: 'SPF Səviyyəsi',
          targetAttributes: ['spf_level'],
          filterType: 'pill_select',
          placementSlot: 'top_bar',
          sortOrder: 2,
          collapsedByDefault: false,
          enabled: true,
        },
        {
          id: 'cosmetics-volume-left',
          displayName: 'Həcm (ml)',
          targetAttributes: ['volume_ml'],
          filterType: 'checkbox',
          placementSlot: 'left_sidebar',
          sortOrder: 1,
          collapsedByDefault: false,
          enabled: true,
        },
        {
          id: 'cosmetics-organic-left',
          displayName: 'Yalnız Orqanik',
          targetAttributes: ['organic'],
          filterType: 'toggle',
          placementSlot: 'left_sidebar',
          sortOrder: 2,
          collapsedByDefault: false,
          enabled: true,
        },
      ],
      search: [
        {
          id: 'header-cosmetics-search',
          displayName: 'Gözəllik & Baxım Axtarışı',
          placeholder: 'Serum, parfüm, SPF və ya dəri tipi axtar...',
          builtInFields: ['title', 'sku', 'description'],
          targetAttributes: ['skin_type', 'spf_level'],
          placementSlot: 'header',
          matchStrategy: 'contains',
          minChars: 2,
          sortOrder: 1,
          enabled: true,
        },
      ],
      navigation: [
        {
          id: 'nav-home',
          label: 'Ana Səhifə',
          targetType: 'home',
          targetValue: '',
          placementSlot: 'header',
          sortOrder: 1,
          enabled: true,
        },
        {
          id: 'nav-about',
          label: 'Haqqımızda',
          targetType: 'page',
          targetValue: 'haqqimizda',
          pageTitle: 'Gözəllik Butikimiz Haqqında',
          pageContent:
            'Dermatoloji yoxlamadan keçmiş dəriyə qulluq vasitələri, niş parfümeriya və təbii kosmetika kolleksiyası.\n\nHər dəri tipinə uyğun şəffaf tərkib və peşəkar məsləhət.',
          placementSlot: 'header',
          sortOrder: 2,
          enabled: true,
        },
        {
          id: 'nav-track',
          label: 'Sifarişi İzlə',
          targetType: 'track_order',
          targetValue: '',
          placementSlot: 'header',
          sortOrder: 3,
          enabled: true,
        },
      ],
      banners: [
        {
          id: 'banner-cosmetics-glow',
          title: 'Dəriniz Üçün Zərif Qulluq & Niş Parfümlər',
          subtitle: 'Həssas dərilər üçün orqanik serumlar, SPF qoruyucular və yeni ətirlər.',
          badgeText: 'YENİ MÖVSÜM',
          imageUrl: null,
          ctaLabel: null,
          ctaUrl: null,
          placementSlot: 'above_product_grid',
          sortOrder: 1,
          enabled: true,
        },
      ],
      shippingMethods: STARTER_SHIPPING_METHODS.map((m) => ({ ...m })),
      support: {
        whatsAppPhone: '+994 55 892 32 81',
        supportPhone: '+994 55 892 32 81',
        workingHours: 'Hər gün 09:00 – 21:00',
        faqs: [
          {
            id: 'cosm-faq-1',
            question: 'Həssas dəri üçün uyğun məhsulları necə tapa bilərəm?',
            answer: 'Üst paneldəki "Dəri Tipi" filtrindən "Həssas" seçimini və sol paneldən "Yalnız Orqanik" açarını aktivləşdirə bilərsiniz.',
          },
          {
            id: 'cosm-faq-2',
            question: 'Parfüm və kosmetika məhsullarının orijinallığına zəmanət varmı?',
            answer: 'Bəli, bütün məhsullar orijinal qablaşdırmada, seriya kodu ilə yoxlanıla bilən şəkildə təqdim olunur.',
          },
          {
            id: 'cosm-faq-3',
            question: 'Hədiyyə qablaşdırması mümkündürmü?',
            answer: 'Bəli, sifariş qeydlərində bildirdiyiniz halda xüsusi hədiyyə qutusu ilə çatdırılma edirik.',
          },
        ],
      },
      layout: {
        activeSlots: ['header', 'top_bar', 'left_sidebar', 'above_product_grid'],
        slotTitles: {
          top_bar: 'Dəri Tipi & SPF',
          left_sidebar: 'Həcm & Tərkib',
        },
      },
      semanticLayout: buildVerticalSemanticLayout({
        prefix: 'cosm',
        brandTitle: 'Velvet Botanica',
        brandBody: 'Dermatoloji yoxlamadan keçmiş dəri baxımı, orqanik serumlar və niş ətirlər.',
        announcementText: 'Dermatoloji Yoxlanılmış Qulluq · Hədiyyə Qablaşdırması Mövcuddur',
        headerHeight: 'tall',
        headerGlass: true,
        heroBadge: 'YENİ MÖVSÜM',
        heroTitle: 'Dəriniz Üçün Zərif Qulluq & Niş Parfümlər',
        heroSubtitle: 'Dəri tipinizə, SPF dərəcəsinə və orqanik tərkibə görə fərdi seçim.',
        heroCtaLabel: 'Baxım Rutinini Seç',
        promoBadge: 'ORQANİK SERİYA',
        promoTitle: 'Həssas Dərilər Üçün Sakitləşdirici Serumlar',
        promoSubtitle: 'Paraben və sintetik ətir əlavəsiz təmiz formulalar.',
        promoCtaLabel: 'Serumlara Bax',
        featuredTitle: 'Ən Sevilən Qulluq & Ətir Seçimləri',
        featuredSubtitle: 'Gündəlik nəmləndirmə və qalıcı niş notlar',
        featuredCols: 4,
        pdpGalleryLayout: 'thumbnails_left',
        specTitle: 'Tərkib & SPF Məlumatları',
        usageTitle: 'Tətbiq və Dəri Uyğunluğu',
        usageBody: 'Təmizlənmiş dəriyə səhər və axşam 2-3 damcı tətbiq edin; gündüz SPF ilə tamamlayın.',
        sidebarPosition: 'left',
        sidebarPromoBadge: 'HƏDİYYƏ',
        sidebarPromoTitle: 'Xüsusi Hədiyyə Qutusu',
        sidebarPromoSubtitle: 'Sifariş qeydlərində bildirməyiniz kifayətdir.',
        footerTone: 'surface',
        includePromoSplit: true,
        includeCategoryBento: true,
        includeTrustBadges: true,
        includeNewsletter: true,
      }),
    }),
  },
  {
    id: 'furniture',
    placementBadge: 'right_sidebar + top_bar',
    az: {
      name: 'Mebel & İnteryer',
      description:
        'En ölçüsü (sm), material seçimi, rəng palitrası və quraşdırma xidməti ilə mebel kataloqu.',
      strategyLabel: 'Sağ Panel + Üst Zolaq',
    },
    en: {
      name: 'Furniture & Living',
      description:
        'Home & living schema with width range (cm), oak/walnut/velvet/metal/marble materials, color swatches, and assembly.',
      strategyLabel: 'Right Sidebar + Top Bar',
    },
    build: (storeId: string): StoreConfigDocument => ({
      schemaVersion: '2.0',
      storeId,
      theme: starterTheme('minimal-ivory'),
      modules: {
        products: true,
        categories: true,
        brands: true,
        attributes: true,
        filters: true,
        search: true,
        cart: true,
        orders: true,
        banners: true,
        wishlist: true,
        compare: true,
        reviews: true,
        coupons: true,
        shipping: true,
        variants: true,
        customers: true,
        support: true,
      },
      attributes: [
        {
          key: 'width_cm',
          displayName: 'En Ölçüsü (Width)',
          dataType: 'range',
          unit: 'cm',
          rangeBounds: { min: 40, max: 320, step: 10 },
          required: true,
          filterable: true,
          searchable: false,
        },
        {
          key: 'material',
          displayName: 'Material',
          dataType: 'select',
          options: [
            { value: 'oak', label: 'Palıd (Oak)' },
            { value: 'walnut', label: 'Qoz (Walnut)' },
            { value: 'velvet', label: 'Məxmər (Velvet)' },
            { value: 'metal', label: 'Metal' },
            { value: 'marble', label: 'Mərmər (Marble)' },
          ],
          required: false,
          filterable: true,
          searchable: true,
        },
        {
          key: 'color',
          displayName: 'Rəng (Color)',
          dataType: 'select',
          options: [
            { value: 'natural_oak', label: 'Təbii Palıd', meta: { hex: '#C8A97E' } },
            { value: 'dark_walnut', label: 'Tünd Qoz', meta: { hex: '#4E3524' } },
            { value: 'charcoal', label: 'Antrasit', meta: { hex: '#2C2C30' } },
            { value: 'cream', label: 'Krem', meta: { hex: '#EDE8DF' } },
            { value: 'emerald', label: 'Zümrüd', meta: { hex: '#2D5A4C' } },
          ],
          required: false,
          filterable: true,
          searchable: false,
        },
        {
          key: 'assembly_included',
          displayName: 'Quraşdırma Daxildir',
          dataType: 'boolean',
          required: false,
          filterable: true,
          searchable: false,
        },
      ],
      filters: [
        {
          id: 'furniture-color-top',
          displayName: 'Rəng',
          targetAttributes: ['color'],
          filterType: 'color_swatch',
          placementSlot: 'top_bar',
          sortOrder: 1,
          collapsedByDefault: false,
          enabled: true,
        },
        {
          id: 'furniture-material-top',
          displayName: 'Material',
          targetAttributes: ['material'],
          filterType: 'pill_select',
          placementSlot: 'top_bar',
          sortOrder: 2,
          collapsedByDefault: false,
          enabled: true,
        },
        {
          id: 'furniture-width-right',
          displayName: 'En Ölçüsü (sm)',
          targetAttributes: ['width_cm'],
          filterType: 'range_slider',
          placementSlot: 'right_sidebar',
          sortOrder: 1,
          collapsedByDefault: false,
          enabled: true,
        },
        {
          id: 'furniture-material-right',
          displayName: 'Material Seçimi',
          targetAttributes: ['material'],
          filterType: 'checkbox',
          placementSlot: 'right_sidebar',
          sortOrder: 2,
          collapsedByDefault: false,
          enabled: true,
        },
        {
          id: 'furniture-assembly-right',
          displayName: 'Quraşdırma Daxildir',
          targetAttributes: ['assembly_included'],
          filterType: 'toggle',
          placementSlot: 'right_sidebar',
          sortOrder: 3,
          collapsedByDefault: false,
          enabled: true,
        },
      ],
      search: [
        {
          id: 'header-furniture-search',
          displayName: 'İnteryer Axtarışı',
          placeholder: 'Mebel adı, SKU və ya material axtar...',
          builtInFields: ['title', 'sku', 'description'],
          targetAttributes: ['material'],
          placementSlot: 'header',
          matchStrategy: 'contains',
          minChars: 2,
          sortOrder: 1,
          enabled: true,
        },
      ],
      navigation: [
        {
          id: 'nav-home',
          label: 'Ana Səhifə',
          targetType: 'home',
          targetValue: '',
          placementSlot: 'header',
          sortOrder: 1,
          enabled: true,
        },
        {
          id: 'nav-about',
          label: 'Haqqımızda',
          targetType: 'page',
          targetValue: 'haqqimizda',
          pageTitle: 'İnteryer Studiyamız Haqqında',
          pageContent:
            'Təbii ağac, mərmər və məxmər teksturalı mebel kolleksiyaları ilə evinizə zəriflik qatın.\n\nÇatdırılma və quraşdırma xidməti mövcuddur.',
          placementSlot: 'header',
          sortOrder: 2,
          enabled: true,
        },
        {
          id: 'nav-track',
          label: 'Sifarişi İzlə',
          targetType: 'track_order',
          targetValue: '',
          placementSlot: 'header',
          sortOrder: 3,
          enabled: true,
        },
      ],
      banners: [
        {
          id: 'banner-furniture-living',
          title: 'Eviniz Üçün Minimalist İnteryer',
          subtitle: 'Təbii palıd və mərmər detallı müasir mebel dizaynları.',
          badgeText: 'DİZAYN SEÇİMİ',
          imageUrl: null,
          ctaLabel: null,
          ctaUrl: null,
          placementSlot: 'above_product_grid',
          sortOrder: 1,
          enabled: true,
        },
      ],
      shippingMethods: STARTER_SHIPPING_METHODS.map((m) => ({ ...m })),
      support: {
        whatsAppPhone: '+994 55 892 32 81',
        supportPhone: '+994 55 892 32 81',
        workingHours: 'Hər gün 09:00 – 21:00',
        faqs: [
          {
            id: 'furn-faq-1',
            question: 'Mebellərin quraşdırılması qiymətə daxildirmi?',
            answer: '"Quraşdırma Daxildir" nişanlı bütün mebellər ustalarımız tərəfindən ünvanda ödənişsiz yığılır.',
          },
          {
            id: 'furn-faq-2',
            question: 'Fərdi ölçü və ya rəng sifarişi mümkündürmü?',
            answer: 'Bəli, WhatsApp dəstək xəttimizlə əlaqə saxlayaraq seçilmiş modellər üçün ölçü və parça rəngi sifariş edə bilərsiniz.',
          },
          {
            id: 'furn-faq-3',
            question: 'İri ölçülü mebellər neçə günə çatdırılır?',
            answer: 'Anbarda hazır olan modellər Bakı və Abşeron üzrə 1–2 gün ərzində quraşdırma ilə birlikdə çatdırılır.',
          },
        ],
      },
      layout: {
        activeSlots: ['header', 'top_bar', 'right_sidebar', 'above_product_grid'],
        slotTitles: {
          top_bar: 'Rəng & Material',
          right_sidebar: 'Ölçü & Xidmətlər',
        },
      },
      semanticLayout: buildVerticalSemanticLayout({
        prefix: 'furn',
        brandTitle: 'Nordic Living Studio',
        brandBody: 'Təbii palıd, mərmər və məxmər detallı minimalist ev və ofis mebelləri.',
        announcementText: 'Bakı & Abşeron üzrə Çatdırılma və Pulsuz Quraşdırma Xidməti',
        headerHeight: 'standard',
        headerGlass: false,
        heroBadge: 'DİZAYN SEÇİMİ',
        heroTitle: 'Eviniz Üçün Minimalist İnteryer',
        heroSubtitle: 'En ölçüsünə (sm), ağac və parça teksturasına görə otağınıza uyğun mebel seçin.',
        heroCtaLabel: 'İnteryerə Bax',
        promoBadge: 'PULSUZ QURAŞDIRMA',
        promoTitle: 'Anbarda Hazır Modellərdə 1-2 Günə Təhvil',
        promoSubtitle: 'Ustalarımız tərəfindən ünvanda tam yığılma və zəmanət.',
        promoCtaLabel: 'Modelləri Gör',
        featuredTitle: 'Memar Seçimi Mebellər',
        featuredSubtitle: 'Qonaq otağı, yemək zonası və iş guşəsi üçün',
        featuredCols: 3,
        pdpGalleryLayout: 'stack',
        specTitle: 'Ölçü & Material Detalları',
        usageTitle: 'Quraşdırma və Baxım Bələdçisi',
        usageBody: 'Təbii ağac səthləri nəmli bezlə silib qurulayın, birbaşa günəş şüasından qoruyun.',
        sidebarPosition: 'right',
        sidebarPromoBadge: 'XİDMƏT',
        sidebarPromoTitle: 'Ünvanda Peşəkar Yığılma',
        sidebarPromoSubtitle: 'Quraşdırma daxil modelləri filtrdən seçə bilərsiniz.',
        footerTone: 'surface',
        includePromoSplit: true,
        includeCategoryBento: true,
        includeTrustBadges: true,
        includeFaq: true,
      }),
    }),
  },
  {
    id: 'flagship_pro_retail',
    placementBadge: 'left_sidebar + top_bar + mega_menu',
    az: {
      name: 'Flagship Pro Retail',
      description:
        'Bütün kateqoriyalar üçün yüksək kontrastlı, mega menyulu, endirim karuselli və hissə-hissə ödənişli universal vitrin.',
      strategyLabel: 'Triad Hero + Sol Panel + Üst Zolaq',
    },
    en: {
      name: 'Flagship Pro Retail',
      description:
        'High-contrast universal retail storefront with triad hero, flash deals, mega menu, installment badges, and key specs.',
      strategyLabel: 'Triad Hero + Left Sidebar + Top Bar',
    },
    build: (storeId: string): StoreConfigDocument => {
      const baseTheme = starterTheme('obsidian-glass');
      const theme: ThemeConfig = {
        ...baseTheme,
        presetId: 'custom',
        colors: {
          ...baseTheme.colors,
          background: '#F7F8FA',
          surface: '#FFFFFF',
          primary: '#0B0F19',
          onPrimary: '#FFFFFF',
          accent: '#E11D48',
          textPrimary: '#0B0F19',
          textSecondary: '#475569',
          border: '#E2E8F0',
        },
        productCard: {
          ...(baseTheme.productCard ?? {}),
          imageFit: 'contain',
          showInstallmentBadge: true,
          installmentMonths: 12,
          showKeySpecs: true,
          showStockBadge: true,
          showCompareAtPrice: true,
          showDiscountBadge: true,
          showNewBadge: true,
          showQuickAdd: true,
          showQuickView: true,
          badgePosition: 'top_left',
          desktopColumns: 4,
          mobileColumns: 2,
        },
      };

      const p = 'flagship';

      return {
        schemaVersion: '2.0',
        storeId,
        theme,
        modules: {
          products: true,
          categories: true,
          brands: true,
          attributes: true,
          filters: true,
          search: true,
          cart: true,
          orders: true,
          banners: true,
          wishlist: true,
          compare: true,
          reviews: true,
          coupons: true,
          shipping: true,
          variants: true,
          customers: true,
          support: true,
        },
        attributes: [
          {
            key: 'price_tier',
            displayName: 'Price Tier',
            dataType: 'select',
            options: [
              { value: 'value', label: 'Value' },
              { value: 'standard', label: 'Standard' },
              { value: 'premium', label: 'Premium' },
            ],
            required: false,
            filterable: true,
            searchable: false,
          },
          {
            key: 'variant_color',
            displayName: 'Color',
            dataType: 'select',
            options: [
              { value: 'black', label: 'Black', meta: { hex: '#0B0F19' } },
              { value: 'white', label: 'White', meta: { hex: '#FFFFFF' } },
              { value: 'slate', label: 'Slate', meta: { hex: '#64748B' } },
              { value: 'crimson', label: 'Crimson', meta: { hex: '#E11D48' } },
            ],
            required: false,
            filterable: true,
            searchable: false,
          },
          {
            key: 'in_stock_ready',
            displayName: 'In Stock Today',
            dataType: 'boolean',
            required: false,
            filterable: true,
            searchable: false,
          },
        ],
        filters: [
          {
            id: 'flagship-tier-top',
            displayName: 'Price Tier',
            targetAttributes: ['price_tier'],
            filterType: 'pill_select',
            placementSlot: 'top_bar',
            sortOrder: 1,
            collapsedByDefault: false,
            enabled: true,
          },
          {
            id: 'flagship-color-left',
            displayName: 'Color',
            targetAttributes: ['variant_color'],
            filterType: 'color_swatch',
            placementSlot: 'left_sidebar',
            sortOrder: 1,
            collapsedByDefault: false,
            enabled: true,
          },
          {
            id: 'flagship-stock-left',
            displayName: 'In Stock Today',
            targetAttributes: ['in_stock_ready'],
            filterType: 'toggle',
            placementSlot: 'left_sidebar',
            sortOrder: 2,
            collapsedByDefault: false,
            enabled: true,
          },
        ],
        search: [
          {
            id: 'header-flagship-search',
            displayName: 'Catalog Search',
            placeholder: 'Search products, brands, or SKU...',
            builtInFields: ['title', 'sku', 'description'],
            targetAttributes: ['price_tier', 'variant_color'],
            placementSlot: 'header',
            matchStrategy: 'contains',
            minChars: 2,
            sortOrder: 1,
            enabled: true,
          },
        ],
        navigation: [
          {
            id: 'nav-home',
            label: 'Ana Səhifə',
            targetType: 'home',
            targetValue: '',
            placementSlot: 'header',
            sortOrder: 1,
            enabled: true,
          },
          {
            id: 'nav-about',
            label: 'Haqqımızda',
            targetType: 'page',
            targetValue: 'haqqimizda',
            pageTitle: 'Mağazamız Haqqında',
            pageContent:
              'Geniş məhsul çeşidi, şəffaf qiymətlər, hissə-hissə ödəniş və sürətli çatdırılma ilə xidmətinizdəyik.\n\nSifarişlərinizi onlayn izləyə bilərsiniz.',
            placementSlot: 'header',
            sortOrder: 2,
            enabled: true,
          },
          {
            id: 'nav-track',
            label: 'Sifarişi İzlə',
            targetType: 'track_order',
            targetValue: '',
            placementSlot: 'header',
            sortOrder: 3,
            enabled: true,
          },
        ],
        banners: [
          {
            id: 'banner-flagship-promo',
            title: 'Mövsümün Seçilmiş Təklifləri',
            subtitle: '12 ayadək hissə-hissə ödəniş və sürətli çatdırılma imkanı.',
            badgeText: 'FLAGSHIP',
            imageUrl: null,
            ctaLabel: null,
            ctaUrl: null,
            placementSlot: 'above_product_grid',
            sortOrder: 1,
            enabled: true,
          },
        ],
        shippingMethods: STARTER_SHIPPING_METHODS.map((m) => ({ ...m })),
        support: {
          whatsAppPhone: '+994 55 892 32 81',
          supportPhone: '+994 55 892 32 81',
          workingHours: '09:00 – 21:00',
          faqs: [
            {
              id: 'flagship-faq-1',
              question: 'Hissə-hissə ödəniş necə işləyir?',
              answer: 'Seçilmiş məhsullar üçün 12 ayadək rahat hissə-hissə ödəniş şərtləri mövcuddur.',
            },
            {
              id: 'flagship-faq-2',
              question: 'Çatdırılma müddəti nə qədərdir?',
              answer: 'Standart kuryer 1–2 iş günü ərzində, ekspress xidmət isə 2 saat ərzində çatdırılır.',
            },
            {
              id: 'flagship-faq-3',
              question: 'Məhsulu qaytarmaq və ya dəyişmək mümkündürmü?',
              answer: 'Bəli, istifadə olunmamış məhsulları 14 gün ərzində rahatlıqla qaytara və ya dəyişə bilərsiniz.',
            },
          ],
        },
        layout: {
          activeSlots: [
            'header',
            'top_bar',
            'left_sidebar',
            'category_header',
            'above_product_grid',
          ],
          slotTitles: {
            top_bar: 'Quick Filters',
            left_sidebar: 'Refine Results',
          },
        },
        semanticLayout: {
          header: {
            announcementEnabled: true,
            announcementText: '12 ayadək hissə-hissə ödəniş · 150 AZN-dən yuxarı pulsuz çatdırılma',
            announcementCtaLabel: null,
            announcementCtaUrl: null,
            utilityBarEnabled: true,
            utilityHours: '09:00 – 21:00',
            enableMegaMenu: true,
            height: 'standard',
            sticky: true,
            glass: true,
            showCategoryRibbon: true,
            leftBlocks: [
              withBlockText('logo', `${p}-hdr-logo`, { title: 'Flagship Store' }),
              withBlockText('catalog_button', `${p}-hdr-catalog`, {}),
            ],
            centerBlocks: [
              withBlockText('search_bar', `${p}-hdr-search`, {}),
              withBlockText('header_filters', `${p}-hdr-filters`, {}),
              withBlockText('nav_links', `${p}-hdr-nav`, {}),
            ],
            rightBlocks: [
              withBlockText('help_trigger', `${p}-hdr-help`, {}),
              withBlockText('language_switcher', `${p}-hdr-lang`, {}),
              withBlockText('account_trigger', `${p}-hdr-account`, {}),
              withBlockText('wishlist_trigger', `${p}-hdr-wishlist`, {}),
              withBlockText('cart_trigger', `${p}-hdr-cart`, {}),
            ],
          },
          main: {
            sections: [
              withBlockText('hero_banner', `${p}-main-hero`, {
                badgeText: 'FLAGSHIP COLLECTION',
                title: 'Gündəlik və Premium Seçimlər Bir Arada',
                subtitle: 'Yüksək keyfiyyət, şəffaf qiymətlər və sürətli çatdırılma ilə rahat alış-veriş.',
                ctaLabel: 'Kataloqa Bax',
                ctaUrl: null,
                variantStyle: 'marketplace_triad',
              }),
              withBlockText('flash_deal_carousel', `${p}-main-flash`, {
                badgeText: 'GÜNÜN TƏKLİFİ',
                title: 'Məhdud Müddətli Endirimlər',
                subtitle: 'Seçilmiş məhsullarda xüsusi kampaniya qiymətləri',
                columnsDesktop: 4,
                columnsTablet: 2,
                columnsMobile: 2,
              }),
              withBlockText('category_bento', `${p}-main-categories`, {
                title: 'Kateqoriyalar üzrə Seçim',
                columnsDesktop: 4,
                columnsTablet: 2,
                columnsMobile: 2,
              }),
              withBlockText('horizontal_product_rail', `${p}-main-rail`, {
                title: 'Ən Çox Satılanlar',
                subtitle: 'Müştərilərin ən çox seçdiyi məhsullar',
                columnsDesktop: 4,
                columnsTablet: 2,
                columnsMobile: 2,
              }),
              withBlockText('catalog_explorer', `${p}-main-catalog`, {
                title: 'Tam Kataloq',
                columnsDesktop: 4,
                columnsTablet: 2,
                columnsMobile: 2,
              }),
              withBlockText('brand_marquee', `${p}-main-brands`, {
                title: 'Rəsmi Brendlər',
              }),
              withBlockText('trust_badges', `${p}-main-trust`, {
                title: 'Niyə Biz?',
                columnsDesktop: 4,
                columnsTablet: 2,
                columnsMobile: 1,
              }),
            ],
          },
          pdp: {
            galleryLayout: 'thumbnails_left',
            blocks: [
              withBlockText('breadcrumb_trail', `${p}-pdp-breadcrumb`, {}),
              withBlockText('product_summary', `${p}-pdp-summary`, {}),
              withBlockText('variant_selector', `${p}-pdp-variants`, {}),
              withBlockText('buy_actions', `${p}-pdp-buy`, {}),
              withBlockText('trust_strip', `${p}-pdp-trust`, {}),
              withBlockText('spec_table', `${p}-pdp-specs`, { title: 'Əsas Xüsusiyyətlər' }),
              withBlockText('usage_guide', `${p}-pdp-usage`, {
                title: 'Çatdırılma və Zəmanət',
                bodyText: 'Bütün məhsullar rəsmi zəmanət və 14 günlük qaytarılma imkanı ilə təqdim olunur.',
              }),
              withBlockText('reviews_section', `${p}-pdp-reviews`, {}),
              withBlockText('related_products', `${p}-pdp-related`, {}),
            ],
          },
          aside: {
            sidebarPosition: 'left',
            sidebarBlocks: [
              withBlockText('sidebar_search', `${p}-side-search`, {}),
              withBlockText('filter_group', `${p}-side-filters`, {}),
              withBlockText('sidebar_promo_card', `${p}-side-promo`, {
                badgeText: 'KAMPANİYA',
                title: '12 Ayadək Hissə-hissə',
                subtitle: 'Seçilmiş məhsullarda əlavə komissiyasız ödəniş imkanı.',
              }),
            ],
            cartDrawerBlocks: [
              withBlockText('cart_free_shipping_bar', `${p}-drawer-shipping`, {
                thresholdAmount: 150,
                enabled: true,
              }),
              withBlockText('cart_items_list', `${p}-drawer-items`, {}),
              withBlockText('cart_coupon_hint', `${p}-drawer-coupon`, { enabled: true }),
              withBlockText('cart_upsell_strip', `${p}-drawer-upsell`, {}),
              withBlockText('cart_summary_footer', `${p}-drawer-summary`, {}),
            ],
          },
          footer: {
            columnsDesktop: 4,
            tone: 'dark',
            copyrightText: null,
            showPoweredBy: true,
            blocks: [
              withBlockText('brand_about_column', `${p}-ftr-brand`, {
                title: 'Flagship Store',
                bodyText: 'Geniş çeşidli, yüksək keyfiyyətli və sürətli çatdırılmalı müasir onlayn mağaza.',
              }),
              withBlockText('footer_nav_column', `${p}-ftr-nav`, {}),
              withBlockText('contact_hours_column', `${p}-ftr-contact`, {}),
              withBlockText('payment_badges_column', `${p}-ftr-payment`, {}),
            ],
          },
        },
      };
    },
  },
];
