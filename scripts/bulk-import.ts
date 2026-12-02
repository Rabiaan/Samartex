/**
 * Bulk Import Script for Samar Tex Fabric Catalogs (Neon PostgreSQL + Local Persistent Media)
 *
 * Reads a directory of fabric images named:
 *   {catalog}_{color}_{design}.jpg  (supports .jpg, .jpeg, .png, .webp)
 *   Example: velvet_navy_02.jpg
 *
 * Security checks per image:
 *   - Strict extension allowlist (.jpg/.jpeg/.png/.webp)
 *   - 10 MB max size enforcement
 *   - Magic byte inspection (blocks SVG, HTML, XML, polyglot scripts)
 *   - EXIF/metadata stripping & re-encoding via Sharp into sanitized WebP
 *
 * Usage:
 *   npx tsx scripts/bulk-import.ts ./path/to/images --category=furnishing-fabrics
 */
import 'dotenv/config';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { eq } from 'drizzle-orm';
import { getDb, closeDb, isDbConfigured } from '../src/db/index';
import { categories, catalogs, colors, designs } from '../src/db/schema';
import { validateImageUpload } from '../server/security/uploadValidator';

function toTitleCase(slug: string): string {
  return slug
    .split(/[-_]+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
    .join(' ');
}

function inferColorFamily(colorName: string): string {
  const lower = colorName.toLowerCase();
  if (/(navy|blue|teal|cobalt|indigo|sky)/.test(lower)) return 'blues';
  if (/(red|crimson|burgundy|terracotta|rose|rust|maroon)/.test(lower)) return 'reds';
  if (/(green|sage|olive|emerald|moss|eucalyptus|mint)/.test(lower)) return 'greens';
  if (/(gray|grey|slate|charcoal|pebble|graphite|silver)/.test(lower)) return 'grays';
  if (/(brown|espresso|camel|walnut|chocolate|taupe)/.test(lower)) return 'browns';
  return 'neutrals';
}

function buildDesignCode(catalogSlug: string, colorSlug: string, num: number): string {
  const catPrefix = catalogSlug.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase();
  const colPrefix = colorSlug.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase();
  return `${catPrefix}-${colPrefix}-${String(num).padStart(2, '0')}`;
}

async function runBulkImport() {
  const args = process.argv.slice(2);
  const folderArg = args.find((a) => !a.startsWith('--'));
  const categoryFlag = args.find((a) => a.startsWith('--category='));
  const targetCategorySlug = categoryFlag
    ? categoryFlag.split('=')[1].trim()
    : 'furnishing-fabrics';

  if (!folderArg) {
    console.error(
      'Usage: npx tsx scripts/bulk-import.ts <images-folder> [--category=furnishing-fabrics]'
    );
    process.exit(1);
  }

  if (!isDbConfigured()) {
    console.error(
      'Missing or invalid DATABASE_URL in environment. Configure DATABASE_URL before bulk import.'
    );
    process.exit(1);
  }

  const resolvedDir = path.resolve(process.cwd(), folderArg);
  if (!fs.existsSync(resolvedDir) || !fs.statSync(resolvedDir).isDirectory()) {
    console.error('Target directory not found.');
    process.exit(1);
  }

  const uploadRoot = path.resolve(
    process.env.UPLOAD_DIR?.trim() || path.resolve(process.cwd(), 'public', 'uploads')
  );
  fs.mkdirSync(uploadRoot, { recursive: true });

  const db = getDb();
  const [categoryRow] = await db
    .select({ id: categories.id, slug: categories.slug })
    .from(categories)
    .where(eq(categories.slug, targetCategorySlug))
    .limit(1);

  if (!categoryRow) {
    throw new Error(
      `Category "${targetCategorySlug}" not found. Run npm run seed first.`
    );
  }

  const files = fs
    .readdirSync(resolvedDir)
    .filter((f) => /\.(jpe?g|png|webp)$/i.test(f));

  if (files.length === 0) {
    console.log('No image files found in directory.');
    return;
  }

  const filePattern = /^([a-z0-9-]+)_([a-z0-9-]+)_(\d{1,2})\.(jpe?g|png|webp)$/i;
  let importedCount = 0;

  for (const filename of files) {
    const match = filename.match(filePattern);
    if (!match) {
      console.warn(
        `Skipping "${filename}" — expected {catalog}_{color}_{design}.jpg format.`
      );
      continue;
    }

    const [, rawCatalog, rawColor, rawDesignNum] = match;
    const catalogSlug = rawCatalog.toLowerCase();
    const colorSlug = rawColor.toLowerCase();
    const designNumber = Number(rawDesignNum);

    if (designNumber < 1 || designNumber > 3) {
      console.warn(`Skipping "${filename}" — design number must be 1, 2, or 3.`);
      continue;
    }

    const fullPath = path.resolve(resolvedDir, filename);
    if (!fullPath.startsWith(resolvedDir + path.sep)) {
      console.warn(`Skipping "${filename}" — path escapes source directory.`);
      continue;
    }

    const rawBuffer = fs.readFileSync(fullPath);
    const validation = validateImageUpload(filename, rawBuffer);
    if (!validation.ok) {
      console.warn(`Skipping "${filename}" — ${validation.error}`);
      continue;
    }

    const fullWebp = await sharp(rawBuffer)
      .rotate()
      .resize(1400, 1400, { fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 86 })
      .toBuffer();

    const thumbWebp = await sharp(rawBuffer)
      .rotate()
      .resize(400, 400, { fit: 'cover' })
      .webp({ quality: 80 })
      .toBuffer();

    const contentHash = crypto
      .createHash('sha256')
      .update(fullWebp)
      .digest('hex')
      .slice(0, 12);
    const numPad = String(designNumber).padStart(2, '0');
    const relFolder = path.posix.join('catalog', catalogSlug, colorSlug);
    const destDir = path.resolve(uploadRoot, relFolder);
    if (!destDir.startsWith(uploadRoot + path.sep)) {
      throw new Error('Invalid upload target directory.');
    }
    fs.mkdirSync(destDir, { recursive: true });

    const fullFilename = `${numPad}_${contentHash}.webp`;
    const thumbFilename = `${numPad}_${contentHash}_thumb.webp`;
    fs.writeFileSync(path.resolve(destDir, fullFilename), fullWebp);
    fs.writeFileSync(path.resolve(destDir, thumbFilename), thumbWebp);

    const fullUrl = `/uploads/${relFolder}/${fullFilename}`;
    const thumbUrl = `/uploads/${relFolder}/${thumbFilename}`;

    const [catalogRow] = await db
      .insert(catalogs)
      .values({
        id: crypto.randomUUID(),
        categoryId: categoryRow.id,
        name: toTitleCase(catalogSlug),
        slug: catalogSlug,
        description: '',
        coverImage: fullUrl,
        isPublished: true,
      })
      .onConflictDoUpdate({
        target: catalogs.slug,
        set: {
          coverImage: fullUrl,
          deletedAt: null,
        },
      })
      .returning({ id: catalogs.id });

    if (!catalogRow) throw new Error('Failed to upsert catalog row.');

    const colorName = toTitleCase(colorSlug);
    const [colorRow] = await db
      .insert(colors)
      .values({
        id: crypto.randomUUID(),
        catalogId: catalogRow.id,
        name: colorName,
        slug: colorSlug,
        colorFamily: inferColorFamily(colorName),
        swatchImage: thumbUrl,
        isPublished: true,
      })
      .onConflictDoUpdate({
        target: [colors.catalogId, colors.slug],
        set: {
          swatchImage: thumbUrl,
          deletedAt: null,
        },
      })
      .returning({ id: colors.id });

    if (!colorRow) throw new Error('Failed to upsert color row.');

    const designCode = buildDesignCode(catalogSlug, colorSlug, designNumber);
    await db
      .insert(designs)
      .values({
        id: crypto.randomUUID(),
        colorId: colorRow.id,
        designNumber,
        designCode,
        imageUrl: fullUrl,
        thumbnailUrl: thumbUrl,
        isPublished: true,
        sortOrder: designNumber,
      })
      .onConflictDoUpdate({
        target: designs.designCode,
        set: {
          imageUrl: fullUrl,
          thumbnailUrl: thumbUrl,
          deletedAt: null,
        },
      });

    importedCount++;
    console.log(`Imported ${filename} -> ${designCode}`);
  }

  console.log(`Bulk import finished: ${importedCount} designs processed.`);
}

runBulkImport()
  .then(async () => {
    await closeDb();
  })
  .catch(async (err) => {
    console.error('Bulk import failed:', err instanceof Error ? err.message : 'Unknown error');
    await closeDb();
    process.exit(1);
  });
