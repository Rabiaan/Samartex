export interface CategoryRecord {
  id: string;
  name: string;
  slug: string;
  description: string;
  cover_image: string;
  is_active: boolean;
  is_coming_soon: boolean;
  sort_order: number;
}

export interface CatalogRecord {
  id: string;
  category_id: string;
  name: string;
  slug: string;
  description: string;
  fabric_type: string;
  composition: string;
  width: string;
  use_cases: string[];
  cover_image: string;
  is_featured: boolean;
  sort_order: number;
  category?: CategoryRecord;
}

export interface ColorRecord {
  id: string;
  catalog_id: string;
  name: string;
  color_family: string;
  hex?: string | null;
  swatch_image: string;
  sort_order: number;
  designs?: DesignRecord[];
}

export interface DesignRecord {
  id: string;
  color_id: string;
  design_number: number;
  design_code: string;
  image_url: string;
  thumbnail_url: string;
  sort_order: number;
}

export interface CatalogDetail extends CatalogRecord {
  category: CategoryRecord;
  colors: (ColorRecord & { designs: DesignRecord[] })[];
}

export interface DesignSearchResult {
  design: DesignRecord;
  color: ColorRecord;
  catalog: CatalogRecord;
  category: CategoryRecord;
}

export interface FavoriteDesignItem {
  designId: string;
  designCode: string;
  designNumber: number;
  thumbnailUrl: string;
  imageUrl: string;
  colorName: string;
  colorSlug: string;
  catalogName: string;
  catalogSlug: string;
  categoryName: string;
  categorySlug: string;
}

export function slugifyValue(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
