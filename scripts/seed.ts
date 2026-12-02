import 'dotenv/config';
import crypto from 'crypto';
import { and, eq } from 'drizzle-orm';
import { getDb, closeDb, isDbConfigured } from '../src/db/index';
import {
  categories,
  catalogs,
  catalogUseCases,
  colors,
  designs,
  siteSettings,
} from '../src/db/schema';
import { slugifyValue } from '../src/types/catalog';
import {
  SEED_CATEGORIES,
  SEED_CATALOGS,
  buildSeedColorsAndDesigns,
} from './seed-data';

const DEFAULT_SETTINGS: Array<{ key: string; value: string }> = [
  { key: 'whatsapp_number', value: process.env.NEXT_PUBLIC_WHATSAPP_NUMBER || '923218748873' },
  { key: 'brand_phone', value: '+92 321-8748873, +92 307-2225315' },
  { key: 'brand_email', value: 'connect.samartex@gmail.com' },
  { key: 'brand_address', value: 'Plot No 188-B, Sec 6G Mehran Town Korangi, Karachi' },
  { key: 'promo_enabled', value: 'true' },
  { key: 'promo_headline', value: '30% OFF' },
  {
    key: 'promo_subtext',
    value:
      'Unveil unbeatable savings and elevate your space with our exclusive furniture sale at Samar Tex',
  },
];

async function runSeed() {
  if (!isDbConfigured()) {
    console.error(
      'Missing or invalid DATABASE_URL in environment. Configure DATABASE_URL before seeding.'
    );
    process.exit(1);
  }

  const db = getDb();

  console.log('Seeding Neon PostgreSQL categories...');
  const categoryIdMap = new Map<string, string>();
  for (const cat of SEED_CATEGORIES) {
    const [row] = await db
      .insert(categories)
      .values({
        id: crypto.randomUUID(),
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        coverImage: cat.cover_image,
        isActive: cat.is_active,
        isComingSoon: cat.is_coming_soon,
        isPublished: true,
        sortOrder: cat.sort_order,
      })
      .onConflictDoUpdate({
        target: categories.slug,
        set: {
          name: cat.name,
          description: cat.description,
          coverImage: cat.cover_image,
          isActive: cat.is_active,
          isComingSoon: cat.is_coming_soon,
          isPublished: true,
          sortOrder: cat.sort_order,
          deletedAt: null,
        },
      })
      .returning({ id: categories.id });

    if (!row) {
      throw new Error(`Failed to resolve seeded category ${cat.slug}`);
    }
    categoryIdMap.set(cat.id, row.id);
  }

  console.log('Seeding Neon PostgreSQL catalogs & catalog_use_cases...');
  const catalogIdMap = new Map<string, string>();
  for (const catlog of SEED_CATALOGS) {
    const dbCategoryId = categoryIdMap.get(catlog.category_id);
    if (!dbCategoryId) continue;

    const [row] = await db
      .insert(catalogs)
      .values({
        id: crypto.randomUUID(),
        categoryId: dbCategoryId,
        name: catlog.name,
        slug: catlog.slug,
        description: catlog.description,
        fabricType: catlog.fabric_type,
        composition: catlog.composition,
        width: catlog.width,
        coverImage: catlog.cover_image,
        isFeatured: catlog.is_featured,
        isPublished: true,
        sortOrder: catlog.sort_order,
      })
      .onConflictDoUpdate({
        target: catalogs.slug,
        set: {
          categoryId: dbCategoryId,
          name: catlog.name,
          description: catlog.description,
          fabricType: catlog.fabric_type,
          composition: catlog.composition,
          width: catlog.width,
          coverImage: catlog.cover_image,
          isFeatured: catlog.is_featured,
          isPublished: true,
          sortOrder: catlog.sort_order,
          deletedAt: null,
        },
      })
      .returning({ id: catalogs.id });

    if (!row) {
      throw new Error(`Failed to resolve seeded catalog ${catlog.slug}`);
    }
    catalogIdMap.set(catlog.id, row.id);

    for (let uIdx = 0; uIdx < catlog.use_cases.length; uIdx++) {
      const uc = catlog.use_cases[uIdx].trim().toLowerCase();
      if (!uc) continue;
      await db
        .insert(catalogUseCases)
        .values({
          id: crypto.randomUUID(),
          catalogId: row.id,
          useCase: uc,
          sortOrder: uIdx + 1,
        })
        .onConflictDoUpdate({
          target: [catalogUseCases.catalogId, catalogUseCases.useCase],
          set: { sortOrder: uIdx + 1 },
        });
    }
  }

  const { colors: seedColors, designs: seedDesigns } = buildSeedColorsAndDesigns();

  console.log(`Seeding ${seedColors.length} Neon PostgreSQL colors...`);
  const colorIdMap = new Map<string, string>();
  for (const col of seedColors) {
    const dbCatalogId = catalogIdMap.get(col.catalog_id);
    if (!dbCatalogId) continue;

    const colSlug = slugifyValue(col.name);
    const [row] = await db
      .insert(colors)
      .values({
        id: crypto.randomUUID(),
        catalogId: dbCatalogId,
        name: col.name,
        slug: colSlug,
        colorFamily: col.color_family,
        hex: col.hex ?? null,
        swatchImage: col.swatch_image,
        isPublished: true,
        sortOrder: col.sort_order,
      })
      .onConflictDoUpdate({
        target: [colors.catalogId, colors.slug],
        set: {
          name: col.name,
          colorFamily: col.color_family,
          hex: col.hex ?? null,
          swatchImage: col.swatch_image,
          isPublished: true,
          sortOrder: col.sort_order,
          deletedAt: null,
        },
      })
      .returning({ id: colors.id });

    const exact =
      row ??
      (
        await db
          .select({ id: colors.id })
          .from(colors)
          .where(and(eq(colors.catalogId, dbCatalogId), eq(colors.slug, colSlug)))
          .limit(1)
      )[0];

    if (!exact) {
      throw new Error(`Failed to resolve seeded color ${col.name}`);
    }
    colorIdMap.set(col.id, exact.id);
  }

  console.log(`Seeding ${seedDesigns.length} Neon PostgreSQL designs...`);
  for (const des of seedDesigns) {
    const dbColorId = colorIdMap.get(des.color_id);
    if (!dbColorId) continue;

    await db
      .insert(designs)
      .values({
        id: crypto.randomUUID(),
        colorId: dbColorId,
        designNumber: des.design_number,
        designCode: des.design_code,
        imageUrl: des.image_url,
        thumbnailUrl: des.thumbnail_url,
        isPublished: true,
        sortOrder: des.sort_order,
      })
      .onConflictDoUpdate({
        target: designs.designCode,
        set: {
          colorId: dbColorId,
          designNumber: des.design_number,
          imageUrl: des.image_url,
          thumbnailUrl: des.thumbnail_url,
          isPublished: true,
          sortOrder: des.sort_order,
          deletedAt: null,
        },
      });
  }

  console.log('Seeding default site_settings...');
  for (let i = 0; i < DEFAULT_SETTINGS.length; i++) {
    const item = DEFAULT_SETTINGS[i];
    await db
      .insert(siteSettings)
      .values({
        id: crypto.randomUUID(),
        settingKey: item.key,
        settingValue: item.value,
        isPublished: true,
        sortOrder: i + 1,
      })
      .onConflictDoUpdate({
        target: siteSettings.settingKey,
        set: {
          settingValue: item.value,
          deletedAt: null,
        },
      });
  }

  console.log(
    `Neon PostgreSQL seed complete: ${SEED_CATEGORIES.length} categories, ${SEED_CATALOGS.length} catalogs, ${seedColors.length} colors, ${seedDesigns.length} designs.`
  );
}

runSeed()
  .then(async () => {
    await closeDb();
  })
  .catch(async (err) => {
    console.error('Seed failed:', err instanceof Error ? err.message : 'Unknown error');
    await closeDb();
    process.exit(1);
  });
