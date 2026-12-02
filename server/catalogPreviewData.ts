import crypto from 'crypto';
import {
  SEED_CATEGORIES,
  SEED_CATALOGS,
  buildSeedColorsAndDesigns,
} from '../scripts/seed-data';
import { FEATURED_PRODUCTS, type Product } from '../src/data/catalog';
import {
  slugifyValue,
  type CategoryRecord,
  type CatalogRecord,
  type ColorRecord,
  type DesignRecord,
  type DesignSearchResult,
} from '../src/types/catalog';

const { colors: SEED_COLORS, designs: SEED_DESIGNS } = buildSeedColorsAndDesigns();

// Mutable in-memory preview store used ONLY when DATABASE_URL is unconfigured outside production.
const previewCategories: CategoryRecord[] = SEED_CATEGORIES.map((c) => ({ ...c }));
const previewCatalogs: CatalogRecord[] = SEED_CATALOGS.map((c) => ({
  ...c,
  use_cases: [...c.use_cases],
}));
const previewColors: ColorRecord[] = SEED_COLORS.map((c) => ({ ...c }));
const previewDesigns: DesignRecord[] = SEED_DESIGNS.map((d) => ({ ...d }));
let previewFeaturedProducts: Product[] = FEATURED_PRODUCTS.map((p) => ({
  ...p,
  priceRange: p.priceRange ? { ...p.priceRange } : undefined,
  variants: p.variants ? p.variants.map((v) => ({ ...v })) : undefined,
}));

export function getPreviewSitemapRows(): {
  categories: Array<{ id: string; slug: string }>;
  catalogs: Array<{ id: string; categoryId: string; slug: string }>;
} {
  return {
    categories: previewCategories
      .filter((c) => c.is_active)
      .map((c) => ({ id: c.id, slug: c.slug })),
    catalogs: previewCatalogs.map((c) => ({
      id: c.id,
      categoryId: c.category_id,
      slug: c.slug,
    })),
  };
}

export function getPreviewCatalogOverview(): {
  categories: CategoryRecord[];
  catalogs: (CatalogRecord & { category?: CategoryRecord })[];
  colorCounts: Record<string, number>;
} {
  const activeCategories = previewCategories
    .filter((c) => c.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);

  const catById = new Map(activeCategories.map((c) => [c.id, c]));
  const catalogsWithCategory = previewCatalogs
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((catlog) => ({
      ...catlog,
      category: catById.get(catlog.category_id),
    }));

  const colorCounts = previewCatalogs.reduce<Record<string, number>>((acc, c) => {
    acc[c.id] = previewColors.filter((col) => col.catalog_id === c.id).length;
    return acc;
  }, {});

  return {
    categories: activeCategories,
    catalogs: catalogsWithCategory,
    colorCounts,
  };
}

export function getPreviewCategoryCatalogs(slug: string): {
  category: CategoryRecord;
  catalogs: (CatalogRecord & { category: CategoryRecord; colorCount: number })[];
} | null {
  const category = previewCategories.find((c) => c.slug === slug && c.is_active);
  if (!category) return null;

  const catalogs = previewCatalogs
    .filter((c) => c.category_id === category.id)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((catlog) => ({
      ...catlog,
      category,
      colorCount: previewColors.filter((col) => col.catalog_id === catlog.id).length,
    }));

  return { category, catalogs };
}

export function getPreviewCatalogItem(categorySlug: string, catalogSlug: string) {
  const category = previewCategories.find(
    (c) => c.slug === categorySlug && c.is_active
  );
  if (!category || category.is_coming_soon) {
    return { errorStatus: 404 as const, error: 'Category unavailable.' };
  }

  const catalog = previewCatalogs.find(
    (c) => c.slug === catalogSlug && c.category_id === category.id
  );
  if (!catalog) {
    return { errorStatus: 404 as const, error: 'Catalog not found.' };
  }

  const colors = previewColors
    .filter((col) => col.catalog_id === catalog.id)
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((col) => ({
      ...col,
      designs: previewDesigns
        .filter((d) => d.color_id === col.id)
        .sort((a, b) => a.design_number - b.design_number),
    }));

  return {
    data: {
      ...catalog,
      category,
      colors,
    },
  };
}

export function searchPreviewCatalogsAndDesigns(params: {
  q: string;
  category: string;
  colorFamily: string;
  useCase: string;
}): {
  catalogs: (CatalogRecord & { category?: CategoryRecord })[];
  designs: DesignSearchResult[];
} {
  const q = params.q.toLowerCase();
  const categorySlug = params.category;
  const colorFamily = params.colorFamily;
  const useCase = params.useCase.toLowerCase();

  const activeCategories = previewCategories.filter(
    (c) => c.is_active && !c.is_coming_soon
  );
  const catById = new Map(activeCategories.map((c) => [c.id, c]));

  const matchedCatalogs = previewCatalogs
    .filter((catlog) => {
      const cat = catById.get(catlog.category_id);
      if (!cat) return false;
      if (categorySlug && cat.slug !== categorySlug) return false;
      if (useCase && !catlog.use_cases.some((u) => u.toLowerCase() === useCase)) {
        return false;
      }
      if (q) {
        const nameHit = catlog.name.toLowerCase().includes(q);
        const fabricHit = catlog.fabric_type.toLowerCase().includes(q);
        const descHit = catlog.description.toLowerCase().includes(q);
        if (!nameHit && !fabricHit && !descHit) return false;
      }
      return true;
    })
    .map((catlog) => ({
      ...catlog,
      category: catById.get(catlog.category_id),
    }));

  const matchedDesigns: DesignSearchResult[] = [];
  for (const design of previewDesigns) {
    const color = previewColors.find((c) => c.id === design.color_id);
    if (!color) continue;
    if (colorFamily && color.color_family !== colorFamily) continue;

    const catalog = previewCatalogs.find((c) => c.id === color.catalog_id);
    if (!catalog) continue;
    if (useCase && !catalog.use_cases.some((u) => u.toLowerCase() === useCase)) {
      continue;
    }

    const category = catById.get(catalog.category_id);
    if (!category) continue;
    if (categorySlug && category.slug !== categorySlug) continue;

    if (q) {
      const hits =
        design.design_code.toLowerCase().includes(q) ||
        catalog.name.toLowerCase().includes(q) ||
        color.name.toLowerCase().includes(q);
      if (!hits) continue;
    }

    matchedDesigns.push({ design, color, catalog, category });
  }

  return {
    catalogs: matchedCatalogs,
    designs: matchedDesigns.slice(0, 48),
  };
}

export function getPreviewFeaturedProducts(): Product[] {
  return previewFeaturedProducts.map((p) => ({
    ...p,
    priceRange: p.priceRange ? { ...p.priceRange } : undefined,
    variants: p.variants ? p.variants.map((v) => ({ ...v })) : undefined,
  }));
}

export function updatePreviewFeaturedProduct(
  id: string,
  patch: Partial<Omit<Product, 'id' | 'price' | 'originalPrice' | 'priceRange'>> & {
    price?: number | null;
    originalPrice?: number | null;
    priceRange?: { min: number; max: number } | null;
  }
): Product | null {
  const idx = previewFeaturedProducts.findIndex((p) => p.id === id);
  if (idx === -1) return null;

  const existing = previewFeaturedProducts[idx];
  const next: Product = {
    ...existing,
    ...patch,
    price:
      patch.price === null
        ? undefined
        : patch.price !== undefined
        ? patch.price
        : existing.price,
    originalPrice:
      patch.originalPrice === null
        ? undefined
        : patch.originalPrice !== undefined
        ? patch.originalPrice
        : existing.originalPrice,
    priceRange:
      patch.priceRange === null
        ? undefined
        : patch.priceRange !== undefined
        ? patch.priceRange
        : existing.priceRange,
  };
  previewFeaturedProducts[idx] = next;
  return next;
}

export function getPreviewAdminAll() {
  return {
    categories: previewCategories.slice().sort((a, b) => a.sort_order - b.sort_order),
    catalogs: previewCatalogs.slice().sort((a, b) => a.sort_order - b.sort_order),
    colors: previewColors.slice().sort((a, b) => a.sort_order - b.sort_order),
    designs: previewDesigns.slice().sort((a, b) => a.design_number - b.design_number),
    featuredProducts: getPreviewFeaturedProducts(),
  };
}

export function createPreviewCategory(data: {
  name: string;
  slug: string;
  description: string;
  cover_image: string;
  is_active: boolean;
  is_coming_soon: boolean;
  sort_order?: number;
}): { record?: CategoryRecord; conflict?: string } {
  if (previewCategories.some((c) => c.slug === data.slug)) {
    return { conflict: 'A category with that slug already exists.' };
  }
  const created: CategoryRecord = {
    id: crypto.randomUUID(),
    name: data.name,
    slug: data.slug,
    description: data.description,
    cover_image: data.cover_image,
    is_active: data.is_active,
    is_coming_soon: data.is_coming_soon,
    sort_order: data.sort_order ?? previewCategories.length + 1,
  };
  previewCategories.push(created);
  return { record: created };
}

export function updatePreviewCategory(
  id: string,
  patch: Partial<Omit<CategoryRecord, 'id'>>
): { record?: CategoryRecord; notFound?: boolean; conflict?: string } {
  const idx = previewCategories.findIndex((c) => c.id === id);
  if (idx === -1) return { notFound: true };

  if (
    patch.slug !== undefined &&
    previewCategories.some((c) => c.slug === patch.slug && c.id !== id)
  ) {
    return { conflict: 'A category with that slug already exists.' };
  }

  const updated: CategoryRecord = { ...previewCategories[idx], ...patch };
  previewCategories[idx] = updated;
  return { record: updated };
}

export function createPreviewCatalog(data: {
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
  sort_order?: number;
}): { record?: CatalogRecord; error?: string; status?: number } {
  if (!previewCategories.some((c) => c.id === data.category_id)) {
    return { error: 'Selected category does not exist.', status: 400 };
  }
  if (previewCatalogs.some((c) => c.slug === data.slug)) {
    return { error: 'A catalog with that slug already exists.', status: 409 };
  }
  const created: CatalogRecord = {
    id: crypto.randomUUID(),
    category_id: data.category_id,
    name: data.name,
    slug: data.slug,
    description: data.description,
    fabric_type: data.fabric_type,
    composition: data.composition,
    width: data.width,
    use_cases: Array.from(
      new Set(data.use_cases.map((u) => u.trim().toLowerCase()).filter(Boolean))
    ),
    cover_image: data.cover_image,
    is_featured: data.is_featured,
    sort_order: data.sort_order ?? previewCatalogs.length + 1,
  };
  previewCatalogs.push(created);
  return { record: created };
}

export function updatePreviewCatalog(
  id: string,
  patch: Partial<Omit<CatalogRecord, 'id'>>
): { record?: CatalogRecord; error?: string; status?: number } {
  const idx = previewCatalogs.findIndex((c) => c.id === id);
  if (idx === -1) return { error: 'Catalog not found.', status: 404 };

  if (
    patch.category_id !== undefined &&
    !previewCategories.some((c) => c.id === patch.category_id)
  ) {
    return { error: 'Selected category does not exist.', status: 400 };
  }
  if (
    patch.slug !== undefined &&
    previewCatalogs.some((c) => c.slug === patch.slug && c.id !== id)
  ) {
    return { error: 'A catalog with that slug already exists.', status: 409 };
  }

  const normalizedUseCases =
    patch.use_cases !== undefined
      ? Array.from(
          new Set(patch.use_cases.map((u) => u.trim().toLowerCase()).filter(Boolean))
        )
      : previewCatalogs[idx].use_cases;

  const updated: CatalogRecord = {
    ...previewCatalogs[idx],
    ...patch,
    use_cases: normalizedUseCases,
  };
  previewCatalogs[idx] = updated;
  return { record: updated };
}

export function deletePreviewCatalog(id: string): boolean {
  const idx = previewCatalogs.findIndex((c) => c.id === id);
  if (idx === -1) return false;
  previewCatalogs.splice(idx, 1);
  const removedColorIds = new Set(
    previewColors.filter((col) => col.catalog_id === id).map((col) => col.id)
  );
  for (let i = previewColors.length - 1; i >= 0; i--) {
    if (previewColors[i].catalog_id === id) previewColors.splice(i, 1);
  }
  for (let i = previewDesigns.length - 1; i >= 0; i--) {
    if (removedColorIds.has(previewDesigns[i].color_id)) previewDesigns.splice(i, 1);
  }
  return true;
}

export function createPreviewColor(data: {
  catalog_id: string;
  name: string;
  color_family: string;
  hex: string;
  swatch_image: string;
  sort_order?: number;
}): { record?: ColorRecord; error?: string; status?: number } {
  const catlog = previewCatalogs.find((c) => c.id === data.catalog_id);
  if (!catlog) {
    return { error: 'Selected catalog does not exist.', status: 400 };
  }
  const colorSlug =
    slugifyValue(data.name) || `color-${crypto.randomUUID().slice(0, 6)}`;
  if (
    previewColors.some(
      (c) =>
        c.catalog_id === data.catalog_id &&
        (c.name.toLowerCase() === data.name.toLowerCase() ||
          slugifyValue(c.name) === colorSlug)
    )
  ) {
    return {
      error: 'This color name already exists in the selected catalog.',
      status: 409,
    };
  }
  const created: ColorRecord = {
    id: crypto.randomUUID(),
    catalog_id: data.catalog_id,
    name: data.name,
    color_family: data.color_family,
    hex: data.hex,
    swatch_image:
      data.swatch_image ||
      `/api/media/fabric/${catlog.slug}/${colorSlug}/swatch.webp?hex=${encodeURIComponent(
        data.hex
      )}&size=thumb`,
    sort_order: data.sort_order ?? previewColors.length + 1,
  };
  previewColors.push(created);
  return { record: created };
}

export function createPreviewDesign(data: {
  color_id: string;
  design_number: number;
  design_code: string;
  image_url: string;
  thumbnail_url: string;
  sort_order?: number;
}): { record?: DesignRecord; error?: string; status?: number } {
  const color = previewColors.find((c) => c.id === data.color_id);
  if (!color) {
    return { error: 'Selected color does not exist.', status: 400 };
  }
  const catlog = previewCatalogs.find((c) => c.id === color.catalog_id);
  const codeUpper = data.design_code.toUpperCase();

  if (
    previewDesigns.some(
      (d) =>
        d.design_code.toUpperCase() === codeUpper ||
        (d.color_id === data.color_id && d.design_number === data.design_number)
    )
  ) {
    return {
      error: 'Design code or pattern slot already exists for this color.',
      status: 409,
    };
  }

  const safeHex = color.hex || '#C4A58B';
  const catalogSlug = catlog?.slug || 'custom';
  const colorSlug = slugifyValue(color.name) || 'swatch';
  const dNum = data.design_number;

  const imageUrl =
    data.image_url ||
    `/api/media/fabric/${catalogSlug}/${colorSlug}/${dNum}.webp?hex=${encodeURIComponent(
      safeHex
    )}&pattern=${dNum}&size=full`;
  const thumbnailUrl =
    data.thumbnail_url ||
    data.image_url ||
    `/api/media/fabric/${catalogSlug}/${colorSlug}/${dNum}.webp?hex=${encodeURIComponent(
      safeHex
    )}&pattern=${dNum}&size=thumb`;

  const created: DesignRecord = {
    id: crypto.randomUUID(),
    color_id: data.color_id,
    design_number: dNum,
    design_code: codeUpper,
    image_url: imageUrl,
    thumbnail_url: thumbnailUrl,
    sort_order: data.sort_order ?? dNum,
  };
  previewDesigns.push(created);
  return { record: created };
}
