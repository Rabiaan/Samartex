-- Samar Tex MySQL 8 Initial Schema (utf8mb4, InnoDB)
-- Replaces Supabase PostgreSQL + In-Memory Store

SET NAMES utf8mb4;

-- 1. Categories
CREATE TABLE IF NOT EXISTS `categories` (
  `id` VARCHAR(36) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `slug` VARCHAR(120) NOT NULL,
  `description` TEXT NOT NULL,
  `cover_image` VARCHAR(512) NOT NULL DEFAULT '',
  `is_active` BOOLEAN NOT NULL DEFAULT TRUE,
  `is_coming_soon` BOOLEAN NOT NULL DEFAULT FALSE,
  `is_published` BOOLEAN NOT NULL DEFAULT TRUE,
  `sort_order` INT NOT NULL DEFAULT 0,
  `deleted_at` DATETIME(3) NULL DEFAULT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_categories_slug` (`slug`),
  KEY `idx_categories_sort` (`sort_order`),
  KEY `idx_categories_pub_del` (`is_published`, `deleted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Catalogs
CREATE TABLE IF NOT EXISTS `catalogs` (
  `id` VARCHAR(36) NOT NULL,
  `category_id` VARCHAR(36) NOT NULL,
  `name` VARCHAR(160) NOT NULL,
  `slug` VARCHAR(160) NOT NULL,
  `description` TEXT NOT NULL,
  `fabric_type` VARCHAR(120) NOT NULL DEFAULT '',
  `composition` VARCHAR(255) NOT NULL DEFAULT '',
  `width` VARCHAR(100) NOT NULL DEFAULT '',
  `cover_image` VARCHAR(512) NOT NULL DEFAULT '',
  `is_featured` BOOLEAN NOT NULL DEFAULT FALSE,
  `is_published` BOOLEAN NOT NULL DEFAULT TRUE,
  `sort_order` INT NOT NULL DEFAULT 0,
  `deleted_at` DATETIME(3) NULL DEFAULT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_catalogs_slug` (`slug`),
  KEY `idx_catalogs_category_id` (`category_id`),
  KEY `idx_catalogs_sort` (`sort_order`),
  KEY `idx_catalogs_pub_del` (`is_published`, `deleted_at`),
  KEY `idx_catalogs_featured` (`is_featured`, `is_published`, `deleted_at`),
  FULLTEXT KEY `ft_catalogs_name_desc` (`name`, `description`),
  CONSTRAINT `fk_catalogs_category`
    FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`)
    ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Catalog Use Cases (normalized join table)
CREATE TABLE IF NOT EXISTS `catalog_use_cases` (
  `id` VARCHAR(36) NOT NULL,
  `catalog_id` VARCHAR(36) NOT NULL,
  `use_case` VARCHAR(64) NOT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_catalog_use_case` (`catalog_id`, `use_case`),
  KEY `idx_use_cases_catalog_id` (`catalog_id`),
  KEY `idx_use_cases_name` (`use_case`),
  CONSTRAINT `fk_use_cases_catalog`
    FOREIGN KEY (`catalog_id`) REFERENCES `catalogs` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Colors
CREATE TABLE IF NOT EXISTS `colors` (
  `id` VARCHAR(36) NOT NULL,
  `catalog_id` VARCHAR(36) NOT NULL,
  `name` VARCHAR(120) NOT NULL,
  `slug` VARCHAR(120) NOT NULL,
  `color_family` VARCHAR(40) NOT NULL,
  `hex` VARCHAR(16) NULL DEFAULT NULL,
  `swatch_image` VARCHAR(512) NOT NULL DEFAULT '',
  `is_published` BOOLEAN NOT NULL DEFAULT TRUE,
  `sort_order` INT NOT NULL DEFAULT 0,
  `deleted_at` DATETIME(3) NULL DEFAULT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_colors_catalog_slug` (`catalog_id`, `slug`),
  UNIQUE KEY `uq_colors_catalog_name` (`catalog_id`, `name`),
  KEY `idx_colors_catalog_id` (`catalog_id`),
  KEY `idx_colors_slug` (`slug`),
  KEY `idx_colors_family` (`color_family`),
  KEY `idx_colors_sort` (`sort_order`),
  KEY `idx_colors_pub_del` (`is_published`, `deleted_at`),
  CONSTRAINT `fk_colors_catalog`
    FOREIGN KEY (`catalog_id`) REFERENCES `catalogs` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Designs (3 variations per color)
CREATE TABLE IF NOT EXISTS `designs` (
  `id` VARCHAR(36) NOT NULL,
  `color_id` VARCHAR(36) NOT NULL,
  `design_number` INT NOT NULL,
  `design_code` VARCHAR(64) NOT NULL,
  `image_url` VARCHAR(512) NOT NULL DEFAULT '',
  `thumbnail_url` VARCHAR(512) NOT NULL DEFAULT '',
  `is_published` BOOLEAN NOT NULL DEFAULT TRUE,
  `sort_order` INT NOT NULL DEFAULT 0,
  `deleted_at` DATETIME(3) NULL DEFAULT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_designs_code` (`design_code`),
  UNIQUE KEY `uq_designs_color_num` (`color_id`, `design_number`),
  KEY `idx_designs_color_id` (`color_id`),
  KEY `idx_designs_sort` (`sort_order`),
  KEY `idx_designs_pub_del` (`is_published`, `deleted_at`),
  FULLTEXT KEY `ft_designs_code` (`design_code`),
  CONSTRAINT `chk_designs_number` CHECK (`design_number` BETWEEN 1 AND 3),
  CONSTRAINT `fk_designs_color`
    FOREIGN KEY (`color_id`) REFERENCES `colors` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Admin Users
CREATE TABLE IF NOT EXISTS `admin_users` (
  `id` VARCHAR(36) NOT NULL,
  `email` VARCHAR(190) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `name` VARCHAR(120) NOT NULL DEFAULT '',
  `totp_secret` VARCHAR(128) NULL DEFAULT NULL,
  `is_published` BOOLEAN NOT NULL DEFAULT TRUE,
  `sort_order` INT NOT NULL DEFAULT 0,
  `last_login_at` DATETIME(3) NULL DEFAULT NULL,
  `deleted_at` DATETIME(3) NULL DEFAULT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admin_users_email` (`email`),
  KEY `idx_admin_users_deleted` (`deleted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Admin Sessions
CREATE TABLE IF NOT EXISTS `admin_sessions` (
  `id` VARCHAR(36) NOT NULL,
  `admin_user_id` VARCHAR(36) NOT NULL,
  `token_hash` VARCHAR(128) NOT NULL,
  `ip_hash` VARCHAR(64) NULL DEFAULT NULL,
  `user_agent` VARCHAR(255) NULL DEFAULT NULL,
  `is_published` BOOLEAN NOT NULL DEFAULT TRUE,
  `sort_order` INT NOT NULL DEFAULT 0,
  `expires_at` DATETIME(3) NOT NULL,
  `deleted_at` DATETIME(3) NULL DEFAULT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_admin_sessions_token_hash` (`token_hash`),
  KEY `idx_admin_sessions_user_id` (`admin_user_id`),
  KEY `idx_admin_sessions_expires` (`expires_at`),
  CONSTRAINT `fk_admin_sessions_user`
    FOREIGN KEY (`admin_user_id`) REFERENCES `admin_users` (`id`)
    ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Contact & Sample Inquiries
CREATE TABLE IF NOT EXISTS `contact_inquiries` (
  `id` VARCHAR(36) NOT NULL,
  `first_name` VARCHAR(100) NOT NULL,
  `last_name` VARCHAR(100) NOT NULL DEFAULT '',
  `email` VARCHAR(190) NOT NULL,
  `contact_number` VARCHAR(50) NOT NULL DEFAULT '',
  `country` VARCHAR(100) NOT NULL DEFAULT '',
  `message` TEXT NOT NULL,
  `inquiry_type` VARCHAR(32) NOT NULL DEFAULT 'contact',
  `status` VARCHAR(24) NOT NULL DEFAULT 'new',
  `notes` TEXT NULL DEFAULT NULL,
  `is_published` BOOLEAN NOT NULL DEFAULT TRUE,
  `sort_order` INT NOT NULL DEFAULT 0,
  `deleted_at` DATETIME(3) NULL DEFAULT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  KEY `idx_inquiries_status` (`status`),
  KEY `idx_inquiries_created` (`created_at`),
  KEY `idx_inquiries_deleted` (`deleted_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Site Settings
CREATE TABLE IF NOT EXISTS `site_settings` (
  `id` VARCHAR(36) NOT NULL,
  `setting_key` VARCHAR(100) NOT NULL,
  `setting_value` TEXT NOT NULL,
  `is_published` BOOLEAN NOT NULL DEFAULT TRUE,
  `sort_order` INT NOT NULL DEFAULT 0,
  `deleted_at` DATETIME(3) NULL DEFAULT NULL,
  `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  `updated_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_site_settings_key` (`setting_key`),
  KEY `idx_site_settings_sort` (`sort_order`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
