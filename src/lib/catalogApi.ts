import type {
  CategoryRecord,
  CatalogRecord,
  CatalogDetail,
  DesignSearchResult,
} from '../types/catalog';

export interface CatalogOverviewData {
  categories: CategoryRecord[];
  catalogs: (CatalogRecord & { category?: CategoryRecord })[];
  colorCounts: Record<string, number>;
}

export async function fetchCatalogOverview(): Promise<CatalogOverviewData> {
  const res = await fetch('/api/catalog/overview');
  if (!res.ok) throw new Error('Failed to load catalog overview');
  return res.json();
}

export async function fetchCategoryCatalogs(categorySlug: string): Promise<{
  category: CategoryRecord;
  catalogs: (CatalogRecord & { category: CategoryRecord; colorCount: number })[];
}> {
  const safeSlug = String(categorySlug || '').trim().slice(0, 80);
  const res = await fetch(`/api/catalog/categories/${encodeURIComponent(safeSlug)}`);
  if (!res.ok) throw new Error('Category not found');
  return res.json();
}

export async function fetchCatalogDetail(
  categorySlug: string,
  catalogSlug: string
): Promise<CatalogDetail> {
  const safeCategorySlug = String(categorySlug || '').trim().slice(0, 80);
  const safeCatalogSlug = String(catalogSlug || '').trim().slice(0, 80);
  const res = await fetch(
    `/api/catalog/items/${encodeURIComponent(safeCategorySlug)}/${encodeURIComponent(
      safeCatalogSlug
    )}`
  );
  if (!res.ok) throw new Error('Catalog not found');
  return res.json();
}

export async function searchCatalogsAndDesigns(params: {
  q?: string;
  category?: string;
  colorFamily?: string;
  useCase?: string;
}): Promise<{
  catalogs: (CatalogRecord & { category?: CategoryRecord })[];
  designs: DesignSearchResult[];
}> {
  const sp = new URLSearchParams();
  const qClean = (params.q || '').trim().slice(0, 120);
  const categoryClean = (params.category || '').trim().slice(0, 80);
  const colorFamilyClean = (params.colorFamily || '').trim().slice(0, 40);
  const useCaseClean = (params.useCase || '').trim().slice(0, 60);

  if (qClean) sp.set('q', qClean);
  if (categoryClean) sp.set('category', categoryClean);
  if (colorFamilyClean) sp.set('colorFamily', colorFamilyClean);
  if (useCaseClean) sp.set('useCase', useCaseClean);

  const res = await fetch(`/api/catalog/search?${sp.toString()}`);
  if (!res.ok) throw new Error('Search failed');
  return res.json();
}

export async function fetchCategories(): Promise<CategoryRecord[]> {
  const res = await fetch('/api/catalog/overview');
  if (!res.ok) throw new Error('Failed to load categories');
  const data = await res.json();
  return Array.isArray(data.categories) ? data.categories : [];
}

export async function fetchFeaturedProducts(): Promise<
  import('../data/catalog').Product[]
> {
  const res = await fetch('/api/featured-products');
  if (!res.ok) throw new Error('Failed to load featured products');
  const data = await res.json();
  return Array.isArray(data.products) ? data.products : [];
}

