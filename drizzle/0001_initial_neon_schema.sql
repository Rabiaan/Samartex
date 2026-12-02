-- Samar Tex Neon PostgreSQL Initial Schema
-- Supports all 11 application tables with FKs, CHECK constraints, GIN full-text search,
-- updated_at triggers, and Row Level Security (RLS) policies.

CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 1. Categories
CREATE TABLE IF NOT EXISTS categories (
  id VARCHAR(36) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  slug VARCHAR(120) NOT NULL,
  description TEXT NOT NULL,
  cover_image VARCHAR(512) NOT NULL DEFAULT '',
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_coming_soon BOOLEAN NOT NULL DEFAULT FALSE,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  deleted_at TIMESTAMPTZ NULL DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_categories_slug ON categories (slug);
CREATE INDEX IF NOT EXISTS idx_categories_sort ON categories (sort_order);
CREATE INDEX IF NOT EXISTS idx_categories_pub_del ON categories (is_published, deleted_at);

-- 2. Catalogs
CREATE TABLE IF NOT EXISTS catalogs (
  id VARCHAR(36) PRIMARY KEY,
  category_id VARCHAR(36) NOT NULL REFERENCES categories(id) ON DELETE RESTRICT ON UPDATE CASCADE,
  name VARCHAR(160) NOT NULL,
  slug VARCHAR(160) NOT NULL,
  description TEXT NOT NULL,
  fabric_type VARCHAR(120) NOT NULL DEFAULT '',
  composition VARCHAR(255) NOT NULL DEFAULT '',
  width VARCHAR(100) NOT NULL DEFAULT '',
  cover_image VARCHAR(512) NOT NULL DEFAULT '',
  is_featured BOOLEAN NOT NULL DEFAULT FALSE,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  deleted_at TIMESTAMPTZ NULL DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_catalogs_slug ON catalogs (slug);
CREATE INDEX IF NOT EXISTS idx_catalogs_category_id ON catalogs (category_id);
CREATE INDEX IF NOT EXISTS idx_catalogs_sort ON catalogs (sort_order);
CREATE INDEX IF NOT EXISTS idx_catalogs_pub_del ON catalogs (is_published, deleted_at);
CREATE INDEX IF NOT EXISTS idx_catalogs_featured ON catalogs (is_featured, is_published, deleted_at);
CREATE INDEX IF NOT EXISTS idx_catalogs_fts ON catalogs USING GIN (to_tsvector('english', name || ' ' || description));

-- 3. Catalog Use Cases
CREATE TABLE IF NOT EXISTS catalog_use_cases (
  id VARCHAR(36) PRIMARY KEY,
  catalog_id VARCHAR(36) NOT NULL REFERENCES catalogs(id) ON DELETE CASCADE ON UPDATE CASCADE,
  use_case VARCHAR(64) NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_catalog_use_case ON catalog_use_cases (catalog_id, use_case);
CREATE INDEX IF NOT EXISTS idx_use_cases_catalog_id ON catalog_use_cases (catalog_id);
CREATE INDEX IF NOT EXISTS idx_use_cases_name ON catalog_use_cases (use_case);

-- 4. Colors
CREATE TABLE IF NOT EXISTS colors (
  id VARCHAR(36) PRIMARY KEY,
  catalog_id VARCHAR(36) NOT NULL REFERENCES catalogs(id) ON DELETE CASCADE ON UPDATE CASCADE,
  name VARCHAR(120) NOT NULL,
  slug VARCHAR(120) NOT NULL,
  color_family VARCHAR(40) NOT NULL,
  hex VARCHAR(16) NULL DEFAULT NULL,
  swatch_image VARCHAR(512) NOT NULL DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  deleted_at TIMESTAMPTZ NULL DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_colors_catalog_slug ON colors (catalog_id, slug);
CREATE UNIQUE INDEX IF NOT EXISTS uq_colors_catalog_name ON colors (catalog_id, name);
CREATE INDEX IF NOT EXISTS idx_colors_catalog_id ON colors (catalog_id);
CREATE INDEX IF NOT EXISTS idx_colors_slug ON colors (slug);
CREATE INDEX IF NOT EXISTS idx_colors_family ON colors (color_family);
CREATE INDEX IF NOT EXISTS idx_colors_sort ON colors (sort_order);
CREATE INDEX IF NOT EXISTS idx_colors_pub_del ON colors (is_published, deleted_at);

-- 5. Designs
CREATE TABLE IF NOT EXISTS designs (
  id VARCHAR(36) PRIMARY KEY,
  color_id VARCHAR(36) NOT NULL REFERENCES colors(id) ON DELETE CASCADE ON UPDATE CASCADE,
  design_number INTEGER NOT NULL CHECK (design_number BETWEEN 1 AND 3),
  design_code VARCHAR(64) NOT NULL,
  image_url VARCHAR(512) NOT NULL DEFAULT '',
  thumbnail_url VARCHAR(512) NOT NULL DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  deleted_at TIMESTAMPTZ NULL DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_designs_code ON designs (design_code);
CREATE UNIQUE INDEX IF NOT EXISTS uq_designs_color_num ON designs (color_id, design_number);
CREATE INDEX IF NOT EXISTS idx_designs_color_id ON designs (color_id);
CREATE INDEX IF NOT EXISTS idx_designs_sort ON designs (sort_order);
CREATE INDEX IF NOT EXISTS idx_designs_pub_del ON designs (is_published, deleted_at);
CREATE INDEX IF NOT EXISTS idx_designs_fts ON designs USING GIN (to_tsvector('english', design_code));

-- 6. Admin Users
CREATE TABLE IF NOT EXISTS admin_users (
  id VARCHAR(36) PRIMARY KEY,
  email VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  name VARCHAR(120) NOT NULL DEFAULT '',
  totp_secret VARCHAR(128) NULL DEFAULT NULL,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  last_login_at TIMESTAMPTZ NULL DEFAULT NULL,
  deleted_at TIMESTAMPTZ NULL DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_admin_users_email ON admin_users (email);
CREATE INDEX IF NOT EXISTS idx_admin_users_deleted ON admin_users (deleted_at);

-- 7. Admin Sessions
CREATE TABLE IF NOT EXISTS admin_sessions (
  id VARCHAR(36) PRIMARY KEY,
  admin_user_id VARCHAR(36) NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  token_hash VARCHAR(128) NOT NULL,
  ip_hash VARCHAR(64) NULL DEFAULT NULL,
  user_agent VARCHAR(255) NULL DEFAULT NULL,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  expires_at TIMESTAMPTZ NOT NULL,
  deleted_at TIMESTAMPTZ NULL DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_admin_sessions_token_hash ON admin_sessions (token_hash);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_user_id ON admin_sessions (admin_user_id);
CREATE INDEX IF NOT EXISTS idx_admin_sessions_expires ON admin_sessions (expires_at);

-- 8. Contact & Sample Inquiries
CREATE TABLE IF NOT EXISTS contact_inquiries (
  id VARCHAR(36) PRIMARY KEY,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL DEFAULT '',
  email VARCHAR(190) NOT NULL,
  contact_number VARCHAR(50) NOT NULL DEFAULT '',
  country VARCHAR(100) NOT NULL DEFAULT '',
  message TEXT NOT NULL,
  inquiry_type VARCHAR(32) NOT NULL DEFAULT 'contact',
  interested_in VARCHAR(32) NULL DEFAULT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'new',
  notes TEXT NULL DEFAULT NULL,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  deleted_at TIMESTAMPTZ NULL DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_inquiries_status ON contact_inquiries (status);
CREATE INDEX IF NOT EXISTS idx_inquiries_created ON contact_inquiries (created_at);
CREATE INDEX IF NOT EXISTS idx_inquiries_deleted ON contact_inquiries (deleted_at);

-- 9. Site Settings
CREATE TABLE IF NOT EXISTS site_settings (
  id VARCHAR(36) PRIMARY KEY,
  setting_key VARCHAR(100) NOT NULL,
  setting_value TEXT NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  deleted_at TIMESTAMPTZ NULL DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_site_settings_key ON site_settings (setting_key);
CREATE INDEX IF NOT EXISTS idx_site_settings_sort ON site_settings (sort_order);

-- 10. Customer User Accounts
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(36) PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(190) NOT NULL,
  phone VARCHAR(50) NOT NULL DEFAULT '',
  password_hash VARCHAR(255) NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  last_login_at TIMESTAMPTZ NULL DEFAULT NULL,
  deleted_at TIMESTAMPTZ NULL DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email ON users (email);
CREATE INDEX IF NOT EXISTS idx_users_deleted ON users (deleted_at);

-- 11. Customer User Sessions
CREATE TABLE IF NOT EXISTS user_sessions (
  id VARCHAR(36) PRIMARY KEY,
  user_id VARCHAR(36) NOT NULL REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE,
  token_hash VARCHAR(128) NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  deleted_at TIMESTAMPTZ NULL DEFAULT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_user_sessions_token_hash ON user_sessions (token_hash);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expires ON user_sessions (expires_at);

-- Updated-at triggers across all 11 tables
DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'categories', 'catalogs', 'catalog_use_cases', 'colors', 'designs',
    'admin_users', 'admin_sessions', 'contact_inquiries', 'site_settings',
    'users', 'user_sessions'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_%I_updated_at ON %I;', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER trg_%I_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at();',
      tbl, tbl
    );
  END LOOP;
END $$;

-- Row Level Security (RLS) enabled across every table
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalogs ENABLE ROW LEVEL SECURITY;
ALTER TABLE catalog_use_cases ENABLE ROW LEVEL SECURITY;
ALTER TABLE colors ENABLE ROW LEVEL SECURITY;
ALTER TABLE designs ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE admin_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE contact_inquiries ENABLE ROW LEVEL SECURITY;
ALTER TABLE site_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_sessions ENABLE ROW LEVEL SECURITY;

-- Public read policies for published catalog metadata (if unprivileged anon/public roles are used)
DROP POLICY IF EXISTS categories_public_read ON categories;
CREATE POLICY categories_public_read ON categories
  FOR SELECT USING (is_active = TRUE AND is_published = TRUE AND deleted_at IS NULL);

DROP POLICY IF EXISTS catalogs_public_read ON catalogs;
CREATE POLICY catalogs_public_read ON catalogs
  FOR SELECT USING (is_published = TRUE AND deleted_at IS NULL);

DROP POLICY IF EXISTS use_cases_public_read ON catalog_use_cases;
CREATE POLICY use_cases_public_read ON catalog_use_cases
  FOR SELECT USING (TRUE);

DROP POLICY IF EXISTS colors_public_read ON colors;
CREATE POLICY colors_public_read ON colors
  FOR SELECT USING (is_published = TRUE AND deleted_at IS NULL);

DROP POLICY IF EXISTS designs_public_read ON designs;
CREATE POLICY designs_public_read ON designs
  FOR SELECT USING (is_published = TRUE AND deleted_at IS NULL);
