-- Samar Tex Incremental Security Hardening Migration
-- Drops overly broad `auth.role() = 'authenticated'` write policies and
-- enforces strict admin role verification on all tables and storage buckets.

CREATE TABLE IF NOT EXISTS public.user_roles (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('admin')),
  created_at timestamptz NOT NULL DEFAULT now()
);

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

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.catalogs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.colors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.designs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_inquiries ENABLE ROW LEVEL SECURITY;

-- Remove permissive authenticated policies from initial migration
DROP POLICY IF EXISTS "Public read active categories" ON public.categories;
DROP POLICY IF EXISTS "Public read catalogs" ON public.catalogs;
DROP POLICY IF EXISTS "Public read colors" ON public.colors;
DROP POLICY IF EXISTS "Public read designs" ON public.designs;

DROP POLICY IF EXISTS "Authenticated manage categories" ON public.categories;
DROP POLICY IF EXISTS "Authenticated manage catalogs" ON public.catalogs;
DROP POLICY IF EXISTS "Authenticated manage colors" ON public.colors;
DROP POLICY IF EXISTS "Authenticated manage designs" ON public.designs;

DROP POLICY IF EXISTS "Public read catalog media" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated upload catalog media" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated update catalog media" ON storage.objects;
DROP POLICY IF EXISTS "Authenticated delete catalog media" ON storage.objects;

-- Recreate strict SELECT policies (anon & authenticated read-only)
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

-- Recreate strict admin-only write policies
CREATE POLICY "Admins manage categories"
  ON public.categories FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins manage catalogs"
  ON public.catalogs FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins manage colors"
  ON public.colors FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

CREATE POLICY "Admins manage designs"
  ON public.designs FOR ALL
  TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS "Users read own role" ON public.user_roles;
CREATE POLICY "Users read own role"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Admins read contact inquiries" ON public.contact_inquiries;
CREATE POLICY "Admins read contact inquiries"
  ON public.contact_inquiries FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- Storage hardening
UPDATE storage.buckets
SET
  file_size_limit = 10485760,
  allowed_mime_types = ARRAY['image/webp', 'image/jpeg', 'image/png']
WHERE id = 'catalog-media';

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

DROP POLICY IF EXISTS "Admins manage private catalog originals" ON storage.objects;
CREATE POLICY "Admins manage private catalog originals"
  ON storage.objects FOR ALL
  TO authenticated
  USING (bucket_id = 'catalog-originals' AND public.is_admin())
  WITH CHECK (bucket_id = 'catalog-originals' AND public.is_admin());
