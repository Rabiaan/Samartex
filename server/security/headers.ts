import type express from 'express';

export const ADMIN_COOKIE_NAME = 'st_admin_session';
export const USER_COOKIE_NAME = 'st_user_session';

export function buildContentSecurityPolicy(isProd: boolean): string {
  const scriptSrc = isProd
    ? "script-src 'self' https://challenges.cloudflare.com https://js.hcaptcha.com"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://challenges.cloudflare.com https://js.hcaptcha.com";

  const standalone = process.env.STANDALONE_MODE === 'true';
  const frameAncestors = standalone
    ? "frame-ancestors 'none'"
    : "frame-ancestors 'self' https://aistudio.google.com https://*.google.com https://*.googleusercontent.com";

  const connectSrc = isProd
    ? "connect-src 'self' https://challenges.cloudflare.com https://api.hcaptcha.com"
    : "connect-src 'self' ws: wss: https://challenges.cloudflare.com https://api.hcaptcha.com";

  const directives = [
    "default-src 'self'",
    scriptSrc,
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com https://use.typekit.net",
    "font-src 'self' https://fonts.gstatic.com https://use.typekit.net https://p.typekit.net data:",
    "img-src 'self' data: blob:",
    connectSrc,
    "frame-src https://challenges.cloudflare.com https://newassets.hcaptcha.com",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    frameAncestors,
  ];

  if (isProd) {
    directives.push('upgrade-insecure-requests');
  }

  return directives.join('; ');
}

export function securityHeadersMiddleware(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const isProd = process.env.NODE_ENV === 'production';
  const isHttps =
    req.secure ||
    req.get('x-forwarded-proto') === 'https' ||
    isProd;

  res.setHeader('Content-Security-Policy', buildContentSecurityPolicy(isProd));
  if (isHttps) {
    res.setHeader('Strict-Transport-Security', 'max-age=63072000; includeSubDomains; preload');
  }
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=(), usb=(), magnetometer=(), gyroscope=(), accelerometer=()'
  );

  if (process.env.STANDALONE_MODE === 'true') {
    res.setHeader('X-Frame-Options', 'DENY');
  } else {
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  }

  if (req.path.startsWith('/api/admin') || req.path.startsWith('/api/auth')) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private');
    res.setHeader('Pragma', 'no-cache');
  }

  next();
}

export function getAllowedOrigins(req: express.Request): Set<string> {
  const origins = new Set<string>();
  const isProd = process.env.NODE_ENV === 'production';

  const addOrigin = (raw: string | undefined) => {
    if (!raw) return;
    try {
      const parsed = new URL(raw.trim());
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        origins.add(parsed.origin);
      }
    } catch {
      // Ignore malformed origin values
    }
  };

  addOrigin(process.env.APP_URL);
  for (const extra of (process.env.ALLOWED_ORIGINS || '').split(',')) {
    addOrigin(extra);
  }

  if (!isProd) {
    const forwardedHost = req.get('x-forwarded-host');
    const host = forwardedHost || req.get('host');
    if (host) {
      origins.add(`https://${host}`);
      origins.add(`http://${host}`);
    }
    origins.add('http://localhost:3000');
    origins.add('http://127.0.0.1:3000');
  }

  return origins;
}

export function strictApiCorsMiddleware(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction
) {
  const origin = req.get('origin');
  const allowedOrigins = getAllowedOrigins(req);

  if (origin) {
    if (!allowedOrigins.has(origin)) {
      res.status(403).json({ error: 'Cross-origin request blocked.' });
      return;
    }
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader(
      'Access-Control-Allow-Methods',
      'GET, POST, PUT, DELETE, OPTIONS'
    );
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-Requested-With'
    );
  }

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  next();
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    const val = part.slice(eq + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(val);
    } catch {
      result[key] = '';
    }
  }
  return result;
}

function isHttpsRequest(req: express.Request): boolean {
  return (
    req.secure ||
    req.get('x-forwarded-proto') === 'https' ||
    process.env.NODE_ENV === 'production'
  );
}

function buildSessionCookie(
  req: express.Request,
  name: string,
  token: string,
  maxAgeSeconds: number,
  path: string,
  sameSite: 'Strict' | 'Lax'
): string {
  const parts = [
    `${name}=${encodeURIComponent(token)}`,
    `Path=${path}`,
    'HttpOnly',
    `Max-Age=${maxAgeSeconds}`,
    `SameSite=${sameSite}`,
    'Priority=High',
  ];
  if (isHttpsRequest(req)) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

function buildExpiredSessionCookie(
  req: express.Request,
  name: string,
  path: string,
  sameSite: 'Strict' | 'Lax'
): string {
  const parts = [
    `${name}=`,
    `Path=${path}`,
    'HttpOnly',
    'Max-Age=0',
    `SameSite=${sameSite}`,
  ];
  if (isHttpsRequest(req)) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function setAdminSessionCookie(
  req: express.Request,
  res: express.Response,
  token: string
) {
  res.setHeader(
    'Set-Cookie',
    buildSessionCookie(req, ADMIN_COOKIE_NAME, token, 8 * 60 * 60, '/api/admin', 'Strict')
  );
}

export function clearAdminSessionCookie(req: express.Request, res: express.Response) {
  res.setHeader(
    'Set-Cookie',
    buildExpiredSessionCookie(req, ADMIN_COOKIE_NAME, '/api/admin', 'Strict')
  );
}

export function setUserSessionCookie(
  req: express.Request,
  res: express.Response,
  token: string
) {
  res.setHeader(
    'Set-Cookie',
    buildSessionCookie(req, USER_COOKIE_NAME, token, 7 * 24 * 60 * 60, '/api', 'Lax')
  );
}

export function clearUserSessionCookie(req: express.Request, res: express.Response) {
  res.setHeader(
    'Set-Cookie',
    buildExpiredSessionCookie(req, USER_COOKIE_NAME, '/api', 'Lax')
  );
}
