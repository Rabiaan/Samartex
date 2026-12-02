export type CategoryMeasurementMode = 'length_width' | 'quantity';

export interface CategoryStructureMeta {
  hasCatalogSwatches: boolean;
  measurementMode: CategoryMeasurementMode;
  measurementBadge: string;
  unitSummary: string;
  itemSingular: string;
  itemPlural: string;
  typeLabel: string;
  typePlaceholder: string;
  materialLabel: string;
  materialPlaceholder: string;
  sizeLabel: string;
  sizePlaceholder: string;
  applicationsLabel: string;
  applicationsPlaceholder: string;
  descriptionPlaceholder: string;
  ctaLabel: string;
  searchPlaceholder: string;
  allFilterLabel: string;
  categoryCardCta: string;
}

const DEFAULT_FABRIC_META: CategoryStructureMeta = {
  hasCatalogSwatches: true,
  measurementMode: 'length_width',
  measurementBadge: 'Measured by Length × Width',
  unitSummary: 'Bolt Width × Custom Length (meters / yards)',
  itemSingular: 'Fabric Catalog',
  itemPlural: 'Fabric Catalogs',
  typeLabel: 'Fabric Type',
  typePlaceholder: 'e.g. Matte Velvet, Looped Boucle',
  materialLabel: 'Composition',
  materialPlaceholder: 'e.g. 100% High-Density Micro Polyester (420 GSM)',
  sizeLabel: 'Fabric Width',
  sizePlaceholder: 'e.g. 54 inches (137 cm)',
  applicationsLabel: 'Recommended Use Cases',
  applicationsPlaceholder: 'upholstery, sofa covers, curtains',
  descriptionPlaceholder: 'Describe weave weight, hand-feel, drape, and durability...',
  ctaLabel: 'Explore Swatches',
  searchPlaceholder: 'Search fabric catalogs in this category...',
  allFilterLabel: 'All Use Cases',
  categoryCardCta: 'View Catalogs',
};

const HOME_TEXTILE_META: CategoryStructureMeta = {
  hasCatalogSwatches: true,
  measurementMode: 'length_width',
  measurementBadge: 'Measured by Length × Width',
  unitSummary: 'Width × Cut Length / Drop Dimensions',
  itemSingular: 'Textile Collection',
  itemPlural: 'Textile Collections',
  typeLabel: 'Weave & Craft',
  typePlaceholder: 'e.g. Slub Linen Cotton Blend',
  materialLabel: 'Material Blend',
  materialPlaceholder: 'e.g. 55% Belgian Flax Linen, 45% Combed Cotton',
  sizeLabel: 'Standard Width / Size',
  sizePlaceholder: 'e.g. 58 inches (147 cm)',
  applicationsLabel: 'Interior Applications',
  applicationsPlaceholder: 'curtains, cushions, bedding',
  descriptionPlaceholder: 'Describe breathability, drape, daylight diffusion, and care...',
  ctaLabel: 'View Collection',
  searchPlaceholder: 'Search home textile collections...',
  allFilterLabel: 'All Applications',
  categoryCardCta: 'View Collections',
};

const FURNITURE_META: CategoryStructureMeta = {
  hasCatalogSwatches: false,
  measurementMode: 'quantity',
  measurementBadge: 'Ordered by Quantity (Pieces)',
  unitSummary: 'Unit Quantity (e.g. 1 pc, 2 pcs, Set)',
  itemSingular: 'Furniture Piece',
  itemPlural: 'Furniture Pieces',
  typeLabel: 'Piece Style',
  typePlaceholder: 'e.g. 3-Seater Lounge Sofa, Accent Chair',
  materialLabel: 'Frame & Upholstery',
  materialPlaceholder: 'e.g. Heavyweight Ivory Boucle & Solid Oak Frame',
  sizeLabel: 'Overall Dimensions',
  sizePlaceholder: 'e.g. 215 cm W × 94 cm D × 78 cm H',
  applicationsLabel: 'Room Settings',
  applicationsPlaceholder: 'living room, drawing room, custom upholstery',
  descriptionPlaceholder: 'Describe silhouette, joinery, cushion comfort, and finish details...',
  ctaLabel: 'View Piece',
  searchPlaceholder: 'Search furniture pieces...',
  allFilterLabel: 'All Rooms',
  categoryCardCta: 'View Pieces',
};

const HOME_DECOR_META: CategoryStructureMeta = {
  hasCatalogSwatches: false,
  measurementMode: 'quantity',
  measurementBadge: 'Ordered by Quantity (Pieces)',
  unitSummary: 'Unit Quantity (Pieces / Sets)',
  itemSingular: 'Decor Accent',
  itemPlural: 'Decor Accents',
  typeLabel: 'Object Type',
  typePlaceholder: 'e.g. Ceramic Vessel, Table Lamp',
  materialLabel: 'Materials & Finish',
  materialPlaceholder: 'e.g. Hand-thrown matte stoneware',
  sizeLabel: 'Dimensions',
  sizePlaceholder: 'e.g. 32 cm H × 18 cm Dia',
  applicationsLabel: 'Placement',
  applicationsPlaceholder: 'console table, dining, shelf',
  descriptionPlaceholder: 'Describe craftsmanship, glaze, or lighting ambiance...',
  ctaLabel: 'View Accent',
  searchPlaceholder: 'Search decor pieces...',
  allFilterLabel: 'All Placements',
  categoryCardCta: 'Preview Collection',
};

export function getCategoryStructureMeta(categorySlugOrName?: string | null): CategoryStructureMeta {
  const normalized = (categorySlugOrName || '').trim().toLowerCase().replace(/\s+/g, '-');
  if (normalized === 'furniture') return FURNITURE_META;
  if (normalized === 'home-textile') return HOME_TEXTILE_META;
  if (normalized === 'home-decor') return HOME_DECOR_META;
  return DEFAULT_FABRIC_META;
}
