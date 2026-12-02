import type {
  CategoryRecord,
  CatalogRecord,
  ColorRecord,
  DesignRecord,
} from '../src/types/catalog';

export const SEED_CATEGORIES: CategoryRecord[] = [
  {
    id: 'cat-furnishing-fabrics',
    name: 'Furnishing Fabrics',
    slug: 'furnishing-fabrics',
    description:
      'Architectural velvets, heavy weaves, and boucle upholstery fabric catalogs with coordinated color swatches and woven designs.',
    cover_image: '/assets/images/cat-furniture.jpg',
    is_active: true,
    is_coming_soon: false,
    sort_order: 1,
  },
  {
    id: 'cat-home-textile',
    name: 'Home Textile',
    slug: 'home-textile',
    description:
      'Breathable natural linens, combed cottons, and sheer drapery weaves tailored for curtains, cushions, and bedding.',
    cover_image: '/assets/images/product-cushion.jpg',
    is_active: true,
    is_coming_soon: false,
    sort_order: 2,
  },
  {
    id: 'cat-furniture',
    name: 'Furniture',
    slug: 'furniture',
    description:
      'Handcrafted sofas, lounge chairs, and bespoke upholstered seating pieces crafted to order — no swatch books needed.',
    cover_image: '/assets/images/product-sofaset.jpg',
    is_active: true,
    is_coming_soon: false,
    sort_order: 3,
  },
  {
    id: 'cat-home-decor',
    name: 'Home Decor',
    slug: 'home-decor',
    description:
      'Sculptural lighting, artisan ceramic vessels, and curated table accents launching soon at Samar Tex.',
    cover_image: '/assets/images/cat-decor.jpg',
    is_active: true,
    is_coming_soon: true,
    sort_order: 4,
  },
];

export const SEED_CATALOGS: CatalogRecord[] = [
  {
    id: 'catlog-velora-velvet',
    category_id: 'cat-furnishing-fabrics',
    name: 'Velora Velvet',
    slug: 'velora-velvet',
    description:
      'Dense-pile matte velvet engineered for rich tonal depth, high abrasion resistance, and effortless drape across formal drawing rooms.',
    fabric_type: 'Matte Performance Velvet',
    composition: '100% High-Density Micro Polyester (420 GSM)',
    width: '54 inches (137 cm)',
    use_cases: ['upholstery', 'sofa covers', 'curtains', 'cushions'],
    cover_image: '/assets/images/hero-arch.jpg',
    is_featured: true,
    sort_order: 1,
  },
  {
    id: 'catlog-heritage-boucle',
    category_id: 'cat-furnishing-fabrics',
    name: 'Heritage Boucle',
    slug: 'heritage-boucle',
    description:
      'Tactile looped-yarn heavyweight upholstery weave sculpted for curved lounge chairs, modular sofas, and bespoke seat covers.',
    fabric_type: 'Heavyweight Looped Boucle',
    composition: '70% Polyester, 20% Cotton, 10% Acrylic (540 GSM)',
    width: '56 inches (142 cm)',
    use_cases: ['upholstery', 'sofa covers', 'seat covers'],
    cover_image: '/assets/images/product-sofa.jpg',
    is_featured: true,
    sort_order: 2,
  },
  {
    id: 'catlog-linen-loom',
    category_id: 'cat-home-textile',
    name: 'Linen Loom',
    slug: 'linen-loom',
    description:
      'Relaxed slub-textured European flax blend delivering soft daylight diffusion and organic warmth for curtains and throws.',
    fabric_type: 'Slub Linen Cotton Blend',
    composition: '55% Belgian Flax Linen, 45% Combed Cotton (290 GSM)',
    width: '58 inches (147 cm)',
    use_cases: ['curtains', 'cushions', 'bedding', 'seat covers'],
    cover_image: '/assets/images/product-cushion.jpg',
    is_featured: true,
    sort_order: 3,
  },
  {
    id: 'furn-boucle-sofa-set',
    category_id: 'cat-furniture',
    name: 'Sculpted Boucle Sofa Set',
    slug: 'sculpted-boucle-sofa-set',
    description:
      'Curved organic three-seater sofa upholstered in tactile ivory boucle over a kiln-dried solid oak base for calm, architectural living spaces.',
    fabric_type: '3-Seater Lounge Sofa',
    composition: 'Heavyweight Ivory Boucle & Kiln-Dried Solid Oak',
    width: '215 cm W × 94 cm D × 78 cm H',
    use_cases: ['living room', 'drawing room', 'custom size'],
    cover_image: '/assets/images/product-sofaset.jpg',
    is_featured: true,
    sort_order: 4,
  },
  {
    id: 'furn-oatmeal-modular-sofa',
    category_id: 'cat-furniture',
    name: 'Oatmeal Modular Sofa',
    slug: 'oatmeal-modular-sofa',
    description:
      'Deep-seated contemporary sectional featuring high-resilience feather-wrapped cushions and tailored oatmeal performance linen upholstery.',
    fabric_type: 'Modular Sectional Sofa',
    composition: 'Oatmeal Performance Linen & Ash Timber Frame',
    width: '190 cm W × 90 cm D × 80 cm H',
    use_cases: ['living room', 'family lounge', 'custom upholstery'],
    cover_image: '/assets/images/product-sofa.jpg',
    is_featured: true,
    sort_order: 5,
  },
  {
    id: 'furn-wishbone-chair',
    category_id: 'cat-furniture',
    name: 'Wishbone Ash Lounge Chair',
    slug: 'wishbone-ash-lounge-chair',
    description:
      'Steam-bent solid ash dining and reading chair finished with hand-woven cord seating for bedrooms, studies, and formal dining tables.',
    fabric_type: 'Accent & Dining Chair',
    composition: 'Natural Solid Ash Wood & Hand-Woven Cord',
    width: '55 cm W × 51 cm D × 76 cm H',
    use_cases: ['dining room', 'bedroom corner', 'drawing room'],
    cover_image: '/assets/images/product-chair.jpg',
    is_featured: true,
    sort_order: 6,
  },
];

interface ColorBlueprint {
  name: string;
  shortCode: string;
  color_family: string;
  hex: string;
}

const CATALOG_COLOR_SPECS: Record<
  string,
  { prefix: string; colors: ColorBlueprint[] }
> = {
  'catlog-velora-velvet': {
    prefix: 'VEL',
    colors: [
      { name: 'Navy', shortCode: 'NAV', color_family: 'blues', hex: '#1F2F46' },
      { name: 'Teal Mist', shortCode: 'TEA', color_family: 'blues', hex: '#385F6B' },
      { name: 'Crimson', shortCode: 'CRM', color_family: 'reds', hex: '#7A2E32' },
      { name: 'Terracotta', shortCode: 'TER', color_family: 'reds', hex: '#A95C44' },
      { name: 'Sage Olive', shortCode: 'SAG', color_family: 'greens', hex: '#5D6B54' },
      { name: 'Emerald', shortCode: 'EMR', color_family: 'greens', hex: '#284B3E' },
      { name: 'Champagne', shortCode: 'CHM', color_family: 'neutrals', hex: '#D8C7B2' },
      { name: 'Charcoal', shortCode: 'CHR', color_family: 'grays', hex: '#3B3937' },
    ],
  },
  'catlog-linen-loom': {
    prefix: 'LIN',
    colors: [
      { name: 'Oatmeal', shortCode: 'OAT', color_family: 'neutrals', hex: '#DFD6C7' },
      { name: 'Warm Sand', shortCode: 'SND', color_family: 'neutrals', hex: '#C7B49B' },
      { name: 'Ivory Chalk', shortCode: 'IVR', color_family: 'neutrals', hex: '#EFECE6' },
      { name: 'Dusty Blue', shortCode: 'DBL', color_family: 'blues', hex: '#768B9E' },
      { name: 'Eucalyptus', shortCode: 'EUC', color_family: 'greens', hex: '#7D8E7D' },
      { name: 'Clay Rose', shortCode: 'CLR', color_family: 'reds', hex: '#B9877C' },
      { name: 'Pebble Gray', shortCode: 'PEB', color_family: 'grays', hex: '#9A9791' },
      { name: 'Espresso', shortCode: 'ESP', color_family: 'browns', hex: '#5A4638' },
    ],
  },
  'catlog-heritage-boucle': {
    prefix: 'BCL',
    colors: [
      { name: 'Cream Ivory', shortCode: 'CRM', color_family: 'neutrals', hex: '#EAE4DA' },
      { name: 'Almond', shortCode: 'ALM', color_family: 'neutrals', hex: '#D1C0AA' },
      { name: 'Camel Tan', shortCode: 'CAM', color_family: 'browns', hex: '#B18F6E' },
      { name: 'Slate Stone', shortCode: 'SLT', color_family: 'grays', hex: '#7C7A76' },
      { name: 'Midnight Blue', shortCode: 'MDB', color_family: 'blues', hex: '#27384D' },
      { name: 'Moss Green', shortCode: 'MOS', color_family: 'greens', hex: '#4B5B45' },
      { name: 'Rust Amber', shortCode: 'RST', color_family: 'reds', hex: '#9A543E' },
      { name: 'Graphite', shortCode: 'GRP', color_family: 'grays', hex: '#444240' },
    ],
  },
};

export function buildSeedColorsAndDesigns(): {
  colors: ColorRecord[];
  designs: DesignRecord[];
} {
  const colors: ColorRecord[] = [];
  const designs: DesignRecord[] = [];

  for (const catalog of SEED_CATALOGS) {
    const spec = CATALOG_COLOR_SPECS[catalog.id];
    if (!spec) continue;

    spec.colors.forEach((c, cIdx) => {
      const colorSlug = c.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const colorId = `col-${catalog.slug}-${colorSlug}`;
      const swatchImage = `/api/media/fabric/${catalog.slug}/${colorSlug}/swatch.webp?hex=${encodeURIComponent(
        c.hex
      )}&size=thumb`;

      colors.push({
        id: colorId,
        catalog_id: catalog.id,
        name: c.name,
        color_family: c.color_family,
        hex: c.hex,
        swatch_image: swatchImage,
        sort_order: cIdx + 1,
      });

      for (let d = 1; d <= 3; d++) {
        const padded = String(d).padStart(2, '0');
        const designCode = `${spec.prefix}-${c.shortCode}-${padded}`;
        designs.push({
          id: `des-${catalog.slug}-${colorSlug}-${padded}`,
          color_id: colorId,
          design_number: d,
          design_code: designCode,
          thumbnail_url: `/api/media/fabric/${catalog.slug}/${colorSlug}/${padded}.webp?hex=${encodeURIComponent(
            c.hex
          )}&pattern=${d}&code=${encodeURIComponent(designCode)}&size=thumb`,
          image_url: `/api/media/fabric/${catalog.slug}/${colorSlug}/${padded}.webp?hex=${encodeURIComponent(
            c.hex
          )}&pattern=${d}&code=${encodeURIComponent(designCode)}&size=full`,
          sort_order: d,
        });
      }
    });
  }

  return { colors, designs };
}
