import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import { getPool, closeDb, isDbConfigured } from '../src/db/index';

const migrationUrl = process.env.MIGRATION_DATABASE_URL?.trim();
if (migrationUrl) {
  process.env.DATABASE_URL = migrationUrl;
  console.log('Using MIGRATION_DATABASE_URL for migrations.');
}

async function runMigrations() {
  if (!isDbConfigured()) {
    console.error(
      'Missing or invalid DATABASE_URL/MIGRATION_DATABASE_URL in environment. Set MIGRATION_DATABASE_URL to an owner connection before running migrations.'
    );
    process.exit(1);
  }

  const migrationsDir = path.resolve(process.cwd(), 'drizzle');
  if (!fs.existsSync(migrationsDir)) {
    console.error('Migrations directory not found:', migrationsDir);
    process.exit(1);
  }

  const sqlFiles = fs
    .readdirSync(migrationsDir)
    .filter((f) => f.endsWith('.sql'))
    .sort();

  if (sqlFiles.length === 0) {
    console.log('No SQL migration files found.');
    return;
  }

  const pool = getPool();
  const client = await pool.connect();

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS _migrations (
        filename VARCHAR(255) PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
      ALTER TABLE _migrations ENABLE ROW LEVEL SECURITY;
    `);

    const appliedResult = await client.query<{ filename: string }>(
      'SELECT filename FROM _migrations'
    );
    const appliedSet = new Set(appliedResult.rows.map((r) => String(r.filename)));

    for (const file of sqlFiles) {
      if (appliedSet.has(file)) {
        console.log(`Skipping already applied migration: ${file}`);
        continue;
      }

      const filePath = path.resolve(migrationsDir, file);
      const sqlContent = fs.readFileSync(filePath, 'utf8');
      console.log(`Applying Neon PostgreSQL migration: ${file}...`);

      await client.query('BEGIN');
      try {
        await client.query(sqlContent);
        await client.query('INSERT INTO _migrations (filename) VALUES ($1)', [file]);
        await client.query('COMMIT');
        console.log(`Applied migration: ${file}`);
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }
    }

    console.log('Neon PostgreSQL migrations up to date.');
  } finally {
    client.release();
    await closeDb();
  }
}

runMigrations().catch((err) => {
  console.error('Migration failed:', err instanceof Error ? err.message : 'Unknown error');
  process.exit(1);
});
