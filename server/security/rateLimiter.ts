import crypto from 'crypto';
import type express from 'express';

export interface RateLimitOptions {
  name: string;
  max: number;
  windowMs: number;
  keyFn?: (req: express.Request) => string | null;
}

interface BucketEntry {
  timestamps: number[];
}

const memoryBuckets = new Map<string, BucketEntry>();
let warnedAboutMemoryFallback = false;

function ensureDistributedLimiterWarning() {
  if (warnedAboutMemoryFallback) return;
  if (process.env.NODE_ENV !== 'production') return;
  if (process.env.UPSTASH_REDIS_REST_URL?.trim() && process.env.UPSTASH_REDIS_REST_TOKEN?.trim()) {
    return;
  }
  warnedAboutMemoryFallback = true;
  console.warn(
    'SECURITY WARNING: Upstash Redis is not configured; rate limits are per-process only.'
  );
}

// Periodic cleanup so long-lived Node processes never accumulate stale keys
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of memoryBuckets.entries()) {
    if (
      entry.timestamps.length === 0 ||
      now - entry.timestamps[entry.timestamps.length - 1] > 3_600_000
    ) {
      memoryBuckets.delete(key);
    }
  }
}, 300_000).unref();

export function hashRateLimitKey(raw: string): string {
  return crypto.createHash('sha256').update(raw).digest('hex').slice(0, 16);
}

function getClientIp(req: express.Request): string {
  const ip = req.ip || req.socket.remoteAddress || 'unknown';
  return hashRateLimitKey(ip);
}

async function checkUpstashSlidingWindow(
  key: string,
  max: number,
  windowMs: number
): Promise<{ allowed: boolean; remaining: number; resetSec: number } | null> {
  const restUrl = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const restToken = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!restUrl || !restToken) return null;

  try {
    const windowSec = Math.max(1, Math.ceil(windowMs / 1000));
    const pipeline = [
      ['INCR', key],
      ['EXPIRE', key, String(windowSec), 'NX'],
      ['TTL', key],
    ];
    const resp = await fetch(`${restUrl.replace(/\/$/, '')}/pipeline`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${restToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(pipeline),
    });
    if (!resp.ok) return null;
    const results = (await resp.json()) as { result?: number }[];
    const count = Number(results?.[0]?.result ?? 1);
    const ttl = Math.max(1, Number(results?.[2]?.result ?? windowSec));
    return {
      allowed: count <= max,
      remaining: Math.max(0, max - count),
      resetSec: ttl,
    };
  } catch {
    return null;
  }
}

export function createRateLimiter(options: RateLimitOptions) {
  ensureDistributedLimiterWarning();

  return async (
    req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    const derivedKey = options.keyFn ? options.keyFn(req) : getClientIp(req);
    if (!derivedKey) {
      next();
      return;
    }

    const key = `rl:${options.name}:${derivedKey}`;

    const distributed = await checkUpstashSlidingWindow(
      key,
      options.max,
      options.windowMs
    );

    let allowed = true;
    let remaining = options.max;
    let retryAfterSec = Math.ceil(options.windowMs / 1000);

    if (distributed) {
      allowed = distributed.allowed;
      remaining = distributed.remaining;
      retryAfterSec = distributed.resetSec;
    } else {
      const now = Date.now();
      const cutoff = now - options.windowMs;
      const entry = memoryBuckets.get(key) || { timestamps: [] };
      entry.timestamps = entry.timestamps.filter((ts) => ts > cutoff);

      if (entry.timestamps.length >= options.max) {
        allowed = false;
        remaining = 0;
        const oldest = entry.timestamps[0] ?? now;
        retryAfterSec = Math.max(1, Math.ceil((oldest + options.windowMs - now) / 1000));
      } else {
        entry.timestamps.push(now);
        memoryBuckets.set(key, entry);
        remaining = Math.max(0, options.max - entry.timestamps.length);
      }
    }

    res.setHeader('X-RateLimit-Limit', String(options.max));
    res.setHeader('X-RateLimit-Remaining', String(remaining));

    if (!allowed) {
      res.setHeader('Retry-After', String(retryAfterSec));
      console.warn(
        JSON.stringify({
          event: 'security.rate_limit_hit',
          limiter: options.name,
          keyHash: derivedKey,
          ts: new Date().toISOString(),
        })
      );
      res.status(429).json({
        error: 'Too many requests. Please wait a moment before trying again.',
      });
      return;
    }

    next();
  };
}
