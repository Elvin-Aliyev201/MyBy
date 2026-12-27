export const TenantStatus = {
  Active: 1,
  Suspended: 2,
} as const;
export type TenantStatusValue = (typeof TenantStatus)[keyof typeof TenantStatus];

export const ConfigVersionStatus = {
  Draft: 1,
  Validated: 2,
  Published: 3,
  Archived: 4,
} as const;
export type ConfigVersionStatusValue =
  (typeof ConfigVersionStatus)[keyof typeof ConfigVersionStatus];

export const CatalogAttributeDataType = {
  Select: 1,
  MultiSelect: 2,
  Range: 3,
  Boolean: 4,
  Text: 5,
} as const;
export type CatalogAttributeDataTypeValue =
  (typeof CatalogAttributeDataType)[keyof typeof CatalogAttributeDataType];

export const ProductStatus = {
  Draft: 1,
  Active: 2,
  Archived: 3,
} as const;
export type ProductStatusValue = (typeof ProductStatus)[keyof typeof ProductStatus];

export const PaymentMethod = {
  CashOnDelivery: 1,
  ManualTransfer: 2,
  OnlineCard: 3,
} as const;
export type PaymentMethodValue = (typeof PaymentMethod)[keyof typeof PaymentMethod];

export const OrderStatus = {
  Pending: 1,
  Confirmed: 2,
  Completed: 3,
  Cancelled: 4,
} as const;
export type OrderStatusValue = (typeof OrderStatus)[keyof typeof OrderStatus];

export const TenantMemberRole = {
  Manager: 1,
  Editor: 2,
  OrderOperator: 3,
  Analyst: 4,
  Custom: 5,
} as const;
export type TenantMemberRoleValue =
  (typeof TenantMemberRole)[keyof typeof TenantMemberRole];

export const TenantMemberStatus = {
  Active: 1,
  Suspended: 2,
} as const;
export type TenantMemberStatusValue =
  (typeof TenantMemberStatus)[keyof typeof TenantMemberStatus];

export const TENANT_PERMISSIONS = {
  CatalogRead: 'catalog.read',
  CatalogManage: 'catalog.manage',
  OrdersRead: 'orders.read',
  OrdersManage: 'orders.manage',
  StudioRead: 'studio.read',
  StudioManage: 'studio.manage',
  SettingsManage: 'settings.manage',
  TeamManage: 'team.manage',
  AnalyticsView: 'analytics.view',
  PaymentsManage: 'payments.manage',
} as const;

export type TenantPermissionKey =
  (typeof TENANT_PERMISSIONS)[keyof typeof TENANT_PERMISSIONS];

export type ConfigAttributeDataType =
  | 'select'
  | 'multi-select'
  | 'range'
  | 'boolean'
  | 'text';

export type ConfigFilterType =
  | 'checkbox'
  | 'radio'
  | 'dropdown'
  | 'range_slider'
  | 'toggle'
  | 'color_swatch'
  | 'pill_select';

export type ConfigPlacementSlot =
  | 'header'
  | 'top_bar'
  | 'left_sidebar'
  | 'right_sidebar'
  | 'category_header'
  | 'above_product_grid';

export type ConfigMatchStrategy = 'contains' | 'prefix';

export type NavigationTargetType = 'home' | 'track_order' | 'page' | 'category' | 'url';

export const PlatformRole = {
  User: 1,
  SuperAdmin: 2,
} as const;
export type PlatformRoleValue = (typeof PlatformRole)[keyof typeof PlatformRole];

export function isSuperAdminRole(role?: number | string | null): boolean {
  return role === 2 || String(role ?? '').toLowerCase() === 'superadmin';
}

export interface AuthResponse {
  userId: string;
  email: string;
  fullName: string;
  avatarUrl?: string | null;
  platformRole?: number | string | null;
  accessToken: string;
  accessTokenExpiresAtUtc: string;
  refreshToken: string;
  refreshTokenExpiresAtUtc: string;
}

export interface UserProfileResponse {
  userId: string;
  email: string;
  fullName: string;
  avatarUrl?: string | null;
  platformRole?: number | string | null;
  status: number;
  primaryProvider: number;
  defaultTenantId: string | null;
  createdAtUtc: string;
}

export interface TenantResponse {
  id: string;
  ownerUserId: string;
  slug: string;
  name: string;
  status: TenantStatusValue;
  activeConfigVersionId: string | null;
  logoUrl?: string | null;
  faviconUrl?: string | null;
  createdAtUtc: string;
  updatedAtUtc: string | null;
}

export interface LayoutSlotResponse {
  slotKey: string;
  displayName: string;
  allowedWidgetTypes: string[];
  maxWidgets: number;
  layoutOrientation: string;
  responsiveBehavior: string;
}

export interface ModulesConfig {
  products: boolean;
  categories: boolean;
  brands: boolean;
  attributes: boolean;
  filters: boolean;
  search: boolean;
  cart: boolean;
  orders: boolean;
  banners?: boolean;
  wishlist?: boolean;
  compare?: boolean;
  reviews?: boolean;
  coupons?: boolean;
  shipping?: boolean;
  variants?: boolean;
  customers?: boolean;
  support?: boolean;
}

export interface AttributeOptionConfig {
  value: string;
  label: string;
  meta?: Record<string, string> | null;
}

export interface RangeBoundsConfig {
  min: number;
  max: number;
  step: number;
}

export interface AttributeDefinitionConfig {
  key: string;
  displayName: string;
  dataType: ConfigAttributeDataType;
  unit?: string | null;
  options?: AttributeOptionConfig[] | null;
  rangeBounds?: RangeBoundsConfig | null;
  categoryScope?: string[] | null;
  required: boolean;
  filterable: boolean;
  searchable: boolean;
}

export interface FilterWidgetConfig {
  id: string;
  displayName: string;
  targetAttributes: string[];
  filterType: ConfigFilterType;
  placementSlot: ConfigPlacementSlot;
  categoryScope?: string[] | null;
  sortOrder: number;
  collapsedByDefault: boolean;
  enabled: boolean;
}

export interface SearchWidgetConfig {
  id: string;
  displayName: string;
  placeholder: string;
  builtInFields: string[];
  targetAttributes: string[];
  placementSlot: ConfigPlacementSlot;
  matchStrategy: ConfigMatchStrategy;
  minChars: number;
  sortOrder: number;
  enabled: boolean;
}

export interface NavigationItemConfig {
  id: string;
  label: string;
  targetType: NavigationTargetType;
  targetValue: string;
  pageTitle?: string | null;
  pageContent?: string | null;
  placementSlot: ConfigPlacementSlot;
  sortOrder: number;
  enabled: boolean;
}

export interface LayoutConfig {
  activeSlots: string[];
  slotTitles?: Record<string, string> | null;
}

export interface BannerWidgetConfig {
  id: string;
  title: string;
  subtitle?: string | null;
  badgeText?: string | null;
  imageUrl?: string | null;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  placementSlot: ConfigPlacementSlot;
  sortOrder: number;
  enabled: boolean;
}

export interface ShippingMethodConfig {
  id: string;
  name: string;
  description?: string | null;
  price: number;
  freeOverAmount?: number | null;
  estimatedDays?: string | null;
  zone?: string | null;
  cutOffHour?: number | null;
  sameDayEligible?: boolean;
  isPickup?: boolean;
  pickupAddress?: string | null;
  enabled: boolean;
}

export interface SupportFaqItemConfig {
  id: string;
  question: string;
  answer: string;
}

export interface SupportConfig {
  whatsAppPhone?: string | null;
  supportPhone?: string | null;
  supportEmail?: string | null;
  workingHours?: string | null;
  faqs?: SupportFaqItemConfig[] | null;
}

export type ThemeCardStyle =
  | 'flat_minimal'
  | 'clean_bordered'
  | 'soft_shadow'
  | 'frosted_glass';

export type ThemeCardRadius = 'sharp' | 'soft' | 'rounded' | 'pill';

export type ThemeImageRatio = '1:1' | '4:5' | '4:3' | '2:3';

export type ProductCardImageFit = 'cover' | 'contain';

export type ProductCardHoverEffect = 'none' | 'zoom' | 'second_image' | 'swap_image' | 'lift';

export type ProductCardTextAlign = 'left' | 'center';

export type ProductCardBadgePosition = 'top_left' | 'top_right' | 'bottom_left' | 'inline';

export type HeaderLayoutVariant =
  | 'classic'
  | 'centered_logo'
  | 'retail_two_row'
  | 'minimal'
  | 'retail_marketplace'
  | 'luxury_editorial'
  | 'floating_pill'
  | 'double_deck';

export type ProductCardArchitecture =
  | 'tech_spec_card'
  | 'editorial_poster'
  | 'minimal_gallery'
  | 'compact_deal_tile';

export interface ThemeProductCardConfig {
  architecture?: ProductCardArchitecture | null;
  imageFit?: ProductCardImageFit | null;
  imagePaddingPx?: number | null;
  hoverEffect?: ProductCardHoverEffect | null;
  textAlign?: ProductCardTextAlign | null;
  titleMaxLines?: number | null;
  showSwatches?: boolean | null;
  showQuickAdd?: boolean | null;
  showRating?: boolean | null;
  showCompareAtPrice?: boolean | null;
  showDiscountBadge?: boolean | null;
  showNewBadge?: boolean | null;
  showLowStockBadge?: boolean | null;
  badgePosition?: ProductCardBadgePosition | null;
  desktopColumns?: number | null;
  mobileColumns?: number | null;
  gridGapPx?: number | null;
  showInstallmentBadge?: boolean | null;
  installmentMonths?: number | null;
  showFreeShippingBadge?: boolean | null;
  freeShippingThreshold?: number | null;
  showQuickView?: boolean | null;
  showKeySpecs?: boolean | null;
  showStockBadge?: boolean | null;
}

export type ThemeButtonVariant =
  | 'solid_sharp'
  | 'solid_rounded'
  | 'pill_filled'
  | 'outline_minimal';

export type ThemeBadgeStyle = 'soft_pill' | 'solid_tag' | 'outline_mono';

export type ThemeShadowPreset = 'none' | 'soft' | 'medium' | 'hard';

export type ThemeDensity = 'compact' | 'default' | 'airy' | 'editorial';

export type ThemeMotionPreset = 'none' | 'subtle' | 'smooth' | 'energetic';

export type ThemeTextTransform = 'none' | 'uppercase' | 'capitalize';

export interface ThemeColorsConfig {
  background: string;
  surface: string;
  primary: string;
  onPrimary: string;
  accent: string;
  textPrimary: string;
  textSecondary: string;
  border: string;
}

export interface ThemeColorSchemeConfig {
  id: string;
  name: string;
  background: string;
  surface: string;
  textPrimary: string;
  textSecondary: string;
  primary: string;
  onPrimary: string;
  border: string;
  backgroundGradient?: string | null;
}

export interface ThemeShapeConfig {
  buttonRadiusPx?: number | null;
  cardRadiusPx?: number | null;
  inputRadiusPx?: number | null;
  badgeRadiusPx?: number | null;
  borderWidthPx?: number | null;
  shadowPreset?: ThemeShadowPreset | null;
}

export interface ThemeTypographyConfig {
  headingFont: string;
  bodyFont: string;
  monoFont: string;
  labelFont?: string | null;
  baseSizePx?: number | null;
  scaleRatio?: number | null;
  headingWeight?: number | null;
  bodyWeight?: number | null;
  labelWeight?: number | null;
  headingLetterSpacingEm?: number | null;
  labelLetterSpacingEm?: number | null;
  headingTextTransform?: ThemeTextTransform | null;
  labelTextTransform?: ThemeTextTransform | null;
}

export interface ThemeComponentsConfig {
  cardStyle: ThemeCardStyle;
  cardRadius: ThemeCardRadius;
  cardImageRatio: ThemeImageRatio;
  buttonVariant: ThemeButtonVariant;
  badgeStyle: ThemeBadgeStyle;
}

export interface ThemeEffectsConfig {
  enableGlassmorphism: boolean;
}

export interface ThemeAtomsConfig {
  headerBorderStyle?:
    | 'none'
    | 'hairline'
    | 'solid'
    | 'dashed'
    | 'double'
    | 'gradient_glow'
    | 'glass_shadow'
    | null;
  dividerStyle?:
    | 'none'
    | 'hairline'
    | 'solid'
    | 'dashed'
    | 'double'
    | 'gradient_fade'
    | 'glow_accent'
    | null;
  dividerThicknessPx?: number | null;
  carouselArrowIcon?: 'chevron' | 'arrow' | 'thin_arrow' | 'caret' | null;
  carouselArrowShape?:
    | 'circle_solid'
    | 'circle_glass'
    | 'square_sharp'
    | 'pill_floating'
    | 'bare_icon'
    | null;
  carouselPagination?: 'dots' | 'progress_bar' | 'pill_expand' | 'fraction' | null;
  buttonHoverEffect?: 'none' | 'lift' | 'fill_sweep' | 'glow' | 'scale' | null;
  checkboxStyle?:
    | 'square_sharp'
    | 'rounded_soft'
    | 'filled_check'
    | 'pill_toggle'
    | 'minimal_dot'
    | null;
  inputStyle?: 'outlined' | 'filled_surface' | 'bottom_border_editorial' | 'glass' | null;
  footerBorderStyle?:
    | 'none'
    | 'hairline'
    | 'solid'
    | 'dashed'
    | 'double'
    | 'gradient_glow'
    | null;
  navLinkHoverStyle?:
    | 'color_shift'
    | 'underline_slide'
    | 'pill_bg'
    | 'dot_indicator'
    | 'overline'
    | null;
  sectionSurfaceStyle?:
    | 'flat'
    | 'elevated_card'
    | 'bordered_frame'
    | 'subtle_tint'
    | 'glass_panel'
    | null;
  badgeShape?: 'pill' | 'rounded' | 'sharp' | 'outline_tag' | null;
  priceStyle?: 'bold_clean' | 'accent_highlight' | 'editorial_serif' | 'mono_tabular' | null;
  overlayBackdropStyle?: 'dim' | 'blur_light' | 'blur_dark' | 'vignette' | null;
  dividerAssetId?: string | null;
  dividerColor?: string | null;
  headerBorderColor?: string | null;
  headerDividerAssetId?: string | null;
  footerBorderColor?: string | null;
  footerDividerAssetId?: string | null;
}

export interface ThemeConfig {
  presetId?: string | null;
  colors: ThemeColorsConfig;
  typography: ThemeTypographyConfig;
  components: ThemeComponentsConfig;
  effects?: ThemeEffectsConfig | null;
  colorSchemes?: ThemeColorSchemeConfig[] | null;
  shape?: ThemeShapeConfig | null;
  density?: ThemeDensity | null;
  motionPreset?: ThemeMotionPreset | null;
  productCard?: ThemeProductCardConfig | null;
  atoms?: ThemeAtomsConfig | null;
}

export type SemanticZoneKey = 'header' | 'main' | 'pdp' | 'sidebar' | 'cart_drawer' | 'footer';
export type HeaderHeightOption = 'compact' | 'standard' | 'tall';
export type PdpGalleryLayout = 'thumbnails_bottom' | 'thumbnails_left' | 'stack';
export type SidebarPositionOption = 'left' | 'right' | 'both' | 'none';
export type FooterToneOption = 'surface' | 'dark' | 'glass';
export type FooterLayoutArchetype = 'multi_column_retail' | 'minimal_editorial' | 'newsletter_split';
export type FilterLayoutArchetype = 'left_sidebar' | 'top_drawer' | 'inline_pills';
export type PdpLayoutArchetype = 'retail_classic' | 'luxury_sticky_stack' | 'centered_showcase';

export interface SemanticSlideConfig {
  id: string;
  badgeText?: string | null;
  title?: string | null;
  subtitle?: string | null;
  imageUrl?: string | null;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
}

export interface SemanticBlockStyleConfig {
  colorSchemeId?: string | null;
  width?: 'full' | 'boxed' | 'narrow' | null;
  paddingY?: 'none' | 'sm' | 'md' | 'lg' | 'xl' | null;
  paddingYCustomPx?: number | null;
  overlayOpacity?: number | null;
  dividerTop?: string | null;
  dividerBottom?: string | null;
  dividerTopColor?: string | null;
  dividerBottomColor?: string | null;
  dividerHeightPx?: number | null;
  dividerStrokeWidth?: number | null;
  borderWidthPx?: number | null;
  borderStyle?: 'none' | 'solid' | 'dashed' | 'dotted' | 'double' | null;
  borderRadiusPx?: number | null;
  shadowPreset?: 'none' | 'soft' | 'medium' | 'hard' | null;
  headingFont?: string | null;
  bodyFont?: string | null;
  backgroundPattern?: 'none' | 'mesh_glow' | 'dots' | 'grid_subtle' | null;
  backgroundImageUrl?: string | null;
  backgroundVideoUrl?: string | null;
  backgroundColor?: string | null;
  surfaceColor?: string | null;
  textColor?: string | null;
  accentColor?: string | null;
  borderColor?: string | null;
  backgroundGradient?: string | null;
}

export interface SemanticBlockConfig {
  id: string;
  type: string;
  title?: string | null;
  subtitle?: string | null;
  badgeText?: string | null;
  bodyText?: string | null;
  imageUrl?: string | null;
  videoUrl?: string | null;
  iconId?: string | null;
  lottieUrl?: string | null;
  ctaLabel?: string | null;
  ctaUrl?: string | null;
  columnsDesktop: number;
  columnsTablet: number;
  columnsMobile: number;
  thresholdAmount?: number | null;
  variantStyle?: string | null;
  slides?: SemanticSlideConfig[] | null;
  autoplayIntervalMs?: number | null;
  sectionStyle?: SemanticBlockStyleConfig | null;
  visibleDesktop: boolean;
  visibleMobile: boolean;
  enabled: boolean;
}

export interface HeaderUtilityLinkConfig {
  label: string;
  url: string;
}

export interface HeaderZoneConfig {
  announcementEnabled: boolean;
  announcementText?: string | null;
  announcementCtaLabel?: string | null;
  announcementCtaUrl?: string | null;
  utilityBarEnabled?: boolean | null;
  utilityPhone?: string | null;
  utilityLocation?: string | null;
  utilityHours?: string | null;
  utilityLinks?: HeaderUtilityLinkConfig[] | null;
  height: HeaderHeightOption;
  heightPx?: number | null;
  maxWidthPx?: number | null;
  paddingX?: number | null;
  sticky: boolean;
  glass: boolean;
  showCategoryRibbon: boolean;
  layoutVariant?: HeaderLayoutVariant | null;
  transparentOverlay?: boolean | null;
  announcementMessages?: string[] | null;
  announcementIntervalSec?: number | null;
  enableMegaMenu?: boolean | null;
  megaMenuPromoTitle?: string | null;
  megaMenuPromoSubtitle?: string | null;
  megaMenuPromoCtaLabel?: string | null;
  megaMenuPromoCtaUrl?: string | null;
  backgroundImageUrl?: string | null;
  backgroundVideoUrl?: string | null;
  backgroundOverlayOpacity?: number | null;
  backgroundColor?: string | null;
  textColor?: string | null;
  accentColor?: string | null;
  borderColor?: string | null;
  backgroundGradient?: string | null;
  dividerBottom?: string | null;
  dividerColor?: string | null;
  dividerHeightPx?: number | null;
  leftBlocks: SemanticBlockConfig[];
  centerBlocks: SemanticBlockConfig[];
  rightBlocks: SemanticBlockConfig[];
}

export interface MainZoneConfig {
  maxWidthPx?: number | null;
  sectionGapPx?: number | null;
  paddingY?: number | null;
  sections: SemanticBlockConfig[];
}

export interface PdpZoneConfig {
  galleryLayout: PdpGalleryLayout;
  layoutVariant?: PdpLayoutArchetype | null;
  maxWidthPx?: number | null;
  galleryWidthPercent?: number | null;
  blocks: SemanticBlockConfig[];
}

export interface AsideZoneConfig {
  sidebarPosition: SidebarPositionOption;
  filterLayoutVariant?: FilterLayoutArchetype | null;
  sidebarWidthPx?: number | null;
  cartDrawerWidthPx?: number | null;
  sidebarBlocks: SemanticBlockConfig[];
  cartDrawerBlocks: SemanticBlockConfig[];
}

export interface FooterZoneConfig {
  columnsDesktop: number;
  tone: FooterToneOption;
  layoutVariant?: FooterLayoutArchetype | null;
  maxWidthPx?: number | null;
  paddingY?: number | null;
  copyrightText?: string | null;
  showPoweredBy: boolean;
  backgroundImageUrl?: string | null;
  backgroundVideoUrl?: string | null;
  backgroundOverlayOpacity?: number | null;
  backgroundColor?: string | null;
  textColor?: string | null;
  accentColor?: string | null;
  borderColor?: string | null;
  backgroundGradient?: string | null;
  dividerTop?: string | null;
  dividerColor?: string | null;
  dividerHeightPx?: number | null;
  blocks: SemanticBlockConfig[];
}

export interface SemanticLayoutConfig {
  header: HeaderZoneConfig;
  main: MainZoneConfig;
  pdp: PdpZoneConfig;
  aside: AsideZoneConfig;
  footer: FooterZoneConfig;
}

export interface StoreConfigDocument {
  schemaVersion: string;
  storeId: string;
  modules: ModulesConfig;
  attributes: AttributeDefinitionConfig[];
  filters: FilterWidgetConfig[];
  search: SearchWidgetConfig[];
  navigation?: NavigationItemConfig[] | null;
  banners?: BannerWidgetConfig[] | null;
  shippingMethods?: ShippingMethodConfig[] | null;
  support?: SupportConfig | null;
  theme?: ThemeConfig | null;
  layout: LayoutConfig;
  semanticLayout?: SemanticLayoutConfig | null;
}

export interface ConfigValidationErrorItem {
  code?: string;
  description?: string;
  message?: string;
  path?: string;
  Code?: string;
  Description?: string;
  Message?: string;
  Path?: string;
}

export interface StoreConfigVersionResponse {
  id: string;
  tenantId: string;
  versionNumber: number;
  status: ConfigVersionStatusValue;
  configJson: string;
  validationErrorsJson: string | null;
  publishedAtUtc: string | null;
  createdAtUtc: string;
  updatedAtUtc: string | null;
}

export interface StorefrontConfigResponse {
  tenantId: string;
  slug: string;
  storeName: string;
  versionNumber: number;
  publishedAtUtc: string | null;
  config: StoreConfigDocument;
  logoUrl?: string | null;
  faviconUrl?: string | null;
}

export interface CategoryResponse {
  id: string;
  tenantId: string;
  parentId: string | null;
  slug: string;
  displayName: string;
  sortOrder: number;
  isActive: boolean;
  createdAtUtc: string;
  updatedAtUtc: string | null;
}

export interface AttributeOptionDto {
  value: string;
  label: string;
  meta?: Record<string, string> | null;
}

export interface RangeBoundsDto {
  min: number;
  max: number;
  step: number;
}

export interface AttributeDefinitionResponse {
  id: string;
  tenantId: string;
  key: string;
  displayName: string;
  dataType: CatalogAttributeDataTypeValue;
  unit: string | null;
  options: AttributeOptionDto[] | null;
  rangeBounds: RangeBoundsDto | null;
  categoryScope: string[] | null;
  isFilterable: boolean;
  isSearchable: boolean;
  isRequired: boolean;
  createdAtUtc: string;
  updatedAtUtc: string | null;
}

export interface ProductAttributeInput {
  key: string;
  value: string | number | boolean | string[];
}

export interface ProductAttributeValueResponse {
  attributeDefinitionId: string;
  key: string;
  displayName: string;
  dataType: CatalogAttributeDataTypeValue;
  unit: string | null;
  valueText: string | null;
  valueNumber: number | null;
  valueBoolean: boolean | null;
  valueArray: string[] | null;
}

export interface ProductResponse {
  id: string;
  tenantId: string;
  categoryId: string;
  sku: string;
  title: string;
  slug: string;
  description: string | null;
  price: number;
  compareAtPrice?: number | null;
  currency: string;
  stockQuantity: number;
  status: ProductStatusValue;
  imageUrls: string[];
  attributes: ProductAttributeValueResponse[];
  createdAtUtc: string;
  updatedAtUtc: string | null;
}

export interface CatalogPagedResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface UploadedMediaResponse {
  url: string;
  fileName: string;
  sizeBytes: number;
  contentType: string;
}

export interface DiscoveryFacetOptionResponse {
  value: string;
  label: string;
  count: number;
  meta?: Record<string, string> | null;
}

export interface DiscoveryFilterWidgetResponse {
  id: string;
  displayName: string;
  targetAttributes: string[];
  filterType: string;
  placementSlot: string;
  sortOrder: number;
  collapsedByDefault: boolean;
  unit: string | null;
  rangeMin: number | null;
  rangeMax: number | null;
  rangeStep: number | null;
  options: DiscoveryFacetOptionResponse[];
}

export interface DiscoverySearchWidgetResponse {
  id: string;
  displayName: string;
  placeholder: string;
  placementSlot: string;
  matchStrategy: string;
  minChars: number;
  sortOrder: number;
}

export interface DiscoverySlotResponse {
  slotKey: string;
  displayName: string;
  layoutOrientation: string;
  responsiveBehavior: string;
  maxWidgets: number;
  searchWidgets: DiscoverySearchWidgetResponse[];
  filterWidgets: DiscoveryFilterWidgetResponse[];
}

export interface DiscoveryLayoutResponse {
  tenantId: string;
  storeSlug: string;
  storeName: string;
  configVersionNumber: number;
  categorySlug: string | null;
  slots: DiscoverySlotResponse[];
}

export interface DiscoveryFilterInput {
  filterId: string;
  values?: string[] | null;
  min?: number | null;
  max?: number | null;
  boolValue?: boolean | null;
}

export interface DiscoverySearchRequest {
  categorySlug?: string | null;
  searchId?: string | null;
  searchTerm?: string | null;
  filters?: DiscoveryFilterInput[] | null;
  sortBy?: string | null;
  page: number;
  pageSize: number;
}

export interface DiscoveryAppliedFilterResponse {
  filterId: string;
  displayName: string;
  values: string[] | null;
  min: number | null;
  max: number | null;
  boolValue: boolean | null;
}

export interface DiscoveryProductAttributeSnapshot {
  attributeDefinitionId: string;
  key: string;
  displayName: string;
  dataType: string;
  unit: string | null;
  valueText: string | null;
  valueNumber: number | null;
  valueBoolean: boolean | null;
  valueArray: string[] | null;
}

export interface DiscoveryProductResponse {
  id: string;
  categoryId: string;
  categorySlug: string;
  sku: string;
  title: string;
  slug: string;
  description: string | null;
  price: number;
  compareAtPrice?: number | null;
  currency: string;
  stockQuantity: number;
  imageUrls: string[];
  attributes: DiscoveryProductAttributeSnapshot[];
  createdAtUtc: string;
}

export interface DiscoverySearchResponse {
  tenantId: string;
  storeSlug: string;
  categorySlug: string | null;
  searchTerm: string | null;
  sortBy: string;
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  appliedFilters: DiscoveryAppliedFilterResponse[];
  facets: DiscoveryFilterWidgetResponse[];
  products: DiscoveryProductResponse[];
}

export interface DiscoverySuggestProductResponse {
  id: string;
  title: string;
  slug: string;
  sku: string;
  price: number;
  compareAtPrice?: number | null;
  currency: string;
  thumbnailUrl?: string | null;
  categorySlug: string;
  stockQuantity: number;
}

export interface DiscoverySuggestCategoryResponse {
  id: string;
  name: string;
  slug: string;
}

export interface DiscoverySuggestBrandResponse {
  id: string;
  name: string;
  slug: string;
  logoUrl?: string | null;
}

export interface DiscoverySuggestResponse {
  products: DiscoverySuggestProductResponse[];
  categories: DiscoverySuggestCategoryResponse[];
  brands: DiscoverySuggestBrandResponse[];
}

export interface CartItemResponse {
  id: string;
  productId: string;
  variantId?: string | null;
  variantNameSnapshot?: string | null;
  productTitleSnapshot: string;
  skuSnapshot: string;
  quantity: number;
  unitPriceSnapshot: number;
  currency: string;
  lineTotal: number;
}

export interface CartResponse {
  id: string;
  tenantId: string;
  sessionToken: string;
  status: number;
  expiresAtUtc: string;
  currency: string | null;
  totalAmount: number;
  items: CartItemResponse[];
}

export interface OrderItemResponse {
  id: string;
  productId: string;
  variantId?: string | null;
  variantNameSnapshot?: string | null;
  productTitleSnapshot: string;
  skuSnapshot: string;
  attributesSnapshotJson: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
}

export interface OrderResponse {
  id: string;
  tenantId: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  shippingAddress: string;
  notes: string | null;
  status: OrderStatusValue;
  paymentMethod: PaymentMethodValue;
  currency: string;
  subtotalAmount?: number;
  discountAmount?: number;
  couponCode?: string | null;
  shippingMethodName?: string | null;
  shippingFee?: number;
  totalAmount: number;
  createdAtUtc: string;
  updatedAtUtc: string | null;
  items: OrderItemResponse[];
}

export interface BrandResponse {
  id: string;
  tenantId: string;
  name: string;
  slug: string;
  logoUrl: string | null;
  isActive: boolean;
  sortOrder: number;
  createdAtUtc: string;
  updatedAtUtc: string | null;
}

export const CouponDiscountType = {
  Percentage: 1,
  FixedAmount: 2,
} as const;

export type CouponDiscountTypeValue =
  (typeof CouponDiscountType)[keyof typeof CouponDiscountType];

export interface CouponResponse {
  id: string;
  tenantId: string;
  code: string;
  discountType: CouponDiscountTypeValue;
  discountValue: number;
  minOrderAmount: number | null;
  maxUsageCount: number | null;
  currentUsageCount: number;
  expiresAtUtc: string | null;
  isActive: boolean;
  createdAtUtc: string;
  updatedAtUtc: string | null;
}

export interface CouponValidationResponse {
  code: string;
  discountType: CouponDiscountTypeValue;
  discountValue: number;
  discountAmount: number;
  finalSubtotal: number;
}

export interface OrdersPagedResponse<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface ProductReviewResponse {
  id: string;
  productId: string;
  productTitle: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  isApproved: boolean;
  createdAtUtc: string;
}

export interface ProductReviewsSummaryResponse {
  averageRating: number;
  totalCount: number;
  reviews: ProductReviewResponse[];
}

export interface ProductVariantResponse {
  id: string;
  tenantId: string;
  productId: string;
  sku: string;
  name: string;
  options: Record<string, string>;
  price: number;
  compareAtPrice: number | null;
  costPrice?: number | null;
  swatchHex?: string | null;
  imageUrl?: string | null;
  stockQuantity: number;
  isActive: boolean;
  sortOrder: number;
  createdAtUtc: string;
  updatedAtUtc: string | null;
}

export interface StoreCustomerAuthResponse {
  customerId: string;
  fullName: string;
  email: string;
  phone: string;
  defaultAddress: string | null;
  sessionToken: string;
}

export interface StoreCustomerMeResponse {
  customerId: string;
  fullName: string;
  email: string;
  phone: string;
  defaultAddress: string | null;
  createdAtUtc: string;
  orders: OrderResponse[];
}

export interface AdminCustomerSummaryResponse {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  defaultAddress: string | null;
  ordersCount: number;
  totalSpent: number;
  tags: string[];
  lastOrderAtUtc: string | null;
  createdAtUtc: string;
}

export interface TenantAccessResponse {
  tenantId: string;
  isOwner: boolean;
  role: string;
  permissions: string[];
}

export interface TenantMemberResponse {
  id: string;
  tenantId: string;
  userId: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  role: string;
  status: string;
  isOwner: boolean;
  permissions: string[];
  createdAtUtc: string;
}

export interface AddTenantMemberRequest {
  email: string;
  role: TenantMemberRoleValue;
  permissions?: string[] | null;
}

export interface UpdateTenantMemberRequest {
  role: TenantMemberRoleValue;
  permissions: string[];
  status: TenantMemberStatusValue;
}

export interface TenantAuditLogResponse {
  id: string;
  tenantId: string;
  actorUserId: string;
  actorEmail: string;
  actorFullName: string;
  action: string;
  entityType: string;
  entityId: string | null;
  summary: string | null;
  createdAtUtc: string;
}

export interface PagedAuditLogsResponse {
  items: TenantAuditLogResponse[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export const OrderReturnStatus = {
  Requested: 1,
  Approved: 2,
  Rejected: 3,
  Refunded: 4,
} as const;
export type OrderReturnStatusValue =
  (typeof OrderReturnStatus)[keyof typeof OrderReturnStatus];

export interface BulkUpdateOrderStatusRequest {
  orderIds: string[];
  status: OrderStatusValue;
}

export interface BulkUpdateOrderStatusResponse {
  updatedCount: number;
  skippedCount: number;
  updatedIds: string[];
  errors: string[];
}

export interface OrderReturnItemResponse {
  id: string;
  orderItemId: string;
  productId: string;
  variantId?: string | null;
  productTitleSnapshot: string;
  skuSnapshot: string;
  variantNameSnapshot?: string | null;
  quantity: number;
  unitPrice: number;
  lineRefundAmount: number;
}

export interface OrderReturnResponse {
  id: string;
  tenantId: string;
  orderId: string;
  orderNumber: string;
  returnNumber: string;
  status: OrderReturnStatusValue;
  reason: string;
  adminNotes?: string | null;
  refundAmount: number;
  currency: string;
  restockItems: boolean;
  stockRestored: boolean;
  createdAtUtc: string;
  updatedAtUtc?: string | null;
  processedAtUtc?: string | null;
  items: OrderReturnItemResponse[];
}

export interface CreateOrderReturnItemInput {
  orderItemId: string;
  quantity: number;
}

export interface CreateOrderReturnRequest {
  reason: string;
  restockItems: boolean;
  items: CreateOrderReturnItemInput[];
}

export interface UpdateOrderReturnStatusRequest {
  status: OrderReturnStatusValue;
  adminNotes?: string | null;
}
