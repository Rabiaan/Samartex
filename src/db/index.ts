import { Pool, PoolConfig } from 'pg';
import { drizzle, NodePgDatabase } from 'drizzle-orm/node-postgres';
import * as schema from './schema';

export type AppDb = NodePgDatabase<typeof schema>;

declare global {
  var _neonPgPool: Pool | undefined;
  var _neonAppDb: AppDb | undefined;
}

export interface NeonDbConfig {
  connectionString: string;
  max: number;
  ssl: false | { rejectUnauthorized: boolean };
}

function parseDatabaseUrl(raw: string): URL | null {
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'postgres:' && parsed.protocol !== 'postgresql:') {
      return null;
    }
    if (!parsed.hostname) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function getDatabaseConfig(): NeonDbConfig | null {
  const raw = (process.env.DATABASE_URL || '').trim();
  if (!raw) return null;

  const parsed = parseDatabaseUrl(raw);
  if (!parsed) return null;

  const limitRaw = Number(process.env.PG_POOL_MAX || 10);
  const max = Number.isFinite(limitRaw) && limitRaw >= 1 && limitRaw <= 50 ? limitRaw : 10;

  const hostname = parsed.hostname.toLowerCase();
  const sslMode = (parsed.searchParams.get('sslmode') || '').toLowerCase();
  const isLocal =
    hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '::1';

  const disableSsl = sslMode === 'disable' || (isLocal && sslMode !== 'require');
  const rejectUnauthorized = process.env.PG_SSL_REJECT_UNAUTHORIZED !== 'false';

  return {
    connectionString: raw,
    max,
    ssl: disableSsl ? false : { rejectUnauthorized },
  };
}

export function isDbConfigured(): boolean {
  return getDatabaseConfig() !== null;
}

export function getPool(): Pool {
  if (globalThis._neonPgPool) return globalThis._neonPgPool;

  const cfg = getDatabaseConfig();
  if (!cfg) {
    throw new Error(
      'Neon PostgreSQL is not configured. Set DATABASE_URL (postgresql://...?sslmode=require).'
    );
  }

  const poolConfig: PoolConfig = {
    connectionString: cfg.connectionString,
    max: cfg.max,
    idleTimeoutMillis: 20_000,
    connectionTimeoutMillis: 15_000,
    ssl: cfg.ssl,
  };

  const pool = new Pool(poolConfig);
  pool.on('error', () => {
    // Prevent idle Neon scale-to-zero disconnects from crashing the Node process
    console.error('Unexpected error on idle Neon PostgreSQL pool client.');
  });

  globalThis._neonPgPool = pool;
  return pool;
}

export function getDb(): AppDb {
  if (globalThis._neonAppDb) return globalThis._neonAppDb;
  globalThis._neonAppDb = drizzle(getPool(), { schema });
  return globalThis._neonAppDb;
}

export async function closeDb(): Promise<void> {
  if (globalThis._neonPgPool) {
    await globalThis._neonPgPool.end();
    globalThis._neonPgPool = undefined;
    globalThis._neonAppDb = undefined;
  }
}
