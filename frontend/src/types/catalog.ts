export type ProductVisual =
  | 'laptop'
  | 'headphones'
  | 'monitor'
  | 'smartphone'
  | 'glasses'
  | 'mouse'
  | 'watch'
  | 'shirt'
  | 'bag'
  | 'shoe'
  | 'bottle'
  | 'droplet'
  | 'sparkles'
  | 'scissors'
  | 'sofa'
  | 'lamp'
  | 'armchair';

export interface Product {
  id: string;
  slug: string;
  title: string;
  price: number;
  compareAtPrice?: number;
  currency: 'AZN';
  rating: number;
  reviewCount: number;
  categorySlug: string;
  brand: string;
  chips: string[];
  attributes: Record<string, string | number>;
  imageUrl?: string;
  visual: ProductVisual;
  isNew?: boolean;
  stock: number;
}

export interface Category {
  slug: string;
  name: string;
}

export type FilterKind = 'checkbox' | 'range_slider' | 'pill_select' | 'color_swatch';

export interface FilterOption {
  value: string;
  label: string;
  swatch?: string;
}

export interface FilterDefinition {
  id: string;
  displayName: string;
  attributeKey: string;
  kind: FilterKind;
  options?: FilterOption[];
  min?: number;
  max?: number;
  unit?: string;
}

export interface Hero {
  title: string;
  subtitle: string;
  cta: string;
  visuals: ProductVisual[];
}

export interface StorefrontContent {
  storeName: string;
  searchPlaceholder: string;
  categories: Category[];
  hero: Hero;
  filters: FilterDefinition[];
  products: Product[];
}
