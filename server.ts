import 'dotenv/config';
import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { createServer as createViteServer } from 'vite';
import { and, asc, eq, gt, inArray, isNull, sql } from 'drizzle-orm';
import { getDb, isDbConfigured } from './src/db/index';
import {
  adminSessions as adminSessionsTable,
  adminUsers as adminUsersTable,
  catalogUseCases,
  catalogs as catalogsTable,
  categories as categoriesTable,
  colors as colorsTable,
  contactInquiries as contactInquiriesTable,
  designs as designsTable,
  siteSettings as siteSettingsTable,
  userSessions as userSessionsTable,
  users as usersTable,
} from './src/db/schema';
import {
  slugifyValue,
  type CategoryRecord,
  type CatalogRecord,
  type ColorRecord,
  type DesignRecord,
  type DesignSearchResult,
} from './src/types/catalog';
import {
  createPreviewCatalog,
  createPreviewCategory,
  createPreviewColor,
  createPreviewDesign,
  deletePreviewCatalog,
  getPreviewAdminAll,
  getPreviewCatalogItem,
  getPreviewCatalogOverview,
  getPreviewCategoryCatalogs,
  getPreviewFeaturedProducts,
  getPreviewSitemapRows,
  searchPreviewCatalogsAndDesigns,
  updatePreviewCatalog,
  updatePreviewCategory,
  updatePreviewFeaturedProduct,
} from './server/catalogPreviewData';
import { FEATURED_PRODUCTS, type Product } from './src/data/catalog';
import {
  adminAuthSchema,
  contactInquirySchema,
  createCatalogSchema,
  createCategorySchema,
  createColorSchema,
  createDesignSchema,
  idParamSchema,
  mediaQuerySchema,
  searchQuerySchema,
  slugParamSchema,
  updateCatalogSchema,
  updateCategorySchema,
  updateFeaturedProductSchema,
  uploadMediaSchema,
  userLoginSchema,
  userSignupSchema,
} from './server/security/schemas';
import { createRateLimiter, hashRateLimitKey } from './server/security/rateLimiter';
import { verifyBotProtection } from './server/security/botProtection';
import { hashPassword, hashSessionToken, verifyPassword } from './server/security/passwords';
import {
  generateSafeUploadFilename,
  resolveConfinedUploadPath,
  validateImageUpload,
} from './server/security/uploadValidator';
import { verifyTotpCode } from './server/security/totp';
import {
  ADMIN_COOKIE_NAME,
  USER_COOKIE_NAME,
  clearAdminSessionCookie,
  clearUserSessionCookie,
  getAllowedOrigins,
  parseCookies,
  securityHeadersMiddleware,
  setAdminSessionCookie,
  setUserSessionCookie,
  strictApiCorsMiddleware,
} from './server/security/headers';

const PORT = Number(process.env.PORT) || 3000;

function logSecurityEvent(
  event: string,
  details: Record<string, string | number | boolean> = {}
) {
  console.info(
    JSON.stringify({
      event,
      ...details,
      ts: new Date().toISOString(),
    })
  );
}

// Admin Auth state (Phase 2 replaces with PostgreSQL admin_users + admin_sessions + argon2)
const configuredSessionSecret = process.env.SESSION_SECRET?.trim();
const isProduction = process.env.NODE_ENV === 'production';
const ADMIN_SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const DUMMY_PASSWORD_HASH = hashPassword(crypto.randomBytes(32).toString('hex'));

async function validateProductionConfig() {
  if (!isProduction) return;

  const missing: string[] = [];
  if (!configuredSessionSecret || configuredSessionSecret.length < 32) {
    missing.push('SESSION_SECRET (minimum 32 characters)');
  }
  const appUrl = process.env.APP_URL?.trim();
  if (!appUrl || !/^https:\/\//i.test(appUrl)) {
    missing.push('APP_URL (must be an https URL)');
  }
  if (!process.env.DATABASE_URL?.trim()) {
    missing.push('DATABASE_URL');
  }
  if (missing.length > 0) {
    throw new Error(`Missing required production configuration: ${missing.join(', ')}`);
  }

  try {
    const db = getDb();
    const [admin] = await db
      .select({ id: adminUsersTable.id })
      .from(adminUsersTable)
      .where(and(eq(adminUsersTable.isPublished, true), isNull(adminUsersTable.deletedAt)))
      .limit(1);
    if (!admin) {
      throw new Error(
        'No active admin account exists. Run npm run create-admin before starting production.'
      );
    }
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('No active admin account')) {
      throw error;
    }
    throw new Error('Unable to verify the production admin account.');
  }

  if (process.env.STANDALONE_MODE !== 'true') {
    console.warn('SECURITY WARNING: STANDALONE_MODE is not true in production.');
  }
  if (!process.env.UPSTASH_REDIS_REST_URL?.trim() || !process.env.UPSTASH_REDIS_REST_TOKEN?.trim()) {
    console.warn(
      'SECURITY WARNING: distributed rate limiting is not configured; limits are per-instance only.'
    );
  }
  if (!process.env.TURNSTILE_SECRET_KEY?.trim() && !process.env.HCAPTCHA_SECRET_KEY?.trim()) {
    console.warn(
      'SECURITY WARNING: no CAPTCHA provider is configured for signup, login, or contact forms.'
    );
  }
}

const sessionSecret = configuredSessionSecret
  ? crypto.createHash('sha256').update(configuredSessionSecret).digest()
  : crypto.randomBytes(32);
let claimedPasscodeHash: string | null = null;
let claimedPasscodeSalt: string | null = null;

function hashPasscode(passcode: string, salt: string): string {
  return crypto.scryptSync(passcode, salt, 64).toString('hex');
}

function verifyPasscode(passcode: string): boolean {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode) {
    const a = Buffer.from(passcode);
    const b = Buffer.from(envPasscode);
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  }
  if (claimedPasscodeHash && claimedPasscodeSalt) {
    const attempt = Buffer.from(hashPasscode(passcode, claimedPasscodeSalt), 'hex');
    const stored = Buffer.from(claimedPasscodeHash, 'hex');
    return attempt.length === stored.length && crypto.timingSafeEqual(attempt, stored);
  }
  return false;
}

function signAdminToken(): string {
  const payload = Buffer.from(
    JSON.stringify({ role: 'admin', exp: Date.now() + 1000 * 60 * 60 * 8 })
  ).toString('base64url');
  const sig = crypto
    .createHmac('sha256', sessionSecret)
    .update(payload)
    .digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string | undefined): boolean {
  if (!token) return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [payload, sig] = parts;
  const expected = crypto
    .createHmac('sha256', sessionSecret)
    .update(payload)
    .digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return (
      decoded.role === 'admin' &&
      typeof decoded.exp === 'number' &&
      decoded.exp > Date.now()
    );
  } catch {
    return false;
  }
}

function verifyMutationOrigin(req: express.Request): boolean {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return true;

  const fetchSite = req.get('sec-fetch-site');
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
    return false;
  }

  const allowedOrigins = getAllowedOrigins(req);
  const origin = req.get('origin');
  if (origin) {
    return allowedOrigins.has(origin);
  }

  const referer = req.get('referer');
  if (referer) {
    try {
      return allowedOrigins.has(new URL(referer).origin);
    } catch {
      return false;
    }
  }

  return req.get('x-requested-with') === 'XMLHttpRequest';
}

function requireMutationOrigin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  if (!verifyMutationOrigin(req)) {
    res.status(403).json({ error: 'Invalid request origin.' });
    return;
  }
  next();
}

interface AdminAuthContext {
  adminUserId: string;
  sessionId: string;
  tokenHash: string;
  source: 'bearer' | 'cookie';
}

function extractAdminToken(
  req: express.Request
): { token: string; source: 'bearer' | 'cookie' } | null {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return { token, source: 'bearer' };
  }
  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[ADMIN_COOKIE_NAME];
  if (cookieToken) return { token: cookieToken, source: 'cookie' };
  return null;
}

async function resolveAdminAuth(req: express.Request): Promise<AdminAuthContext | null> {
  const extracted = extractAdminToken(req);
  if (!extracted) return null;

  const tokenHash = hashSessionToken(extracted.token);

  if (isDbConfigured()) {
    try {
      const db = getDb();
      const [row] = await db
        .select({
          sessionId: adminSessionsTable.id,
          adminUserId: adminUsersTable.id,
        })
        .from(adminSessionsTable)
        .innerJoin(
          adminUsersTable,
          eq(adminSessionsTable.adminUserId, adminUsersTable.id)
        )
        .where(
          and(
            eq(adminSessionsTable.tokenHash, tokenHash),
            gt(adminSessionsTable.expiresAt, new Date()),
            isNull(adminSessionsTable.deletedAt),
            eq(adminUsersTable.isPublished, true),
            isNull(adminUsersTable.deletedAt)
          )
        )
        .limit(1);

      if (!row) return null;
      return {
        adminUserId: row.adminUserId,
        sessionId: row.sessionId,
        tokenHash,
        source: extracted.source,
      };
    } catch {
      return null;
    }
  }

  if (isProduction) return null;
  if (!verifyAdminToken(extracted.token)) return null;
  return {
    adminUserId: 'preview-admin',
    sessionId: 'preview-session',
    tokenHash,
    source: extracted.source,
  };
}

async function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  try {
    const auth = await resolveAdminAuth(req);
    if (!auth) {
      res.status(401).json({ error: 'Admin authentication required.' });
      return;
    }
    if (auth.source === 'cookie' && !verifyMutationOrigin(req)) {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }
    res.locals.adminAuth = auth;
    next();
  } catch {
    res.status(401).json({ error: 'Admin authentication required.' });
  }
}

export interface PublicCustomerUser {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  createdAt: string;
}

interface PreviewUserRecord extends PublicCustomerUser {
  passwordHash: string;
}

interface PreviewSessionRecord {
  userId: string;
  expiresAt: number;
}

// Ephemeral dev/preview user store when DATABASE_URL is unconfigured outside production
const previewUsersByEmail = new Map<string, PreviewUserRecord>();
const previewUsersById = new Map<string, PreviewUserRecord>();
const previewSessionsByHash = new Map<string, PreviewSessionRecord>();

function extractUserToken(req: express.Request): { token: string; source: 'bearer' | 'cookie' } | null {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return { token, source: 'bearer' };
  }
  const cookies = parseCookies(req.headers.cookie);
  const cookieToken = cookies[USER_COOKIE_NAME];
  if (cookieToken) return { token: cookieToken, source: 'cookie' };
  return null;
}

async function resolveAuthenticatedUser(
  req: express.Request
): Promise<{ user: PublicCustomerUser; tokenHash: string; source: 'bearer' | 'cookie' } | null> {
  const extracted = extractUserToken(req);
  if (!extracted) return null;

  const tokenHash = hashSessionToken(extracted.token);

  if (!isDbConfigured()) {
    if (process.env.NODE_ENV === 'production') return null;
    const session = previewSessionsByHash.get(tokenHash);
    if (!session || session.expiresAt <= Date.now()) {
      if (session) previewSessionsByHash.delete(tokenHash);
      return null;
    }
    const user = previewUsersById.get(session.userId);
    if (!user) return null;
    return {
      user: {
        id: user.id,
        fullName: user.fullName,
        email: user.email,
        phone: user.phone,
        createdAt: user.createdAt,
      },
      tokenHash,
      source: extracted.source,
    };
  }

  try {
    const db = getDb();
    const now = new Date();
    const [row] = await db
      .select({
        id: usersTable.id,
        fullName: usersTable.fullName,
        email: usersTable.email,
        phone: usersTable.phone,
        createdAt: usersTable.createdAt,
      })
      .from(userSessionsTable)
      .innerJoin(usersTable, eq(userSessionsTable.userId, usersTable.id))
      .where(
        and(
          eq(userSessionsTable.tokenHash, tokenHash),
          gt(userSessionsTable.expiresAt, now),
          isNull(userSessionsTable.deletedAt),
          eq(usersTable.isPublished, true),
          isNull(usersTable.deletedAt)
        )
      )
      .limit(1);

    if (!row) return null;
    return {
      user: {
        id: row.id,
        fullName: row.fullName,
        email: row.email,
        phone: row.phone,
        createdAt: row.createdAt.toISOString(),
      },
      tokenHash,
      source: extracted.source,
    };
  } catch {
    return null;
  }
}

function requireDb(res: express.Response) {
  if (!isDbConfigured()) {
    res.status(503).json({
      error:
        'Database is not configured. Set DATABASE_URL (Neon PostgreSQL) and run migrations.',
    });
    return null;
  }
  return getDb();
}

function isPreviewModeAllowed(): boolean {
  return !isDbConfigured() && process.env.NODE_ENV !== 'production';
}

const FEATURED_PRODUCTS_SETTING_KEY = 'featured_products';

async function loadFeaturedProductsFromDb(
  db: ReturnType<typeof getDb>
): Promise<Product[]> {
  try {
    const [row] = await db
      .select({ value: siteSettingsTable.settingValue })
      .from(siteSettingsTable)
      .where(
        and(
          eq(siteSettingsTable.settingKey, FEATURED_PRODUCTS_SETTING_KEY),
          eq(siteSettingsTable.isPublished, true),
          isNull(siteSettingsTable.deletedAt)
        )
      )
      .limit(1);

    if (!row?.value) return FEATURED_PRODUCTS;
    const parsed = JSON.parse(row.value);
    return Array.isArray(parsed) && parsed.length > 0 ? (parsed as Product[]) : FEATURED_PRODUCTS;
  } catch {
    return FEATURED_PRODUCTS;
  }
}

async function saveFeaturedProductsToDb(
  db: ReturnType<typeof getDb>,
  products: Product[]
): Promise<void> {
  const serialized = JSON.stringify(products);
  const [existing] = await db
    .select({ id: siteSettingsTable.id })
    .from(siteSettingsTable)
    .where(eq(siteSettingsTable.settingKey, FEATURED_PRODUCTS_SETTING_KEY))
    .limit(1);

  if (existing) {
    await db
      .update(siteSettingsTable)
      .set({ settingValue: serialized, isPublished: true, deletedAt: null })
      .where(eq(siteSettingsTable.id, existing.id));
  } else {
    await db.insert(siteSettingsTable).values({
      id: crypto.randomUUID(),
      settingKey: FEATURED_PRODUCTS_SETTING_KEY,
      settingValue: serialized,
      isPublished: true,
      sortOrder: 100,
    });
  }
}

function getPgErrorCode(err: unknown): string | undefined {
  if (!err || typeof err !== 'object') return undefined;
  const e = err as { code?: string; cause?: { code?: string } };
  return e.code || e.cause?.code;
}

function mapCategoryRow(row: typeof categoriesTable.$inferSelect): CategoryRecord {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
    cover_image: row.coverImage,
    is_active: row.isActive,
    is_coming_soon: row.isComingSoon,
    sort_order: row.sortOrder,
  };
}

function mapCatalogRow(
  row: typeof catalogsTable.$inferSelect,
  useCases: string[],
  category?: CategoryRecord
): CatalogRecord {
  return {
    id: row.id,
    category_id: row.categoryId,
    name: row.name,
    slug: row.slug,
    description: row.description,
    fabric_type: row.fabricType,
    composition: row.composition,
    width: row.width,
    use_cases: useCases,
    cover_image: row.coverImage,
    is_featured: row.isFeatured,
    sort_order: row.sortOrder,
    ...(category ? { category } : {}),
  };
}

function mapColorRow(row: typeof colorsTable.$inferSelect): ColorRecord {
  return {
    id: row.id,
    catalog_id: row.catalogId,
    name: row.name,
    color_family: row.colorFamily,
    hex: row.hex,
    swatch_image: row.swatchImage,
    sort_order: row.sortOrder,
  };
}

function mapDesignRow(row: typeof designsTable.$inferSelect): DesignRecord {
  return {
    id: row.id,
    color_id: row.colorId,
    design_number: row.designNumber,
    design_code: row.designCode,
    image_url: row.imageUrl,
    thumbnail_url: row.thumbnailUrl,
    sort_order: row.sortOrder,
  };
}

async function loadUseCaseMap(
  db: ReturnType<typeof getDb>,
  catalogIds: string[]
): Promise<Map<string, string[]>> {
  const map = new Map<string, string[]>();
  if (catalogIds.length === 0) return map;
  const rows = await db
    .select()
    .from(catalogUseCases)
    .where(inArray(catalogUseCases.catalogId, catalogIds))
    .orderBy(asc(catalogUseCases.sortOrder));

  for (const r of rows) {
    const list = map.get(r.catalogId) ?? [];
    list.push(r.useCase);
    map.set(r.catalogId, list);
  }
  return map;
}

function adjustHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const r = Math.max(0, Math.min(255, parseInt(clean.slice(0, 2), 16) + amount));
  const g = Math.max(0, Math.min(255, parseInt(clean.slice(2, 4), 16) + amount));
  const b = Math.max(0, Math.min(255, parseInt(clean.slice(4, 6), 16) + amount));
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b
    .toString(16)
    .padStart(2, '0')}`;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

async function startServer() {
  await validateProductionConfig();

  const app = express();
  const trustProxy = process.env.TRUST_PROXY?.trim();
  if (trustProxy === 'false') {
    app.set('trust proxy', false);
  } else if (trustProxy === 'true') {
    app.set('trust proxy', true);
  } else if (trustProxy && /^\d+$/.test(trustProxy)) {
    app.set('trust proxy', Number(trustProxy));
  } else {
    app.set('trust proxy', isProduction ? 1 : false);
  }
  app.disable('x-powered-by');

  // Global security headers (CSP, HSTS, X-Content-Type-Options, Referrer-Policy, Permissions-Policy)
  app.use(securityHeadersMiddleware);

  // Strict origin allowlist CORS for API endpoints
  app.use('/api', strictApiCorsMiddleware);

  // Route-scoped JSON payload limits (15MB strictly reserved for /api/admin/upload; 100KB everywhere else)
  const uploadJsonParser = express.json({ limit: '15mb' });
  const defaultJsonParser = express.json({ limit: '100kb' });
  app.use((req, res, next) => {
    if (req.path === '/api/admin/upload') {
      uploadJsonParser(req, res, next);
      return;
    }
    defaultJsonParser(req, res, next);
  });

  // Rate limiters
  const loginLimiter = createRateLimiter({
    name: 'admin-auth',
    max: 5,
    windowMs: 15 * 60 * 1000,
  });
  const adminLimiter = createRateLimiter({
    name: 'admin-api',
    max: 120,
    windowMs: 60 * 1000,
  });
  const searchLimiter = createRateLimiter({
    name: 'catalog-search',
    max: 60,
    windowMs: 60 * 1000,
  });
  const contactLimiter = createRateLimiter({
    name: 'contact-form',
    max: 5,
    windowMs: 10 * 60 * 1000,
  });
  const mediaLimiter = createRateLimiter({
    name: 'media-render',
    max: 180,
    windowMs: 60 * 1000,
  });
  const userAuthLimiter = createRateLimiter({
    name: 'user-auth-ip',
    max: 10,
    windowMs: 15 * 60 * 1000,
  });
  const userAccountAuthLimiter = createRateLimiter({
    name: 'user-auth-acct',
    max: 5,
    windowMs: 15 * 60 * 1000,
    keyFn: (req) => {
      const rawEmail =
        typeof req.body?.email === 'string'
          ? req.body.email.trim().toLowerCase()
          : '';
      return rawEmail ? hashRateLimitKey(rawEmail) : null;
    },
  });
  const contactAccountLimiter = createRateLimiter({
    name: 'contact-email',
    max: 3,
    windowMs: 10 * 60 * 1000,
    keyFn: (req) => {
      const rawEmail =
        typeof req.body?.email === 'string'
          ? req.body.email.trim().toLowerCase()
          : '';
      return rawEmail ? hashRateLimitKey(rawEmail) : null;
    },
  });
  const adminAccountLimiter = createRateLimiter({
    name: 'admin-auth-acct',
    max: 5,
    windowMs: 15 * 60 * 1000,
    keyFn: (req) => {
      const rawEmail =
        typeof req.body?.email === 'string'
          ? req.body.email.trim().toLowerCase()
          : '';
      return rawEmail ? hashRateLimitKey(rawEmail) : null;
    },
  });
  const publicLimiter = createRateLimiter({
    name: 'public-api',
    max: 300,
    windowMs: 60 * 1000,
  });

  // Dedicated path-confined static serving for processed WebP uploads with nosniff headers
  app.get('/uploads/catalog/:file', mediaLimiter, (req, res) => {
    const file = String(req.params.file || '');
    if (!/^[a-z0-9-]+(?:_thumb)?\.webp$/.test(file)) {
      res.status(400).json({ error: 'Invalid upload file reference.' });
      return;
    }
    const configuredRoot = process.env.UPLOAD_DIR?.trim();
    const uploadDir = configuredRoot
      ? path.resolve(configuredRoot, 'catalog')
      : path.resolve(process.cwd(), 'public', 'uploads', 'catalog');
    try {
      const target = resolveConfinedUploadPath(uploadDir, file);
      if (!fs.existsSync(target)) {
        res.status(404).end();
        return;
      }
      res.setHeader('Content-Type', 'image/webp');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Disposition', 'inline');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.sendFile(target);
    } catch {
      res.status(400).end();
    }
  });

  // 1. Dynamic WebP Fabric Texture Endpoint (400px thumb / 1200px full)
  app.get('/api/media/fabric/:catalogSlug/:colorSlug/:file', mediaLimiter, async (req, res) => {
    try {
      const parsedQuery = mediaQuerySchema.safeParse(req.query);
      if (!parsedQuery.success) {
        res.status(400).json({ error: 'Invalid media query parameters.' });
        return;
      }

      const { hex: safeHex, pattern: patternNum, size: sizeMode } = parsedQuery.data;
      const isFull = sizeMode === 'full';
      const size = isFull ? 1200 : 400;

      const light = adjustHex(safeHex, 22);
      const dark = adjustHex(safeHex, -24);
      const accent = adjustHex(safeHex, -10);

      let patternDefs = '';
      if (patternNum === 2) {
        patternDefs = `
          <pattern id="weave" width="24" height="24" patternUnits="userSpaceOnUse">
            <rect width="24" height="24" fill="${safeHex}"/>
            <path d="M0 12 L12 0 L24 12 M0 24 L12 12 L24 24" fill="none" stroke="${light}" stroke-width="2" opacity="0.35"/>
            <path d="M0 18 L12 6 L24 18" fill="none" stroke="${dark}" stroke-width="1.5" opacity="0.28"/>
          </pattern>`;
      } else if (patternNum === 3) {
        patternDefs = `
          <pattern id="weave" width="32" height="32" patternUnits="userSpaceOnUse">
            <rect width="32" height="32" fill="${safeHex}"/>
            <path d="M16 2 L30 16 L16 30 L2 16 Z" fill="none" stroke="${light}" stroke-width="1.5" opacity="0.35"/>
            <circle cx="16" cy="16" r="3" fill="${dark}" opacity="0.25"/>
          </pattern>`;
      } else {
        patternDefs = `
          <pattern id="weave" width="12" height="12" patternUnits="userSpaceOnUse">
            <rect width="12" height="12" fill="${safeHex}"/>
            <line x1="0" y1="3" x2="12" y2="3" stroke="${light}" stroke-width="1" opacity="0.3"/>
            <line x1="0" y1="9" x2="12" y2="9" stroke="${dark}" stroke-width="1" opacity="0.22"/>
            <line x1="3" y1="0" x2="3" y2="12" stroke="${accent}" stroke-width="1" opacity="0.25"/>
            <line x1="9" y1="0" x2="9" y2="12" stroke="${light}" stroke-width="1" opacity="0.2"/>
          </pattern>`;
      }

      const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
          <defs>
            ${patternDefs}
            <radialGradient id="sheen" cx="35%" cy="30%" r="75%">
              <stop offset="0%" stop-color="#ffffff" stop-opacity="0.16"/>
              <stop offset="65%" stop-color="#000000" stop-opacity="0"/>
              <stop offset="100%" stop-color="#000000" stop-opacity="0.22"/>
            </radialGradient>
          </defs>
          <rect width="${size}" height="${size}" fill="url(#weave)"/>
          <rect width="${size}" height="${size}" fill="url(#sheen)"/>
        </svg>
      `;

      const webpBuffer = await sharp(Buffer.from(svg))
        .webp({ quality: isFull ? 90 : 82 })
        .toBuffer();

      res.setHeader('Content-Type', 'image/webp');
      res.setHeader('Cache-Control', 'public, max-age=86400');
      res.send(webpBuffer);
    } catch {
      res.status(500).json({ error: 'Unable to render fabric image.' });
    }
  });

  // 2. Dynamic sitemap.xml (Neon PostgreSQL-backed, XML-escaped and error-safe)
  app.get('/sitemap.xml', publicLimiter, async (req, res) => {
    try {
      const appUrlEnv = process.env.APP_URL?.trim();
      const rawBase =
        appUrlEnv && /^https?:\/\//i.test(appUrlEnv)
          ? appUrlEnv.replace(/\/$/, '')
          : `${req.protocol}://${req.get('host')}`;

      let catRows: { id: string; slug: string }[] = [];
      let catalogRows: { id: string; categoryId: string; slug: string }[] = [];

      if (isDbConfigured()) {
        const db = getDb();
        [catRows, catalogRows] = await Promise.all([
          db
            .select({ id: categoriesTable.id, slug: categoriesTable.slug })
            .from(categoriesTable)
            .where(
              and(
                eq(categoriesTable.isActive, true),
                eq(categoriesTable.isPublished, true),
                isNull(categoriesTable.deletedAt)
              )
            ),
          db
            .select({
              id: catalogsTable.id,
              categoryId: catalogsTable.categoryId,
              slug: catalogsTable.slug,
            })
            .from(catalogsTable)
            .where(
              and(eq(catalogsTable.isPublished, true), isNull(catalogsTable.deletedAt))
            ),
        ]);
      } else {
        const preview = getPreviewSitemapRows();
        catRows = preview.categories;
        catalogRows = preview.catalogs;
      }

      const catById = new Map(catRows.map((c) => [c.id, c]));
      const urls: string[] = [
        `${rawBase}/`,
        `${rawBase}/about`,
        `${rawBase}/contact`,
        `${rawBase}/catalogs`,
        ...catRows
          .filter((c) => slugParamSchema.safeParse(c.slug).success)
          .map((c) => `${rawBase}/catalogs/${encodeURIComponent(c.slug)}`),
        ...catalogRows
          .map((catlog) => {
            const parent = catById.get(catlog.categoryId);
            if (
              !parent ||
              !slugParamSchema.safeParse(parent.slug).success ||
              !slugParamSchema.safeParse(catlog.slug).success
            ) {
              return null;
            }
            return `${rawBase}/catalogs/${encodeURIComponent(
              parent.slug
            )}/${encodeURIComponent(catlog.slug)}`;
          })
          .filter((u): u is string => Boolean(u)),
      ];

      const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (loc) => `  <url>
    <loc>${escapeXml(loc)}</loc>
    <changefreq>weekly</changefreq>
  </url>`
  )
  .join('\n')}
</urlset>`;

      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.send(xml);
    } catch {
      res.status(500).setHeader('Content-Type', 'text/plain').send('Sitemap unavailable.');
    }
  });

  // 3. Public Catalog Read API (Neon PostgreSQL + Drizzle ORM, with read-only seed preview when DATABASE_URL is unconfigured)
  app.get('/api/catalog/overview', publicLimiter, async (_req, res) => {
    if (!isDbConfigured()) {
      res.json(getPreviewCatalogOverview());
      return;
    }
    const db = requireDb(res);
    if (!db) return;

    try {
      const [catRows, catalogRows, colorCountsRows] = await Promise.all([
        db
          .select()
          .from(categoriesTable)
          .where(
            and(
              eq(categoriesTable.isActive, true),
              eq(categoriesTable.isPublished, true),
              isNull(categoriesTable.deletedAt)
            )
          )
          .orderBy(asc(categoriesTable.sortOrder)),
        db
          .select()
          .from(catalogsTable)
          .where(
            and(eq(catalogsTable.isPublished, true), isNull(catalogsTable.deletedAt))
          )
          .orderBy(asc(catalogsTable.sortOrder)),
        db
          .select({
            catalogId: colorsTable.catalogId,
            count: sql<number>`count(*)`,
          })
          .from(colorsTable)
          .where(and(eq(colorsTable.isPublished, true), isNull(colorsTable.deletedAt)))
          .groupBy(colorsTable.catalogId),
      ]);

      const categories = catRows.map(mapCategoryRow);
      const catById = new Map(categories.map((c) => [c.id, c]));
      const useCaseMap = await loadUseCaseMap(
        db,
        catalogRows.map((c) => c.id)
      );

      const catalogs = catalogRows.map((row) =>
        mapCatalogRow(row, useCaseMap.get(row.id) ?? [], catById.get(row.categoryId))
      );

      const colorCounts: Record<string, number> = {};
      for (const cc of colorCountsRows) {
        colorCounts[cc.catalogId] = Number(cc.count);
      }

      res.json({ categories, catalogs, colorCounts });
    } catch {
      res.status(500).json({ error: 'Unable to load catalog overview.' });
    }
  });

  app.get('/api/catalog/categories/:slug', publicLimiter, async (req, res) => {
    const parsedSlug = slugParamSchema.safeParse(req.params.slug);
    if (!parsedSlug.success) {
      res.status(400).json({ error: 'Invalid category slug.' });
      return;
    }

    if (!isDbConfigured()) {
      const preview = getPreviewCategoryCatalogs(parsedSlug.data);
      if (!preview) {
        res.status(404).json({ error: 'Category not found.' });
        return;
      }
      res.json(preview);
      return;
    }

    const db = requireDb(res);
    if (!db) return;

    try {
      const [catRow] = await db
        .select()
        .from(categoriesTable)
        .where(
          and(
            eq(categoriesTable.slug, parsedSlug.data),
            eq(categoriesTable.isActive, true),
            eq(categoriesTable.isPublished, true),
            isNull(categoriesTable.deletedAt)
          )
        )
        .limit(1);

      if (!catRow) {
        res.status(404).json({ error: 'Category not found.' });
        return;
      }

      const category = mapCategoryRow(catRow);
      const catalogRows = await db
        .select()
        .from(catalogsTable)
        .where(
          and(
            eq(catalogsTable.categoryId, category.id),
            eq(catalogsTable.isPublished, true),
            isNull(catalogsTable.deletedAt)
          )
        )
        .orderBy(asc(catalogsTable.sortOrder));

      const catalogIds = catalogRows.map((c) => c.id);
      const [useCaseMap, colorCountsRows] = await Promise.all([
        loadUseCaseMap(db, catalogIds),
        catalogIds.length > 0
          ? db
              .select({
                catalogId: colorsTable.catalogId,
                count: sql<number>`count(*)`,
              })
              .from(colorsTable)
              .where(
                and(
                  inArray(colorsTable.catalogId, catalogIds),
                  eq(colorsTable.isPublished, true),
                  isNull(colorsTable.deletedAt)
                )
              )
              .groupBy(colorsTable.catalogId)
          : Promise.resolve([]),
      ]);

      const countMap = new Map(colorCountsRows.map((r) => [r.catalogId, Number(r.count)]));
      const catalogs = catalogRows.map((row) => ({
        ...mapCatalogRow(row, useCaseMap.get(row.id) ?? [], category),
        category,
        colorCount: countMap.get(row.id) ?? 0,
      }));

      res.json({ category, catalogs });
    } catch {
      res.status(500).json({ error: 'Unable to load category catalogs.' });
    }
  });

  app.get('/api/catalog/items/:categorySlug/:catalogSlug', publicLimiter, async (req, res) => {
    const parsedCat = slugParamSchema.safeParse(req.params.categorySlug);
    const parsedCatalog = slugParamSchema.safeParse(req.params.catalogSlug);
    if (!parsedCat.success || !parsedCatalog.success) {
      res.status(400).json({ error: 'Invalid catalog path parameters.' });
      return;
    }

    if (!isDbConfigured()) {
      const preview = getPreviewCatalogItem(parsedCat.data, parsedCatalog.data);
      if (!preview.data) {
        res.status(preview.errorStatus ?? 404).json({ error: preview.error });
        return;
      }
      res.json(preview.data);
      return;
    }

    const db = requireDb(res);
    if (!db) return;

    try {
      const [catRow] = await db
        .select()
        .from(categoriesTable)
        .where(
          and(
            eq(categoriesTable.slug, parsedCat.data),
            eq(categoriesTable.isActive, true),
            eq(categoriesTable.isPublished, true),
            isNull(categoriesTable.deletedAt)
          )
        )
        .limit(1);

      if (!catRow || catRow.isComingSoon) {
        res.status(404).json({ error: 'Category unavailable.' });
        return;
      }

      const category = mapCategoryRow(catRow);
      const [catalogRow] = await db
        .select()
        .from(catalogsTable)
        .where(
          and(
            eq(catalogsTable.slug, parsedCatalog.data),
            eq(catalogsTable.categoryId, category.id),
            eq(catalogsTable.isPublished, true),
            isNull(catalogsTable.deletedAt)
          )
        )
        .limit(1);

      if (!catalogRow) {
        res.status(404).json({ error: 'Catalog not found.' });
        return;
      }

      const [useCaseMap, colorRows] = await Promise.all([
        loadUseCaseMap(db, [catalogRow.id]),
        db
          .select()
          .from(colorsTable)
          .where(
            and(
              eq(colorsTable.catalogId, catalogRow.id),
              eq(colorsTable.isPublished, true),
              isNull(colorsTable.deletedAt)
            )
          )
          .orderBy(asc(colorsTable.sortOrder)),
      ]);

      const colorIds = colorRows.map((c) => c.id);
      const designRows =
        colorIds.length > 0
          ? await db
              .select()
              .from(designsTable)
              .where(
                and(
                  inArray(designsTable.colorId, colorIds),
                  eq(designsTable.isPublished, true),
                  isNull(designsTable.deletedAt)
                )
              )
              .orderBy(asc(designsTable.designNumber))
          : [];

      const designsByColor = new Map<string, DesignRecord[]>();
      for (const d of designRows) {
        const list = designsByColor.get(d.colorId) ?? [];
        list.push(mapDesignRow(d));
        designsByColor.set(d.colorId, list);
      }

      const colors = colorRows.map((col) => ({
        ...mapColorRow(col),
        designs: designsByColor.get(col.id) ?? [],
      }));

      res.json({
        ...mapCatalogRow(catalogRow, useCaseMap.get(catalogRow.id) ?? [], category),
        category,
        colors,
      });
    } catch {
      res.status(500).json({ error: 'Unable to load catalog detail.' });
    }
  });

  app.get('/api/catalog/search', publicLimiter, searchLimiter, async (req, res) => {
    const parsed = searchQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid search parameters.' });
      return;
    }

    if (!isDbConfigured()) {
      res.json(searchPreviewCatalogsAndDesigns(parsed.data));
      return;
    }

    const db = requireDb(res);
    if (!db) return;

    try {
      const q = parsed.data.q.toLowerCase();
      const categorySlug = parsed.data.category;
      const colorFamily = parsed.data.colorFamily;
      const useCase = parsed.data.useCase.toLowerCase();

      const [catRows, catalogRows, colorRows, designRows] = await Promise.all([
        db
          .select()
          .from(categoriesTable)
          .where(
            and(
              eq(categoriesTable.isActive, true),
              eq(categoriesTable.isPublished, true),
              eq(categoriesTable.isComingSoon, false),
              isNull(categoriesTable.deletedAt)
            )
          )
          .orderBy(asc(categoriesTable.sortOrder)),
        db
          .select()
          .from(catalogsTable)
          .where(
            and(eq(catalogsTable.isPublished, true), isNull(catalogsTable.deletedAt))
          )
          .orderBy(asc(catalogsTable.sortOrder)),
        db
          .select()
          .from(colorsTable)
          .where(and(eq(colorsTable.isPublished, true), isNull(colorsTable.deletedAt)))
          .orderBy(asc(colorsTable.sortOrder)),
        db
          .select()
          .from(designsTable)
          .where(
            and(eq(designsTable.isPublished, true), isNull(designsTable.deletedAt))
          )
          .orderBy(asc(designsTable.designNumber)),
      ]);

      const useCaseMap = await loadUseCaseMap(
        db,
        catalogRows.map((c) => c.id)
      );

      const categories = catRows.map(mapCategoryRow);
      const catById = new Map(categories.map((c) => [c.id, c]));
      const allCatalogs = catalogRows.map((row) =>
        mapCatalogRow(row, useCaseMap.get(row.id) ?? [], catById.get(row.categoryId))
      );
      const catalogById = new Map(allCatalogs.map((c) => [c.id, c]));
      const allColors = colorRows.map(mapColorRow);
      const colorById = new Map(allColors.map((c) => [c.id, c]));

      const matchedCatalogs = allCatalogs.filter((catlog) => {
        const cat = catById.get(catlog.category_id);
        if (!cat) return false;
        if (categorySlug && cat.slug !== categorySlug) return false;
        if (useCase && !catlog.use_cases.some((u) => u.toLowerCase() === useCase)) {
          return false;
        }
        if (q) {
          const nameHit = catlog.name.toLowerCase().includes(q);
          const fabricHit = catlog.fabric_type.toLowerCase().includes(q);
          if (!nameHit && !fabricHit) return false;
        }
        return true;
      });

      const matchedDesigns: DesignSearchResult[] = [];
      for (const desRow of designRows) {
        const design = mapDesignRow(desRow);
        const color = colorById.get(design.color_id);
        if (!color) continue;
        if (colorFamily && color.color_family !== colorFamily) continue;

        const catalog = catalogById.get(color.catalog_id);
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

      res.json({
        catalogs: matchedCatalogs,
        designs: matchedDesigns.slice(0, 48),
      });
    } catch {
      res.status(500).json({ error: 'Search failed.' });
    }
  });

  // 4. Server-Side Admin Auth & Protected CRUD API
  app.get('/api/admin/status', adminLimiter, (_req, res) => {
    const envConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
    const claimed = Boolean(claimedPasscodeHash);
    const allowSetup =
      !envConfigured &&
      !claimed &&
      process.env.NODE_ENV !== 'production' &&
      !isDbConfigured();
    const authMode = isDbConfigured() ? 'database' : 'passcode';
    const totpRequired =
      authMode === 'database' || Boolean(process.env.ADMIN_TOTP_SECRET?.trim());
    res.json({
      needsFirstRunSetup: allowSetup,
      totpRequired,
      authMode,
    });
  });

  app.get('/api/admin/session', adminLimiter, requireAdmin, (_req, res) => {
    res.json({ authenticated: true, role: 'admin' });
  });

  app.post('/api/admin/setup', loginLimiter, requireMutationOrigin, (req, res) => {
    if (process.env.NODE_ENV === 'production' || isDbConfigured()) {
      res.status(403).json({
        error:
          'Interactive admin setup is disabled when database or production mode is active. Set ADMIN_PASSCODE in server environment variables.',
      });
      return;
    }
    if (process.env.ADMIN_PASSCODE?.trim() || claimedPasscodeHash) {
      res.status(409).json({ error: 'Admin passcode is already configured.' });
      return;
    }
    const parsed = adminAuthSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid passcode format.',
      });
      return;
    }

    claimedPasscodeSalt = crypto.randomBytes(16).toString('hex');
    claimedPasscodeHash = hashPasscode(parsed.data.passcode, claimedPasscodeSalt);
    const token = signAdminToken();
    setAdminSessionCookie(req, res, token);
    logSecurityEvent('admin.first_run_setup');
    res.json({ token });
  });

  app.post(
    '/api/admin/login',
    adminAccountLimiter,
    loginLimiter,
    requireMutationOrigin,
    async (req, res) => {
      const parsed = adminAuthSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: parsed.error.issues[0]?.message || 'Invalid credentials format.',
        });
        return;
      }

      if (isDbConfigured()) {
        const email = parsed.data.email?.trim().toLowerCase();
        if (!email) {
          res.status(400).json({ error: 'Email and password are required.' });
          return;
        }

        try {
          const db = getDb();
          const [admin] = await db
            .select({
              id: adminUsersTable.id,
              passwordHash: adminUsersTable.passwordHash,
              totpSecret: adminUsersTable.totpSecret,
              isPublished: adminUsersTable.isPublished,
              deletedAt: adminUsersTable.deletedAt,
            })
            .from(adminUsersTable)
            .where(eq(adminUsersTable.email, email))
            .limit(1);

          const passwordOk = verifyPassword(
            parsed.data.passcode,
            admin?.passwordHash || DUMMY_PASSWORD_HASH
          );

          if (!admin || admin.deletedAt || !admin.isPublished || !passwordOk) {
            logSecurityEvent('admin.login_failure', {
              ipHash: hashRateLimitKey(req.ip || 'unknown'),
            });
            res.status(401).json({ error: 'Invalid admin credentials.' });
            return;
          }

          const totpSecret = admin.totpSecret?.trim();
          if (!totpSecret) {
            logSecurityEvent('admin.mfa_not_configured', {
              adminUserId: admin.id,
              ipHash: hashRateLimitKey(req.ip || 'unknown'),
            });
            res.status(401).json({ error: 'Admin MFA is not configured for this account.' });
            return;
          }

          if (!parsed.data.totpCode || !verifyTotpCode(totpSecret, parsed.data.totpCode)) {
            logSecurityEvent('admin.totp_failure', {
              adminUserId: admin.id,
              ipHash: hashRateLimitKey(req.ip || 'unknown'),
            });
            res.status(401).json({
              error: 'Valid 6-digit 2FA verification code required.',
              totpRequired: true,
            });
            return;
          }

          const rawToken = crypto.randomBytes(32).toString('base64url');
          const tokenHash = hashSessionToken(rawToken);
          const userAgent = (req.get('user-agent') || '').slice(0, 255);
          await db.insert(adminSessionsTable).values({
            id: crypto.randomUUID(),
            adminUserId: admin.id,
            tokenHash,
            ipHash: hashRateLimitKey(req.ip || 'unknown'),
            userAgent: userAgent || null,
            expiresAt: new Date(Date.now() + ADMIN_SESSION_TTL_MS),
          });
          await db
            .update(adminUsersTable)
            .set({ lastLoginAt: new Date() })
            .where(eq(adminUsersTable.id, admin.id));

          setAdminSessionCookie(req, res, rawToken);
          logSecurityEvent('admin.login_success', {
            adminUserId: admin.id,
            ipHash: hashRateLimitKey(req.ip || 'unknown'),
          });
          res.json(
            process.env.STANDALONE_MODE === 'true' ? { ok: true } : { token: rawToken }
          );
          return;
        } catch {
          logSecurityEvent('admin.login_error', {
            ipHash: hashRateLimitKey(req.ip || 'unknown'),
          });
          res.status(503).json({ error: 'Unable to sign in right now.' });
          return;
        }
      }

      if (!verifyPasscode(parsed.data.passcode)) {
        logSecurityEvent('admin.login_failure', {
          ipHash: hashRateLimitKey(req.ip || 'unknown'),
        });
        res.status(401).json({ error: 'Invalid admin credentials.' });
        return;
      }

      const totpSecret = process.env.ADMIN_TOTP_SECRET?.trim();
      if (totpSecret) {
        if (!parsed.data.totpCode || !verifyTotpCode(totpSecret, parsed.data.totpCode)) {
          logSecurityEvent('admin.totp_failure', {
            ipHash: hashRateLimitKey(req.ip || 'unknown'),
          });
          res.status(401).json({
            error: 'Valid 6-digit 2FA verification code required.',
            totpRequired: true,
          });
          return;
        }
      }

      const token = signAdminToken();
      setAdminSessionCookie(req, res, token);
      logSecurityEvent('admin.login_success', {
        ipHash: hashRateLimitKey(req.ip || 'unknown'),
      });
      res.json(process.env.STANDALONE_MODE === 'true' ? { ok: true } : { token });
    }
  );

  app.post('/api/admin/logout', adminLimiter, async (req, res) => {
    const authHeader = req.headers.authorization || '';
    const hasBearer = authHeader.startsWith('Bearer ');
    if (!hasBearer && !verifyMutationOrigin(req)) {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }

    const auth = await resolveAdminAuth(req).catch(() => null);
    if (auth && isDbConfigured() && auth.sessionId !== 'preview-session') {
      try {
        const db = getDb();
        await db
          .update(adminSessionsTable)
          .set({ deletedAt: new Date() })
          .where(eq(adminSessionsTable.id, auth.sessionId));
      } catch {
        // Session is cleared client-side even if the DB revoke fails.
      }
    }

    clearAdminSessionCookie(req, res);
    logSecurityEvent('admin.logout');
    res.json({ ok: true });
  });

  app.get('/api/admin/all', adminLimiter, requireAdmin, async (_req, res) => {
    if (isPreviewModeAllowed()) {
      res.json(getPreviewAdminAll());
      return;
    }

    const db = requireDb(res);
    if (!db) return;

    try {
      const [catRows, catalogRows, colorRows, designRows, featuredProducts] = await Promise.all([
        db
          .select()
          .from(categoriesTable)
          .where(isNull(categoriesTable.deletedAt))
          .orderBy(asc(categoriesTable.sortOrder)),
        db
          .select()
          .from(catalogsTable)
          .where(isNull(catalogsTable.deletedAt))
          .orderBy(asc(catalogsTable.sortOrder)),
        db
          .select()
          .from(colorsTable)
          .where(isNull(colorsTable.deletedAt))
          .orderBy(asc(colorsTable.sortOrder)),
        db
          .select()
          .from(designsTable)
          .where(isNull(designsTable.deletedAt))
          .orderBy(asc(designsTable.designNumber)),
        loadFeaturedProductsFromDb(db),
      ]);

      const useCaseMap = await loadUseCaseMap(
        db,
        catalogRows.map((c) => c.id)
      );

      res.json({
        categories: catRows.map(mapCategoryRow),
        catalogs: catalogRows.map((c) =>
          mapCatalogRow(c, useCaseMap.get(c.id) ?? [])
        ),
        colors: colorRows.map(mapColorRow),
        designs: designRows.map(mapDesignRow),
        featuredProducts,
      });
    } catch {
      res.status(500).json({ error: 'Unable to load catalog records.' });
    }
  });

  app.post('/api/admin/categories', adminLimiter, requireAdmin, async (req, res) => {
    const parsed = createCategorySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid category payload.',
      });
      return;
    }

    if (isPreviewModeAllowed()) {
      const createdPreview = createPreviewCategory(parsed.data);
      if (createdPreview.conflict) {
        res.status(409).json({ error: createdPreview.conflict });
        return;
      }
      logSecurityEvent('admin.category_create', { categoryId: createdPreview.record!.id });
      res.json(createdPreview.record);
      return;
    }

    const db = requireDb(res);
    if (!db) return;

    try {
      const data = parsed.data;
      const id = crypto.randomUUID();
      const [countRow] = await db
        .select({ count: sql<number>`count(*)` })
        .from(categoriesTable);
      const sortOrder = data.sort_order ?? Number(countRow?.count ?? 0) + 1;

      await db.insert(categoriesTable).values({
        id,
        name: data.name,
        slug: data.slug,
        description: data.description,
        coverImage: data.cover_image,
        isActive: data.is_active,
        isComingSoon: data.is_coming_soon,
        isPublished: true,
        sortOrder,
      });

      const [created] = await db
        .select()
        .from(categoriesTable)
        .where(eq(categoriesTable.id, id))
        .limit(1);

      res.json(mapCategoryRow(created));
    } catch (err) {
      if (getPgErrorCode(err) === '23505') {
        res.status(409).json({ error: 'A category with that slug already exists.' });
        return;
      }
      res.status(500).json({ error: 'Unable to create category.' });
    }
  });

  app.put('/api/admin/categories/:id', adminLimiter, requireAdmin, async (req, res) => {
    const parsedId = idParamSchema.safeParse(req.params.id);
    if (!parsedId.success) {
      res.status(400).json({ error: 'Invalid category ID.' });
      return;
    }
    const parsedBody = updateCategorySchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({
        error: parsedBody.error.issues[0]?.message || 'Invalid category update payload.',
      });
      return;
    }

    if (isPreviewModeAllowed()) {
      const updatedPreview = updatePreviewCategory(parsedId.data, parsedBody.data);
      if (updatedPreview.notFound) {
        res.status(404).json({ error: 'Category not found.' });
        return;
      }
      if (updatedPreview.conflict) {
        res.status(409).json({ error: updatedPreview.conflict });
        return;
      }
      logSecurityEvent('admin.category_update', { categoryId: parsedId.data });
      res.json(updatedPreview.record);
      return;
    }

    const db = requireDb(res);
    if (!db) return;

    try {
      const patch = parsedBody.data;
      const updates: Partial<typeof categoriesTable.$inferInsert> = {};
      if (patch.name !== undefined) updates.name = patch.name;
      if (patch.slug !== undefined) updates.slug = patch.slug;
      if (patch.description !== undefined) updates.description = patch.description;
      if (patch.cover_image !== undefined) updates.coverImage = patch.cover_image;
      if (patch.is_active !== undefined) updates.isActive = patch.is_active;
      if (patch.is_coming_soon !== undefined) updates.isComingSoon = patch.is_coming_soon;
      if (patch.sort_order !== undefined) updates.sortOrder = patch.sort_order;

      const [existing] = await db
        .select()
        .from(categoriesTable)
        .where(and(eq(categoriesTable.id, parsedId.data), isNull(categoriesTable.deletedAt)))
        .limit(1);

      if (!existing) {
        res.status(404).json({ error: 'Category not found.' });
        return;
      }

      if (Object.keys(updates).length > 0) {
        await db
          .update(categoriesTable)
          .set(updates)
          .where(eq(categoriesTable.id, parsedId.data));
      }

      const [updated] = await db
        .select()
        .from(categoriesTable)
        .where(eq(categoriesTable.id, parsedId.data))
        .limit(1);

      res.json(mapCategoryRow(updated));
    } catch (err) {
      if (getPgErrorCode(err) === '23505') {
        res.status(409).json({ error: 'A category with that slug already exists.' });
        return;
      }
      res.status(500).json({ error: 'Unable to update category.' });
    }
  });

  app.post('/api/admin/catalogs', adminLimiter, requireAdmin, async (req, res) => {
    const parsed = createCatalogSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid catalog payload.',
      });
      return;
    }

    if (isPreviewModeAllowed()) {
      const createdPreview = createPreviewCatalog(parsed.data);
      if (createdPreview.error) {
        res.status(createdPreview.status ?? 400).json({ error: createdPreview.error });
        return;
      }
      logSecurityEvent('admin.catalog_create', { catalogId: createdPreview.record!.id });
      res.json(createdPreview.record);
      return;
    }

    const db = requireDb(res);
    if (!db) return;

    try {
      const data = parsed.data;
      const id = crypto.randomUUID();
      const [countRow] = await db
        .select({ count: sql<number>`count(*)` })
        .from(catalogsTable);
      const sortOrder = data.sort_order ?? Number(countRow?.count ?? 0) + 1;

      const normalizedUseCases = Array.from(
        new Set(data.use_cases.map((u) => u.trim().toLowerCase()).filter(Boolean))
      );

      await db.transaction(async (tx) => {
        await tx.insert(catalogsTable).values({
          id,
          categoryId: data.category_id,
          name: data.name,
          slug: data.slug,
          description: data.description,
          fabricType: data.fabric_type,
          composition: data.composition,
          width: data.width,
          coverImage: data.cover_image,
          isFeatured: data.is_featured,
          isPublished: true,
          sortOrder,
        });

        if (normalizedUseCases.length > 0) {
          await tx.insert(catalogUseCases).values(
            normalizedUseCases.map((uc, idx) => ({
              id: crypto.randomUUID(),
              catalogId: id,
              useCase: uc,
              sortOrder: idx + 1,
            }))
          );
        }
      });

      const [created] = await db
        .select()
        .from(catalogsTable)
        .where(eq(catalogsTable.id, id))
        .limit(1);

      res.json(mapCatalogRow(created, normalizedUseCases));
    } catch (err) {
      const code = getPgErrorCode(err);
      if (code === '23505') {
        res.status(409).json({ error: 'A catalog with that slug already exists.' });
        return;
      }
      if (code === '23503') {
        res.status(400).json({ error: 'Selected category does not exist.' });
        return;
      }
      res.status(500).json({ error: 'Unable to create catalog.' });
    }
  });

  app.put('/api/admin/catalogs/:id', adminLimiter, requireAdmin, async (req, res) => {
    const parsedId = idParamSchema.safeParse(req.params.id);
    if (!parsedId.success) {
      res.status(400).json({ error: 'Invalid catalog ID.' });
      return;
    }
    const parsedBody = updateCatalogSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({
        error: parsedBody.error.issues[0]?.message || 'Invalid catalog update payload.',
      });
      return;
    }

    if (isPreviewModeAllowed()) {
      const updatedPreview = updatePreviewCatalog(parsedId.data, parsedBody.data);
      if (updatedPreview.error) {
        res.status(updatedPreview.status ?? 400).json({ error: updatedPreview.error });
        return;
      }
      logSecurityEvent('admin.catalog_update', { catalogId: parsedId.data });
      res.json(updatedPreview.record);
      return;
    }

    const db = requireDb(res);
    if (!db) return;

    try {
      const [existing] = await db
        .select()
        .from(catalogsTable)
        .where(and(eq(catalogsTable.id, parsedId.data), isNull(catalogsTable.deletedAt)))
        .limit(1);

      if (!existing) {
        res.status(404).json({ error: 'Catalog not found.' });
        return;
      }

      const patch = parsedBody.data;
      const updates: Partial<typeof catalogsTable.$inferInsert> = {};
      if (patch.category_id !== undefined) updates.categoryId = patch.category_id;
      if (patch.name !== undefined) updates.name = patch.name;
      if (patch.slug !== undefined) updates.slug = patch.slug;
      if (patch.description !== undefined) updates.description = patch.description;
      if (patch.fabric_type !== undefined) updates.fabricType = patch.fabric_type;
      if (patch.composition !== undefined) updates.composition = patch.composition;
      if (patch.width !== undefined) updates.width = patch.width;
      if (patch.cover_image !== undefined) updates.coverImage = patch.cover_image;
      if (patch.is_featured !== undefined) updates.isFeatured = patch.is_featured;
      if (patch.sort_order !== undefined) updates.sortOrder = patch.sort_order;

      await db.transaction(async (tx) => {
        if (Object.keys(updates).length > 0) {
          await tx
            .update(catalogsTable)
            .set(updates)
            .where(eq(catalogsTable.id, parsedId.data));
        }

        if (patch.use_cases !== undefined) {
          await tx
            .delete(catalogUseCases)
            .where(eq(catalogUseCases.catalogId, parsedId.data));

          const normalized = Array.from(
            new Set(patch.use_cases.map((u) => u.trim().toLowerCase()).filter(Boolean))
          );
          if (normalized.length > 0) {
            await tx.insert(catalogUseCases).values(
              normalized.map((uc, idx) => ({
                id: crypto.randomUUID(),
                catalogId: parsedId.data,
                useCase: uc,
                sortOrder: idx + 1,
              }))
            );
          }
        }
      });

      const [updated] = await db
        .select()
        .from(catalogsTable)
        .where(eq(catalogsTable.id, parsedId.data))
        .limit(1);
      const useCaseMap = await loadUseCaseMap(db, [parsedId.data]);

      res.json(mapCatalogRow(updated, useCaseMap.get(parsedId.data) ?? []));
    } catch (err) {
      const code = getPgErrorCode(err);
      if (code === '23505') {
        res.status(409).json({ error: 'A catalog with that slug already exists.' });
        return;
      }
      if (code === '23503') {
        res.status(400).json({ error: 'Selected category does not exist.' });
        return;
      }
      res.status(500).json({ error: 'Unable to update catalog.' });
    }
  });

  app.delete('/api/admin/catalogs/:id', adminLimiter, requireAdmin, async (req, res) => {
    const parsedId = idParamSchema.safeParse(req.params.id);
    if (!parsedId.success) {
      res.status(400).json({ error: 'Invalid catalog ID.' });
      return;
    }

    if (isPreviewModeAllowed()) {
      const deleted = deletePreviewCatalog(parsedId.data);
      if (!deleted) {
        res.status(404).json({ error: 'Catalog not found.' });
        return;
      }
      logSecurityEvent('admin.catalog_delete', { catalogId: parsedId.data });
      res.json({ ok: true });
      return;
    }

    const db = requireDb(res);
    if (!db) return;

    try {
      const now = new Date();
      await db.transaction(async (tx) => {
        const childColors = await tx
          .select({ id: colorsTable.id })
          .from(colorsTable)
          .where(eq(colorsTable.catalogId, parsedId.data));
        const colorIds = childColors.map((c) => c.id);

        if (colorIds.length > 0) {
          await tx
            .update(designsTable)
            .set({ deletedAt: now })
            .where(inArray(designsTable.colorId, colorIds));
          await tx
            .update(colorsTable)
            .set({ deletedAt: now })
            .where(inArray(colorsTable.id, colorIds));
        }

        await tx
          .update(catalogsTable)
          .set({ deletedAt: now })
          .where(eq(catalogsTable.id, parsedId.data));
      });

      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'Unable to delete catalog.' });
    }
  });

  app.post('/api/admin/colors', adminLimiter, requireAdmin, async (req, res) => {
    const parsed = createColorSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid color payload.',
      });
      return;
    }

    if (isPreviewModeAllowed()) {
      const createdPreview = createPreviewColor(parsed.data);
      if (createdPreview.error) {
        res.status(createdPreview.status ?? 400).json({ error: createdPreview.error });
        return;
      }
      logSecurityEvent('admin.color_create', { colorId: createdPreview.record!.id });
      res.json(createdPreview.record);
      return;
    }

    const db = requireDb(res);
    if (!db) return;

    try {
      const data = parsed.data;
      const [catalogRow] = await db
        .select({ id: catalogsTable.id, slug: catalogsTable.slug })
        .from(catalogsTable)
        .where(and(eq(catalogsTable.id, data.catalog_id), isNull(catalogsTable.deletedAt)))
        .limit(1);

      if (!catalogRow) {
        res.status(400).json({ error: 'Selected catalog does not exist.' });
        return;
      }

      const colorSlug =
        slugifyValue(data.name) || `color-${crypto.randomUUID().slice(0, 6)}`;
      const swatchImage =
        data.swatch_image ||
        `/api/media/fabric/${catalogRow.slug}/${colorSlug}/swatch.webp?hex=${encodeURIComponent(
          data.hex
        )}&size=thumb`;

      const [countRow] = await db
        .select({ count: sql<number>`count(*)` })
        .from(colorsTable);
      const sortOrder = data.sort_order ?? Number(countRow?.count ?? 0) + 1;

      const id = crypto.randomUUID();
      await db.insert(colorsTable).values({
        id,
        catalogId: data.catalog_id,
        name: data.name,
        slug: colorSlug,
        colorFamily: data.color_family,
        hex: data.hex,
        swatchImage,
        isPublished: true,
        sortOrder,
      });

      const [created] = await db
        .select()
        .from(colorsTable)
        .where(eq(colorsTable.id, id))
        .limit(1);

      res.json(mapColorRow(created));
    } catch (err) {
      if (getPgErrorCode(err) === '23505') {
        res.status(409).json({
          error: 'This color name already exists in the selected catalog.',
        });
        return;
      }
      res.status(500).json({ error: 'Unable to save color swatch.' });
    }
  });

  app.post('/api/admin/designs', adminLimiter, requireAdmin, async (req, res) => {
    const parsed = createDesignSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid design payload.',
      });
      return;
    }

    if (isPreviewModeAllowed()) {
      const createdPreview = createPreviewDesign(parsed.data);
      if (createdPreview.error) {
        res.status(createdPreview.status ?? 400).json({ error: createdPreview.error });
        return;
      }
      logSecurityEvent('admin.design_create', { designId: createdPreview.record!.id });
      res.json(createdPreview.record);
      return;
    }

    const db = requireDb(res);
    if (!db) return;

    try {
      const data = parsed.data;
      const [colorRow] = await db
        .select()
        .from(colorsTable)
        .where(and(eq(colorsTable.id, data.color_id), isNull(colorsTable.deletedAt)))
        .limit(1);

      if (!colorRow) {
        res.status(400).json({ error: 'Selected color does not exist.' });
        return;
      }

      const [catalogRow] = await db
        .select({ slug: catalogsTable.slug })
        .from(catalogsTable)
        .where(eq(catalogsTable.id, colorRow.catalogId))
        .limit(1);

      const safeHex = colorRow.hex || '#C4A58B';
      const dNum = data.design_number;
      const catalogSlug = catalogRow?.slug || 'custom';
      const colorSlug = colorRow.slug || 'swatch';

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

      const id = crypto.randomUUID();
      await db.insert(designsTable).values({
        id,
        colorId: data.color_id,
        designNumber: dNum,
        designCode: data.design_code.toUpperCase(),
        imageUrl,
        thumbnailUrl,
        isPublished: true,
        sortOrder: dNum,
      });

      const [created] = await db
        .select()
        .from(designsTable)
        .where(eq(designsTable.id, id))
        .limit(1);

      res.json(mapDesignRow(created));
    } catch (err) {
      if (getPgErrorCode(err) === '23505') {
        res.status(409).json({
          error: 'Design code or pattern slot already exists for this color.',
        });
        return;
      }
      res.status(500).json({ error: 'Unable to save design.' });
    }
  });

  // Protected Admin Image Upload Endpoint (magic bytes + 10MB cap + SVG blocking + WebP re-encoding + UUID renaming)
  app.post('/api/admin/upload', adminLimiter, requireAdmin, async (req, res) => {
    try {
      const parsed = uploadMediaSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: parsed.error.issues[0]?.message || 'Invalid image upload request.',
        });
        return;
      }

      const rawBase64 = parsed.data.dataBase64.replace(/^data:[^;]+;base64,/, '');
      const rawBuffer = Buffer.from(rawBase64, 'base64');

      const validation = validateImageUpload(
        parsed.data.filename,
        rawBuffer,
        parsed.data.mimeType
      );
      if (!validation.ok) {
        res.status(400).json({ error: validation.error });
        return;
      }

      // Re-encode via sharp to strip metadata and guarantee clean WebP payloads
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

      const baseUuid = generateSafeUploadFilename('swatch').replace(/\.webp$/, '');
      const fullFile = `${baseUuid}.webp`;
      const thumbFile = `${baseUuid}_thumb.webp`;

      const configuredRoot = process.env.UPLOAD_DIR?.trim();
      const uploadDir = configuredRoot
        ? path.resolve(configuredRoot, 'catalog')
        : path.resolve(process.cwd(), 'public', 'uploads', 'catalog');
      fs.mkdirSync(uploadDir, { recursive: true });
      const fullDest = resolveConfinedUploadPath(uploadDir, fullFile);
      const thumbDest = resolveConfinedUploadPath(uploadDir, thumbFile);
      fs.writeFileSync(fullDest, fullWebp);
      fs.writeFileSync(thumbDest, thumbWebp);

      res.json({
        imageUrl: `/uploads/catalog/${fullFile}`,
        thumbnailUrl: `/uploads/catalog/${thumbFile}`,
      });
    } catch {
      res.status(400).json({ error: 'Invalid image file or processing failure.' });
    }
  });

  const PUBLIC_SITE_SETTING_KEYS = [
    'brand_address',
    'brand_phone',
    'brand_email',
    'showroom_hours',
    'whatsapp_number',
  ] as const;

  app.get('/api/site-settings', publicLimiter, async (_req, res) => {
    if (!isDbConfigured()) {
      res.json({ settings: {} });
      return;
    }

    try {
      const db = getDb();
      const rows = await db
        .select({
          key: siteSettingsTable.settingKey,
          value: siteSettingsTable.settingValue,
        })
        .from(siteSettingsTable)
        .where(
          and(
            inArray(siteSettingsTable.settingKey, [...PUBLIC_SITE_SETTING_KEYS]),
            eq(siteSettingsTable.isPublished, true),
            isNull(siteSettingsTable.deletedAt)
          )
        );

      const settings: Record<string, string> = {};
      for (const r of rows) {
        settings[r.key] = r.value;
      }
      res.json({ settings });
    } catch {
      res.json({ settings: {} });
    }
  });

  app.get('/api/featured-products', publicLimiter, async (_req, res) => {
    if (!isDbConfigured()) {
      res.json({ products: getPreviewFeaturedProducts() });
      return;
    }
    try {
      const db = getDb();
      const products = await loadFeaturedProductsFromDb(db);
      res.json({ products });
    } catch {
      res.json({ products: FEATURED_PRODUCTS });
    }
  });

  app.put('/api/admin/featured-products/:id', adminLimiter, requireAdmin, async (req, res) => {
    const parsedId = idParamSchema.safeParse(req.params.id);
    if (!parsedId.success) {
      res.status(400).json({ error: 'Invalid product ID.' });
      return;
    }

    const parsedBody = updateFeaturedProductSchema.safeParse(req.body);
    if (!parsedBody.success) {
      res.status(400).json({
        error: parsedBody.error.issues[0]?.message || 'Invalid featured product payload.',
      });
      return;
    }

    if (isPreviewModeAllowed()) {
      const updated = updatePreviewFeaturedProduct(parsedId.data, parsedBody.data);
      if (!updated) {
        res.status(404).json({ error: 'Featured product not found.' });
        return;
      }
      logSecurityEvent('admin.featured_product_update', { productId: parsedId.data });
      res.json({ product: updated });
      return;
    }

    const db = requireDb(res);
    if (!db) return;

    try {
      const products = await loadFeaturedProductsFromDb(db);
      const idx = products.findIndex((p) => p.id === parsedId.data);
      if (idx === -1) {
        res.status(404).json({ error: 'Featured product not found.' });
        return;
      }

      const patch = parsedBody.data;
      const existing = products[idx];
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
      const updatedList = products.slice();
      updatedList[idx] = next;
      await saveFeaturedProductsToDb(db, updatedList);
      logSecurityEvent('admin.featured_product_update', { productId: parsedId.data });
      res.json({ product: next });
    } catch {
      res.status(500).json({ error: 'Unable to update featured product.' });
    }
  });

  // Contact & Sample Request Endpoints (Zod validated + Rate limited + Bot protected + Neon PostgreSQL persisted)
  async function handleInquirySubmission(req: express.Request, res: express.Response) {
    const parsed = contactInquirySchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Please check your inquiry details.',
      });
      return;
    }

    const botCheck = await verifyBotProtection({
      honeypot: parsed.data.website,
      formStartedAt: parsed.data._formStartedAt,
      captchaToken: parsed.data.captchaToken,
      remoteIp: req.ip,
    });
    if (!botCheck.ok) {
      res.status(400).json({ error: botCheck.reason || 'Verification failed.' });
      return;
    }

    const id = crypto.randomUUID();
    if (!isDbConfigured()) {
      if (process.env.NODE_ENV === 'production') {
        res.status(503).json({
          error:
            'Database is not configured. Set DATABASE_URL (Neon PostgreSQL) and run migrations.',
        });
        return;
      }
      res.json({ ok: true, id });
      return;
    }

    const db = getDb();
    try {
      const inquiryType = req.path.includes('sample-request') ? 'sample' : 'contact';
      await db.insert(contactInquiriesTable).values({
        id,
        firstName: parsed.data.firstName,
        lastName: parsed.data.lastName,
        email: parsed.data.email,
        contactNumber: parsed.data.contactNumber,
        country: parsed.data.country,
        message: parsed.data.message,
        inquiryType,
        interestedIn: parsed.data.interestedIn ?? null,
        status: 'new',
      });

      res.json({ ok: true, id });
    } catch {
      // Never leak DB errors to users
      res.status(500).json({ error: 'Unable to submit inquiry right now.' });
    }
  }

  app.post('/api/contact', contactLimiter, contactAccountLimiter, requireMutationOrigin, handleInquirySubmission);
  app.post('/api/sample-request', contactLimiter, contactAccountLimiter, requireMutationOrigin, handleInquirySubmission);

  // Customer Account Auth Endpoints (scrypt + HttpOnly session cookie + in-memory Bearer token)
  app.get('/api/auth/me', async (req, res) => {
    const resolved = await resolveAuthenticatedUser(req);
    if (!resolved) {
      res.json({ authenticated: false, user: null });
      return;
    }
    res.json({ authenticated: true, user: resolved.user });
  });

  app.post(
    '/api/auth/signup',
    userAuthLimiter,
    userAccountAuthLimiter,
    requireMutationOrigin,
    async (req, res) => {
      const parsed = userSignupSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error:
            parsed.error.issues[0]?.message || 'Please check your registration details.',
        });
        return;
      }

      const botCheck = await verifyBotProtection({
        captchaToken: parsed.data.captchaToken,
        remoteIp: req.ip,
      });
      if (!botCheck.ok) {
        res.status(400).json({ error: botCheck.reason || 'Verification failed.' });
        return;
      }

      const { fullName, email, phone, password } = parsed.data;
      const passwordHash = hashPassword(password);
      const userId = crypto.randomUUID();
      const rawToken = crypto.randomBytes(32).toString('base64url');
      const tokenHash = hashSessionToken(rawToken);
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      const standalone = process.env.STANDALONE_MODE === 'true';

      if (!isDbConfigured()) {
        if (process.env.NODE_ENV === 'production') {
          res.status(503).json({
            error:
              'Database is not configured. Set DATABASE_URL (Neon PostgreSQL) and run migrations.',
          });
          return;
        }

        if (previewUsersByEmail.has(email)) {
          logSecurityEvent('user.signup_duplicate', {
            emailHash: hashRateLimitKey(email),
          });
          res.status(400).json({
            error:
              'Unable to complete registration. Please check your details or sign in if you already have an account.',
          });
          return;
        }

        const createdUser: PreviewUserRecord = {
          id: userId,
          fullName,
          email,
          phone,
          passwordHash,
          createdAt: now.toISOString(),
        };
        previewUsersByEmail.set(email, createdUser);
        previewUsersById.set(userId, createdUser);
        previewSessionsByHash.set(tokenHash, {
          userId,
          expiresAt: expiresAt.getTime(),
        });

        setUserSessionCookie(req, res, rawToken);
        logSecurityEvent('user.signup_success', { userId });
        res.status(201).json({
          user: {
            id: createdUser.id,
            fullName: createdUser.fullName,
            email: createdUser.email,
            phone: createdUser.phone,
            createdAt: createdUser.createdAt,
          },
          ...(standalone ? {} : { token: rawToken }),
        });
        return;
      }

      const db = getDb();
      try {
        await db.transaction(async (tx) => {
          await tx.insert(usersTable).values({
            id: userId,
            fullName,
            email,
            phone,
            passwordHash,
            isPublished: true,
            lastLoginAt: now,
          });

          await tx.insert(userSessionsTable).values({
            id: crypto.randomUUID(),
            userId,
            tokenHash,
            expiresAt,
          });
        });

        setUserSessionCookie(req, res, rawToken);
        logSecurityEvent('user.signup_success', { userId });
        res.status(201).json({
          user: {
            id: userId,
            fullName,
            email,
            phone,
            createdAt: now.toISOString(),
          },
          ...(standalone ? {} : { token: rawToken }),
        });
      } catch (err) {
        if (getPgErrorCode(err) === '23505') {
          logSecurityEvent('user.signup_duplicate', {
            emailHash: hashRateLimitKey(email),
          });
          res.status(400).json({
            error:
              'Unable to complete registration. Please check your details or sign in if you already have an account.',
          });
          return;
        }
        res.status(500).json({ error: 'Unable to create account right now.' });
      }
    }
  );

  app.post(
    '/api/auth/login',
    userAuthLimiter,
    userAccountAuthLimiter,
    requireMutationOrigin,
    async (req, res) => {
      const parsed = userLoginSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({
          error: parsed.error.issues[0]?.message || 'Invalid email or password format.',
        });
        return;
      }

      const botCheck = await verifyBotProtection({
        captchaToken: parsed.data.captchaToken,
        remoteIp: req.ip,
      });
      if (!botCheck.ok) {
        res.status(400).json({ error: botCheck.reason || 'Verification failed.' });
        return;
      }

      const { email, password } = parsed.data;
      const rawToken = crypto.randomBytes(32).toString('base64url');
      const tokenHash = hashSessionToken(rawToken);
      const now = new Date();
      const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
      const standalone = process.env.STANDALONE_MODE === 'true';

      if (!isDbConfigured()) {
        if (process.env.NODE_ENV === 'production') {
          res.status(503).json({
            error:
              'Database is not configured. Set DATABASE_URL (Neon PostgreSQL) and run migrations.',
          });
          return;
        }

        const existing = previewUsersByEmail.get(email);
        if (!existing || !verifyPassword(password, existing.passwordHash)) {
          logSecurityEvent('user.login_failure', {
            emailHash: hashRateLimitKey(email),
          });
          res.status(401).json({ error: 'Invalid email or password.' });
          return;
        }

        previewSessionsByHash.set(tokenHash, {
          userId: existing.id,
          expiresAt: expiresAt.getTime(),
        });
        setUserSessionCookie(req, res, rawToken);
        logSecurityEvent('user.login_success', { userId: existing.id });
        res.json({
          user: {
            id: existing.id,
            fullName: existing.fullName,
            email: existing.email,
            phone: existing.phone,
            createdAt: existing.createdAt,
          },
          ...(standalone ? {} : { token: rawToken }),
        });
        return;
      }

      const db = getDb();
      try {
        const [userRow] = await db
          .select()
          .from(usersTable)
          .where(
            and(
              eq(usersTable.email, email),
              eq(usersTable.isPublished, true),
              isNull(usersTable.deletedAt)
            )
          )
          .limit(1);

        if (!userRow || !verifyPassword(password, userRow.passwordHash)) {
          logSecurityEvent('user.login_failure', {
            emailHash: hashRateLimitKey(email),
          });
          res.status(401).json({ error: 'Invalid email or password.' });
          return;
        }

        await db.transaction(async (tx) => {
          await tx
            .update(usersTable)
            .set({ lastLoginAt: now })
            .where(eq(usersTable.id, userRow.id));

          await tx.insert(userSessionsTable).values({
            id: crypto.randomUUID(),
            userId: userRow.id,
            tokenHash,
            expiresAt,
          });
        });

        setUserSessionCookie(req, res, rawToken);
        logSecurityEvent('user.login_success', { userId: userRow.id });
        res.json({
          user: {
            id: userRow.id,
            fullName: userRow.fullName,
            email: userRow.email,
            phone: userRow.phone,
            createdAt: userRow.createdAt.toISOString(),
          },
          ...(standalone ? {} : { token: rawToken }),
        });
      } catch {
        res.status(500).json({ error: 'Unable to sign in right now.' });
      }
    }
  );

  app.post('/api/auth/logout', async (req, res) => {
    const extracted = extractUserToken(req);
    if (extracted && extracted.source === 'cookie' && !verifyMutationOrigin(req)) {
      res.status(403).json({ error: 'Invalid request origin.' });
      return;
    }

    if (extracted) {
      const tokenHash = hashSessionToken(extracted.token);
      if (!isDbConfigured()) {
        previewSessionsByHash.delete(tokenHash);
      } else {
        try {
          const db = getDb();
          await db
            .update(userSessionsTable)
            .set({ deletedAt: new Date() })
            .where(eq(userSessionsTable.tokenHash, tokenHash));
        } catch {
          // Clear cookie regardless so client session terminates cleanly
        }
      }
      logSecurityEvent('user.logout');
    }

    clearUserSessionCookie(req, res);
    res.json({ ok: true });
  });

  // Explicit API 404 & Safe Global Error Handler (never exposes stack traces or DB internals)
  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint not found.' });
  });

  app.use(
    (
      err: unknown,
      _req: express.Request,
      res: express.Response,
      _next: express.NextFunction
    ) => {
      const status =
        typeof err === 'object' && err !== null && 'status' in err
          ? (err as { status?: number }).status
          : undefined;
      if (status === 413) {
        res.status(413).json({ error: 'Request payload is too large.' });
        return;
      }
      if (err instanceof SyntaxError && status === 400) {
        res.status(400).json({ error: 'Malformed JSON payload.' });
        return;
      }
      console.error('Unhandled server error');
      res.status(500).json({ error: 'An unexpected server error occurred.' });
    }
  );

  // 5. Vite middleware (dev) or static dist serving (prod)
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { dotfiles: 'ignore', index: false }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const server = app.listen(PORT, '0.0.0.0', () => {
    console.log(`Samar Tex server running at http://localhost:${PORT}`);
  });
  server.requestTimeout = 30_000;
  server.headersTimeout = 15_000;
}

startServer().catch(() => {
  console.error('Server failed to start.');
  process.exit(1);
});
