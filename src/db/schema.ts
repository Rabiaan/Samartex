import {
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core';

// 1. Categories
export const categories = pgTable(
  'categories',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    name: varchar('name', { length: 120 }).notNull(),
    slug: varchar('slug', { length: 120 }).notNull(),
    description: text('description').notNull(),
    coverImage: varchar('cover_image', { length: 512 }).notNull().default(''),
    isActive: boolean('is_active').notNull().default(true),
    isComingSoon: boolean('is_coming_soon').notNull().default(false),
    isPublished: boolean('is_published').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'date' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    uniqueIndex('uq_categories_slug').on(t.slug),
    index('idx_categories_sort').on(t.sortOrder),
    index('idx_categories_pub_del').on(t.isPublished, t.deletedAt),
  ]
);

// 2. Catalogs (Restrict category delete so categories with books cannot be orphaned)
export const catalogs = pgTable(
  'catalogs',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    categoryId: varchar('category_id', { length: 36 })
      .notNull()
      .references(() => categories.id, { onDelete: 'restrict', onUpdate: 'cascade' }),
    name: varchar('name', { length: 160 }).notNull(),
    slug: varchar('slug', { length: 160 }).notNull(),
    description: text('description').notNull(),
    fabricType: varchar('fabric_type', { length: 120 }).notNull().default(''),
    composition: varchar('composition', { length: 255 }).notNull().default(''),
    width: varchar('width', { length: 100 }).notNull().default(''),
    coverImage: varchar('cover_image', { length: 512 }).notNull().default(''),
    isFeatured: boolean('is_featured').notNull().default(false),
    isPublished: boolean('is_published').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'date' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    uniqueIndex('uq_catalogs_slug').on(t.slug),
    index('idx_catalogs_category_id').on(t.categoryId),
    index('idx_catalogs_sort').on(t.sortOrder),
    index('idx_catalogs_pub_del').on(t.isPublished, t.deletedAt),
    index('idx_catalogs_featured').on(t.isFeatured, t.isPublished, t.deletedAt),
  ]
);

// 3. Catalog Use Cases (normalized join table)
export const catalogUseCases = pgTable(
  'catalog_use_cases',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    catalogId: varchar('catalog_id', { length: 36 })
      .notNull()
      .references(() => catalogs.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    useCase: varchar('use_case', { length: 64 }).notNull(),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    uniqueIndex('uq_catalog_use_case').on(t.catalogId, t.useCase),
    index('idx_use_cases_catalog_id').on(t.catalogId),
    index('idx_use_cases_name').on(t.useCase),
  ]
);

// 4. Colors
export const colors = pgTable(
  'colors',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    catalogId: varchar('catalog_id', { length: 36 })
      .notNull()
      .references(() => catalogs.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    name: varchar('name', { length: 120 }).notNull(),
    slug: varchar('slug', { length: 120 }).notNull(),
    colorFamily: varchar('color_family', { length: 40 }).notNull(),
    hex: varchar('hex', { length: 16 }),
    swatchImage: varchar('swatch_image', { length: 512 }).notNull().default(''),
    isPublished: boolean('is_published').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'date' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    uniqueIndex('uq_colors_catalog_slug').on(t.catalogId, t.slug),
    uniqueIndex('uq_colors_catalog_name').on(t.catalogId, t.name),
    index('idx_colors_catalog_id').on(t.catalogId),
    index('idx_colors_slug').on(t.slug),
    index('idx_colors_family').on(t.colorFamily),
    index('idx_colors_sort').on(t.sortOrder),
    index('idx_colors_pub_del').on(t.isPublished, t.deletedAt),
  ]
);

// 5. Designs (3 variations per color)
export const designs = pgTable(
  'designs',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    colorId: varchar('color_id', { length: 36 })
      .notNull()
      .references(() => colors.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    designNumber: integer('design_number').notNull(),
    designCode: varchar('design_code', { length: 64 }).notNull(),
    imageUrl: varchar('image_url', { length: 512 }).notNull().default(''),
    thumbnailUrl: varchar('thumbnail_url', { length: 512 }).notNull().default(''),
    isPublished: boolean('is_published').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'date' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    uniqueIndex('uq_designs_code').on(t.designCode),
    uniqueIndex('uq_designs_color_num').on(t.colorId, t.designNumber),
    index('idx_designs_color_id').on(t.colorId),
    index('idx_designs_sort').on(t.sortOrder),
    index('idx_designs_pub_del').on(t.isPublished, t.deletedAt),
  ]
);

// 6. Admin Users
export const adminUsers = pgTable(
  'admin_users',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    email: varchar('email', { length: 190 }).notNull(),
    passwordHash: varchar('password_hash', { length: 255 }).notNull(),
    name: varchar('name', { length: 120 }).notNull().default(''),
    totpSecret: varchar('totp_secret', { length: 128 }),
    isPublished: boolean('is_published').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true, mode: 'date' }),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'date' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    uniqueIndex('uq_admin_users_email').on(t.email),
    index('idx_admin_users_deleted').on(t.deletedAt),
  ]
);

// 7. Admin Sessions
export const adminSessions = pgTable(
  'admin_sessions',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    adminUserId: varchar('admin_user_id', { length: 36 })
      .notNull()
      .references(() => adminUsers.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    tokenHash: varchar('token_hash', { length: 128 }).notNull(),
    ipHash: varchar('ip_hash', { length: 64 }),
    userAgent: varchar('user_agent', { length: 255 }),
    isPublished: boolean('is_published').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull(),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'date' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    uniqueIndex('uq_admin_sessions_token_hash').on(t.tokenHash),
    index('idx_admin_sessions_user_id').on(t.adminUserId),
    index('idx_admin_sessions_expires').on(t.expiresAt),
  ]
);

// 8. Contact & Sample Inquiries
export const contactInquiries = pgTable(
  'contact_inquiries',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    firstName: varchar('first_name', { length: 100 }).notNull(),
    lastName: varchar('last_name', { length: 100 }).notNull().default(''),
    email: varchar('email', { length: 190 }).notNull(),
    contactNumber: varchar('contact_number', { length: 50 }).notNull().default(''),
    country: varchar('country', { length: 100 }).notNull().default(''),
    message: text('message').notNull(),
    inquiryType: varchar('inquiry_type', { length: 32 }).notNull().default('contact'),
    interestedIn: varchar('interested_in', { length: 32 }),
    status: varchar('status', { length: 24 }).notNull().default('new'),
    notes: text('notes'),
    isPublished: boolean('is_published').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'date' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index('idx_inquiries_status').on(t.status),
    index('idx_inquiries_created').on(t.createdAt),
    index('idx_inquiries_deleted').on(t.deletedAt),
  ]
);

// 9. Site Settings (key-value store for WhatsApp, featured products, SEO, etc.)
export const siteSettings = pgTable(
  'site_settings',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    settingKey: varchar('setting_key', { length: 100 }).notNull(),
    settingValue: text('setting_value').notNull(),
    isPublished: boolean('is_published').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'date' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    uniqueIndex('uq_site_settings_key').on(t.settingKey),
    index('idx_site_settings_sort').on(t.sortOrder),
  ]
);

// 10. Customer User Accounts
export const users = pgTable(
  'users',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    fullName: varchar('full_name', { length: 120 }).notNull(),
    email: varchar('email', { length: 190 }).notNull(),
    phone: varchar('phone', { length: 50 }).notNull().default(''),
    passwordHash: varchar('password_hash', { length: 255 }).notNull(),
    isPublished: boolean('is_published').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    lastLoginAt: timestamp('last_login_at', { withTimezone: true, mode: 'date' }),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'date' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    uniqueIndex('uq_users_email').on(t.email),
    index('idx_users_deleted').on(t.deletedAt),
  ]
);

// 11. Customer User Sessions
export const userSessions = pgTable(
  'user_sessions',
  {
    id: varchar('id', { length: 36 }).primaryKey(),
    userId: varchar('user_id', { length: 36 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade', onUpdate: 'cascade' }),
    tokenHash: varchar('token_hash', { length: 128 }).notNull(),
    expiresAt: timestamp('expires_at', { withTimezone: true, mode: 'date' }).notNull(),
    isPublished: boolean('is_published').notNull().default(true),
    sortOrder: integer('sort_order').notNull().default(0),
    deletedAt: timestamp('deleted_at', { withTimezone: true, mode: 'date' }),
    createdAt: timestamp('created_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true, mode: 'date' })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    uniqueIndex('uq_user_sessions_token_hash').on(t.tokenHash),
    index('idx_user_sessions_user_id').on(t.userId),
    index('idx_user_sessions_expires').on(t.expiresAt),
  ]
);
