-- Samar Tex Catalog Base Schema (Hardened RLS & Role-Based Admin Access)
-- Enables UUID generation
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Categories
CREATE TABLE IF NOT EXISTS public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  cover_image text NOT NULL DEFAULT '',
  is_active boolean NOT NULL DEFAULT true,
  is_coming_soon boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_categories_slug ON public.categories (slug);
CREATE INDEX IF NOT EXISTS idx_categories_sort ON public.categories (sort_order);

-- 2. Catalogs
CREATE TABLE IF NOT EXISTS public.catalogs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text NOT NULL DEFAULT '',
  fabric_type text NOT NULL DEFAULT '',
  composition text NOT NULL DEFAULT '',
  width text NOT NULL DEFAULT '',
  use_cases text[] NOT NULL DEFAULT '{}',
  cover_image text NOT NULL DEFAULT '',
  is_featured boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_catalogs_slug ON public.catalogs (slug);
CREATE INDEX IF NOT EXISTS idx_catalogs_category_id ON public.catalogs (category_id);
CREATE INDEX IF NOT EXISTS idx_catalogs_use_cases ON public.catalogs USING GIN (use_cases);
CREATE INDEX IF NOT EXISTS idx_catalogs_sort ON public.catalogs (sort_order);

-- 3. Colors
CREATE TABLE IF NOT EXISTS public.colors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  catalog_id uuid NOT NULL REFERENCES public.catalogs(id) ON DELETE CASCADE,
  name text NOT NULL,
  color_family text NOT NULL,
  hex text,
  swatch_image text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (catalog_id, name)
);

CREATE INDEX IF NOT EXISTS idx_colors_catalog_id ON public.colors (catalog_id);
CREATE INDEX IF NOT EXISTS idx_colors_family ON public.colors (color_family);
CREATE INDEX IF NOT EXISTS idx_colors_sort ON public.colors (sort_order);

-- 4. Designs (3 per color)
CREATE TABLE IF NOT EXISTS public.designs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  color_id uuid NOT NULL REFERENCES public.colors(id) ON DELETE CASCADE,
  design_number integer NOT NULL CHECK (design_number BETWEEN 1 AND 3),
  design_code text NOT NULL UNIQUE,
  image_url text NOT NULL DEFAULT '',
  thumbnail_url text NOT NULL DEFAULT '',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (color_id, design_number)
);

CREATE INDEX IF NOT EXISTS idx_designs_color_id ON public.designs (color_id);
CREATE INDEX IF NOT EXISTS idx_designs_code ON public.designs (design_code);
CREATE INDEX IF NOT EXISTS idx_designs_sort ON public.designs (sort_order);

-- 5. Admin Roles Table (managed exclusively via service_role / SQL Console)
CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 6. Contact Inquiries Table (admin-only reads)
CREATE TABLE IF NOT EXISTS public.contact_inquiries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  first_name text NOT NULL,
  last_name text NOT NULL DEFAULT '',
  email text NOT NULL,
  contact_number text NOT NULL DEFAULT '',
  country text NOT NULL DEFAULT '',
  message text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Helper: strict admin verification via role table OR signed JWT app_metadata.role
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (
    COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'admin'
    OR EXISTS (
      SELECT 1
      FROM public.user_roles ur
      WHERE ur.user_id = auth.uid()
        AND ur.role = 'admin'
    )
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated;

-- Enable Row Level Security (RLS) on every table
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalogs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.colors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.designs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_inquiries ENABLE ROW LEVEL SECURITY;

-- Public Read Policies (SELECT only, scoped to active categories)
CREATE POLICY "Public read active categories"
  ON public.categories FOR SELECT
  TO anon, authenticated
  USING (is_active = true OR public.is_admin());

CREATE POLICY "Public read catalogs"
  ON public.catalogs FOR SELECT
  TO anon, authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.categories c
      WHERE c.id = category_id AND c.is_active = true
    )
  );

CREATE POLICY "Public read colors"
  ON public.colors FOR SELECT
  TO anon, authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.catalogs cat
      JOIN public.categories c ON c.id = cat.category_id
      WHERE cat.id = catalog_id AND c.is_active = true AND c.is_coming_soon = false
    )
  );

CREATE POLICY "Public read designs"
  ON public.designs FOR SELECT
  TO anon, authenticated
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1
      FROM public.colors col
      JOIN public.catalogs cat ON cat.id = col.catalog_id
      JOIN public.categories c ON c.id = cat.category_id
      WHERE col.id = color_id AND c.is_active = true AND c.is_coming_soon = false
    )
  );

-- Role-Based Admin Write Policies (INSERT/UPDATE/DELETE restricted to verified admins)
CREATE POLICY "Admins insert categories"
  ON public.categories FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins update categories"
  ON public.categories FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins delete categories"
  ON public.categories FOR DELETE
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admins insert catalogs"
  ON public.catalogs FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins update catalogs"
  ON public.catalogs FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins delete catalogs"
  ON public.catalogs FOR DELETE
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admins insert colors"
  ON public.colors FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins update colors"
  ON public.colors FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins delete colors"
  ON public.colors FOR DELETE
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admins insert designs"
  ON public.designs FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins update designs"
  ON public.designs FOR UPDATE
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins delete designs"
  ON public.designs FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- User roles: user can inspect only their own role; no client writes allowed
CREATE POLICY "Users read own role"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Contact inquiries: admin-only read/delete; writes handled server-side or via validated insert
CREATE POLICY "Admins read contact inquiries"
  ON public.contact_inquiries FOR SELECT
  TO authenticated
  USING (public.is_admin());

CREATE POLICY "Admins delete contact inquiries"
  ON public.contact_inquiries FOR DELETE
  TO authenticated
  USING (public.is_admin());

-- Public bucket for sanitized WebP swatches/designs (restricted to safe image MIME types & 10MB max)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'catalog-media',
  'catalog-media',
  true,
  10485760,
  ARRAY['image/webp', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO UPDATE
SET
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Private bucket for raw high-res original uploads (admins only)
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'catalog-originals',
  'catalog-originals',
  false,
  10485760,
  ARRAY['image/webp', 'image/jpeg', 'image/png']
)
ON CONFLICT (id) DO UPDATE
SET
  public = false,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

CREATE POLICY "Public read catalog media"
  ON storage.objects FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'catalog-media');

CREATE POLICY "Admins upload catalog media"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (bucket_id = 'catalog-media' AND public.is_admin());

CREATE POLICY "Admins update catalog media"
  ON storage.objects FOR UPDATE
  TO authenticated
  USING (bucket_id = 'catalog-media' AND public.is_admin())
  WITH CHECK (bucket_id = 'catalog-media' AND public.is_admin());

CREATE POLICY "Admins delete catalog media"
  ON storage.objects FOR DELETE
  TO authenticated
  USING (bucket_id = 'catalog-media' AND public.is_admin());

CREATE POLICY "Admins manage private catalog originals"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'catalog-originals' AND public.is_admin())
  WITH CHECK (bucket_id = 'catalog-originals' AND public.is_admin());
