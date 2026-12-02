# Samar Tex — Fabric Catalog Base

Catalog-driven interior fabric and furniture showcase for **Samar Tex**, built with React, TypeScript, Tailwind CSS, Express, **Neon PostgreSQL + Drizzle ORM**.

## Folder Structure

```text
├── server.ts                          # Express server (WebP media, /sitemap.xml, API, Vite SSR/SPA)
├── drizzle/
│   ├── 0001_initial_neon_schema.sql   # Postgres tables, indexes, RLS policies
│   └── schema.ts                      # Drizzle schema definitions
├── scripts/
│   ├── seed-data.ts                   # Seed dataset (4 categories, 3 catalogs, 8 colors each, 3 designs each)
│   ├── seed.ts                        # Pushes seed dataset into Neon Postgres
│   ├── create-admin.ts                # Creates admin user with TOTP
│   ├── migrate.ts                     # Runs Drizzle migrations
│   └── bulk-import.ts                 # Converts images to WebP, uploads & upserts rows
└── src/
    ├── types/catalog.ts               # Shared TypeScript interfaces
    ├── db/
    │   ├── index.ts                   # Neon PostgreSQL connection pool + Drizzle client
    │   └── schema.ts                  # Drizzle schema definitions
    ├── lib/
    │   ├── catalogApi.ts              # Unified data fetching (Neon via Express /api/catalog/* or local fallback)
    │   ├── whatsapp.ts                # wa.me message builders (Order, Sample, Favorites)
    │   └── favorites.ts               # localStorage favorites store & hook
    ├── components/                    # Shared UI (Header, Footer, Breadcrumbs, Lightbox, Drawers)
    └── pages/                         # Homepage + /catalogs, /catalogs/:category, /catalogs/:category/:catalog, /catalogs/home-decor, /admin
```

## Setup Steps

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Configure environment variables** (copy `.env.example` to `.env`):
   - `NEXT_PUBLIC_WHATSAPP_NUMBER`: WhatsApp number with country code (e.g. `923218748873`).
   - `DATABASE_URL`: Neon PostgreSQL connection string (`postgresql://user:pass@host/db?sslmode=require`).
   - `ADMIN_PASSCODE`: Optional passcode for local preview `/admin` access.
   - `ADMIN_TOTP_SECRET`: TOTP secret for admin 2FA (base32, e.g. `JD6FDR3XZ4TTRHKYSTOAL67T6GH4TCQN`).

3. **Run the Neon PostgreSQL migrations**
   ```bash
   npm run migrate
   ```

4. **Seed initial catalog data**
   ```bash
   npm run seed
   ```

5. **Create admin user**
   ```bash
   npm run create-admin
   ```

6. **Run the development server**
   ```bash
   npm run dev
   ```

## Bulk Image Import

Place fabric photos in a folder using the naming convention `{catalog}_{color}_{design}.jpg` (for example `velvet_navy_02.jpg`), then run:

```bash
npm run bulk-import -- ./path/to/images --category=furnishing-fabrics
```

The script automatically generates `400x400` WebP thumbnails and `1400px` WebP full-size images, and upserts the `catalogs`, `colors`, and `designs` rows in Neon PostgreSQL.