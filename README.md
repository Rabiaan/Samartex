# Samar Tex — Fabric Catalog Base

Catalog-driven interior fabric and furniture showcase for **Samar Tex**, built with React, TypeScript, Tailwind CSS, Express, and Supabase (PostgreSQL + Storage + Auth).

## Folder Structure

```text
├── server.ts                          # Express server (WebP media, /sitemap.xml, API, Vite SSR/SPA)
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql     # Postgres tables, indexes, RLS policies, and Storage bucket
├── scripts/
│   ├── seed-data.ts                   # Seed dataset (4 categories, 3 catalogs, 8 colors each, 3 designs each)
│   ├── seed.ts                        # Pushes seed dataset into Supabase Postgres
│   └── bulk-import.ts                 # Converts {catalog}_{color}_{design}.jpg to WebP, uploads & upserts rows
└── src/
    ├── types/catalog.ts               # Shared TypeScript interfaces
    ├── lib/
    │   ├── supabase.ts                # Supabase client initialization
    │   ├── catalogApi.ts              # Unified data fetching (Supabase or local API fallback)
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
   - `NEXT_PUBLIC_SUPABASE_URL`: Your Supabase project URL.
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`: Your Supabase anon public key.
   - `SUPABASE_SERVICE_ROLE_KEY`: Server-only service role key (used by `seed.ts` and `bulk-import.ts`).
   - `ADMIN_PASSCODE`: Optional passcode for local preview `/admin` access when Supabase Auth is not yet connected.

3. **Run the Supabase SQL migration**
   Execute `supabase/migrations/001_initial_schema.sql` in the Supabase SQL Editor to create the `categories`, `catalogs`, `colors`, and `designs` tables, indexes, RLS rules, and the `catalog-media` storage bucket.

4. **Seed initial catalog data**
   ```bash
   npm run seed
   ```

5. **Run the development server**
   ```bash
   npm run dev
   ```

## Bulk Image Import

Place fabric photos in a folder using the naming convention `{catalog}_{color}_{design}.jpg` (for example `velvet_navy_02.jpg`), then run:

```bash
npm run bulk-import -- ./path/to/images --category=furnishing-fabrics
```

The script automatically generates `400x400` WebP thumbnails and `1400px` WebP full-size images, uploads them to Supabase Storage (`catalog-media`), and upserts the `catalogs`, `colors`, and `designs` rows.
