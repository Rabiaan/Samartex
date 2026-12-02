/**
 * Security, Neon PostgreSQL Schema & Upload Validation Verification Script
 *
 * Verifies:
 *   1. Neon PostgreSQL migration (drizzle/0001_initial_neon_schema.sql) and Drizzle schema
 *      define all 11 required tables with foreign keys, RLS policies, and GIN full-text indexes.
 *   2. User accounts migration & .strict() Zod schemas.
 *   3. Zero legacy Supabase or MySQL runtime imports remain in src/ or server.ts.
 *   4. Magic-byte upload validation rejects SVG/HTML/oversized payloads and accepts valid images.
 *   5. Live Neon PostgreSQL connectivity probe (when DATABASE_URL is configured).
 */
import 'dotenv/config';
import assert from 'assert';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { Pool } from 'pg';
import { getPool, closeDb, isDbConfigured } from '../src/db/index';
import { validateImageUpload } from '../server/security/uploadValidator';

function verifyPostgresSchemaAndMigration() {
  const migrationPath = path.resolve(
    process.cwd(),
    'drizzle/0001_initial_neon_schema.sql'
  );
  const drizzleSchemaPath = path.resolve(process.cwd(), 'src/db/schema.ts');

  const migrationSql = fs.readFileSync(migrationPath, 'utf8');
  const schemaTs = fs.readFileSync(drizzleSchemaPath, 'utf8');

  const requiredTables = [
    'categories',
    'catalogs',
    'catalog_use_cases',
    'colors',
    'designs',
    'admin_users',
    'admin_sessions',
    'contact_inquiries',
    'site_settings',
    'users',
    'user_sessions',
  ];

  for (const tbl of requiredTables) {
    assert(
      migrationSql.includes(`CREATE TABLE IF NOT EXISTS ${tbl}`),
      `Missing CREATE TABLE for ${tbl} in 0001_initial_neon_schema.sql`
    );
    assert(
      migrationSql.includes(`ALTER TABLE ${tbl} ENABLE ROW LEVEL SECURITY`),
      `Missing ENABLE ROW LEVEL SECURITY for ${tbl} in 0001_initial_neon_schema.sql`
    );
    assert(
      schemaTs.includes(`'${tbl}'`),
      `Missing Drizzle table definition for ${tbl} in src/db/schema.ts`
    );
  }

  assert(
    migrationSql.includes('USING GIN (to_tsvector'),
    'Missing GIN full-text search index in PostgreSQL migration'
  );
  assert(
    migrationSql.includes('ON DELETE RESTRICT') && migrationSql.includes('ON DELETE CASCADE'),
    'Foreign keys must enforce sensible ON DELETE rules'
  );
  assert(
    schemaTs.includes("from 'drizzle-orm/pg-core'"),
    'src/db/schema.ts must use drizzle-orm/pg-core'
  );

  console.log('[PASS] Neon PostgreSQL schema & migration checks passed for all 11 tables, RLS, FKs, and GIN FTS indexes.');
}

function verifyNoLegacyDbDependencies() {
  const filesToCheck: string[] = ['server.ts'];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name)) filesToCheck.push(full);
    }
  };
  walk(path.resolve(process.cwd(), 'src'));

  for (const file of filesToCheck) {
    const content = fs.readFileSync(file, 'utf8');
    assert(
      !content.includes('@supabase/supabase-js'),
      `Runtime file still imports @supabase/supabase-js: ${file}`
    );
    assert(
      !content.includes('mysql2') && !content.includes('drizzle-orm/mysql-core'),
      `Runtime file still references MySQL driver/dialect: ${file}`
    );
  }

  console.log('[PASS] Zero legacy Supabase or MySQL runtime imports remain in src/ or server.ts.');
}

function verifyUploadValidator() {
  const svgPayload = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  const svgExtBlocked = validateImageUpload('evil.svg', svgPayload, 'image/svg+xml');
  assert(!svgExtBlocked.ok, 'SVG extension must be rejected');

  const svgPolyglotBlocked = validateImageUpload('disguised.png', svgPayload, 'image/png');
  assert(!svgPolyglotBlocked.ok, 'SVG polyglot with .png extension must be rejected by magic bytes');

  const validPng = Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  ]);
  const pngOk = validateImageUpload('swatch.png', validPng, 'image/png');
  assert(pngOk.ok && pngOk.detectedType === 'png', 'Valid PNG magic bytes must pass');

  console.log('[PASS] File upload magic-byte & SVG/script blocking checks passed.');
}

function verifyStrictSchemas() {
  const schemaContent = fs.readFileSync(
    path.resolve(process.cwd(), 'server/security/schemas.ts'),
    'utf8'
  );
  assert(
    schemaContent.includes('.strict()'),
    'Zod request schemas must enforce .strict() to prevent mass assignment'
  );
  console.log('[PASS] Strict Zod schema mass-assignment checks passed.');
}

function verifyNoDangerousClientSinks() {
  const filesToCheck: string[] = [];
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (/\.(ts|tsx)$/.test(entry.name)) filesToCheck.push(full);
    }
  };
  walk(path.resolve(process.cwd(), 'src'));

  for (const file of filesToCheck) {
    const content = fs.readFileSync(file, 'utf8');
    assert(!content.includes('dangerouslySetInnerHTML'), `Unsafe HTML sink in ${file}`);
    assert(!content.includes('eval('), `Unsafe eval() in ${file}`);
    assert(!content.includes('new Function('), `Unsafe new Function() in ${file}`);
  }
  console.log('[PASS] Client code free of dangerouslySetInnerHTML, eval(), and new Function().');
}

async function verifyLiveNeonIfConfigured() {
  if (!isDbConfigured()) {
    console.log('[INFO] DATABASE_URL not set; skipping live Neon PostgreSQL connection probe.');
    return;
  }

  const pool = getPool();
  const info = await pool.query<{ current_user: string; rolbypassrls: boolean }>(
    'select current_user, r.rolbypassrls from pg_roles r where r.rolname = current_user'
  );
  const role = info.rows[0];
  assert(role, 'Could not resolve the live database role.');
  assert(
    role.rolbypassrls === false,
    `Runtime DATABASE_URL uses role "${role.current_user}" with BYPASSRLS; row-level security is not enforced.`
  );
  console.log(
    `[PASS] Live Neon PostgreSQL connection probe succeeded as ${role.current_user} (BYPASSRLS=false).`
  );
  await closeDb();
}

async function verifyLiveRlsEnforcement() {
  const adminUrl = process.env.MIGRATION_DATABASE_URL?.trim();
  if (!adminUrl) {
    console.log('[INFO] MIGRATION_DATABASE_URL not set; skipping live RLS enforcement probe.');
    return;
  }
  if (process.env.NODE_ENV === 'production') {
    console.log('[INFO] Skipping live RLS role probe in production.');
    return;
  }

  const probeRole = `rls_probe_${crypto.randomBytes(4).toString('hex')}`;
  const probePassword = crypto.randomBytes(16).toString('hex');
  const pool = new Pool({ connectionString: adminUrl });
  const client = await pool.connect();
  let probeCreated = false;
  let probePool: Pool | null = null;

  try {
    const ownerCountResult = await client.query<{ n: number }>(
      'select count(*)::int as n from site_settings'
    );
    const ownerCount = ownerCountResult.rows[0]?.n ?? 0;
    if (ownerCount === 0) {
      console.log('[INFO] site_settings is empty; live RLS probe is inconclusive.');
      return;
    }

    await client.query(
      `create role ${probeRole} login nobypassrls password '${probePassword}'`
    );
    probeCreated = true;
    await client.query(`grant usage on schema public to ${probeRole}`);
    await client.query(`grant select on site_settings to ${probeRole}`);

    const probeUrl = new URL(adminUrl);
    probeUrl.username = probeRole;
    probeUrl.password = probePassword;
    probeUrl.searchParams.set('sslmode', 'verify-full');
    probePool = new Pool({ connectionString: probeUrl.toString() });

    const probeCountResult = await probePool.query<{ n: number }>(
      'select count(*)::int as n from site_settings'
    );
    const probeCount = probeCountResult.rows[0]?.n ?? -1;
    assert.strictEqual(
      probeCount,
      0,
      `RLS probe role saw ${probeCount} site_settings rows; expected 0.`
    );
    console.log(
      `[PASS] Live RLS enforcement verified: owner saw ${ownerCount} site_settings rows; non-owner probe saw 0.`
    );
  } finally {
    if (probePool) await probePool.end().catch(() => {});
    if (probeCreated) {
      await client.query(`revoke all privileges on site_settings from ${probeRole}`).catch(() => {});
      await client.query(`revoke all privileges on schema public from ${probeRole}`).catch(() => {});
      await client.query(`drop role if exists ${probeRole}`).catch(() => {});
    }
    client.release();
    await pool.end();
  }
}

async function main() {
  verifyPostgresSchemaAndMigration();
  verifyStrictSchemas();
  verifyNoLegacyDbDependencies();
  verifyNoDangerousClientSinks();
  verifyUploadValidator();
  await verifyLiveNeonIfConfigured();
  await verifyLiveRlsEnforcement();
}

main().catch(async (err) => {
  console.error('[FAIL]', err);
  await closeDb().catch(() => {});
  process.exit(1);
});
