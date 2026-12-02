import { z } from 'zod';

const SAFE_SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const SAFE_HEX_REGEX = /^#[0-9a-fA-F]{6}$/;

export function isSafeAssetOrHttpUrl(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed) return false;
  // Allow clean root-relative paths (block protocol-relative //evil.com)
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return !/[\r\n<>'"`]/.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const safeUrlSchema = z
  .string()
  .trim()
  .max(500, 'URL is too long')
  .refine(isSafeAssetOrHttpUrl, {
    message: 'Must be an https/http URL or root-relative asset path',
  });

export const slugParamSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(SAFE_SLUG_REGEX, 'Invalid slug format');

export const idParamSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[a-zA-Z0-9_-]+$/, 'Invalid identifier format');

export const mediaQuerySchema = z
  .object({
    hex: z
      .string()
      .trim()
      .regex(SAFE_HEX_REGEX)
      .optional()
      .default('#C4A58B'),
    pattern: z.coerce.number().int().min(1).max(3).optional().default(1),
    size: z.enum(['thumb', 'full']).optional().default('thumb'),
  })
  .strict();

export const searchQuerySchema = z
  .object({
    q: z.string().trim().max(120).optional().default(''),
    category: z
      .string()
      .trim()
      .max(80)
      .refine((v) => !v || SAFE_SLUG_REGEX.test(v), 'Invalid category slug')
      .optional()
      .default(''),
    colorFamily: z
      .enum(['', 'blues', 'neutrals', 'greens', 'reds', 'browns', 'grays'])
      .optional()
      .default(''),
    useCase: z.string().trim().max(60).optional().default(''),
  })
  .strict();

export const adminAuthSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address')
      .max(190)
      .optional(),
    passcode: z.string().trim().min(6, 'Passcode must be at least 6 characters').max(128),
    totpCode: z
      .string()
      .trim()
      .regex(/^\d{6}$/, '2FA code must be 6 digits')
      .optional(),
  })
  .strict();

export const createCategorySchema = z
  .object({
    name: z.string().trim().min(2).max(80),
    slug: slugParamSchema,
    description: z.string().trim().max(600).optional().default(''),
    cover_image: safeUrlSchema.optional().default('/assets/images/cat-furniture.jpg'),
    is_active: z.boolean().optional().default(true),
    is_coming_soon: z.boolean().optional().default(false),
    sort_order: z.coerce.number().int().min(0).max(9999).optional(),
  })
  .strict();

export const updateCategorySchema = createCategorySchema.partial().strict();

export const createCatalogSchema = z
  .object({
    category_id: idParamSchema,
    name: z.string().trim().min(2).max(100),
    slug: slugParamSchema,
    description: z.string().trim().max(1500).optional().default(''),
    fabric_type: z.string().trim().max(100).optional().default(''),
    composition: z.string().trim().max(200).optional().default(''),
    width: z.string().trim().max(80).optional().default('54 inches'),
    use_cases: z
      .array(z.string().trim().min(1).max(50))
      .max(12)
      .optional()
      .default([]),
    cover_image: safeUrlSchema.optional().default('/assets/images/hero-arch.jpg'),
    is_featured: z.boolean().optional().default(false),
    sort_order: z.coerce.number().int().min(0).max(9999).optional(),
  })
  .strict();

export const updateCatalogSchema = createCatalogSchema.partial().strict();

export const createColorSchema = z
  .object({
    catalog_id: idParamSchema,
    name: z.string().trim().min(1).max(80),
    color_family: z.enum(['neutrals', 'blues', 'greens', 'reds', 'browns', 'grays']),
    hex: z.string().trim().regex(SAFE_HEX_REGEX).optional().default('#C4A58B'),
    swatch_image: z
      .union([z.literal(''), safeUrlSchema])
      .optional()
      .default(''),
    sort_order: z.coerce.number().int().min(0).max(9999).optional(),
  })
  .strict();

export const createDesignSchema = z
  .object({
    color_id: idParamSchema,
    design_number: z.coerce.number().int().min(1).max(3),
    design_code: z
      .string()
      .trim()
      .min(2)
      .max(40)
      .regex(/^[A-Za-z0-9_-]+$/, 'Invalid design code format'),
    image_url: z.union([z.literal(''), safeUrlSchema]).optional().default(''),
    thumbnail_url: z.union([z.literal(''), safeUrlSchema]).optional().default(''),
    sort_order: z.coerce.number().int().min(0).max(9999).optional(),
  })
  .strict();

export const uploadMediaSchema = z
  .object({
    filename: z.string().trim().min(1).max(140),
    mimeType: z.enum(['image/jpeg', 'image/png', 'image/webp']),
    dataBase64: z.string().min(16).max(15_000_000),
  })
  .strict();

export const INTERESTED_IN_VALUES = [
  'curtains',
  'sofa-covers',
  'seat-covers',
  'other',
] as const;

export const PHONE_FORMAT_REGEX = /^[+\d\s().-]{7,25}$/;

export const contactInquirySchema = z
  .object({
    firstName: z.string().trim().min(1, 'First name is required').max(80),
    lastName: z.string().trim().max(80).optional().default(''),
    email: z.string().trim().email('Please provide a valid email address').max(160),
    contactNumber: z
      .string()
      .trim()
      .max(40)
      .refine(
        (val) => !val || PHONE_FORMAT_REGEX.test(val),
        'Please enter a valid phone or WhatsApp number'
      )
      .optional()
      .default(''),
    country: z.string().trim().max(80).optional().default(''),
    interestedIn: z.enum(INTERESTED_IN_VALUES).optional(),
    message: z
      .string()
      .trim()
      .min(3, 'Please enter at least a few characters in your message')
      .max(3000, 'Message cannot exceed 3,000 characters'),
    website: z.string().max(200).optional().default(''),
    _formStartedAt: z.coerce.number().optional(),
    captchaToken: z.string().trim().max(4096).optional().default(''),
  })
  .strict();

export const userSignupSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address')
      .max(160),
    phone: z
      .string()
      .trim()
      .max(40)
      .refine(
        (val) => !val || PHONE_FORMAT_REGEX.test(val),
        'Please enter a valid phone or WhatsApp number'
      )
      .optional()
      .default(''),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password cannot exceed 128 characters'),
    captchaToken: z.string().trim().max(4096).optional().default(''),
  })
  .strict();

export const userLoginSchema = z
  .object({
    email: z
      .string()
      .trim()
      .toLowerCase()
      .email('Please provide a valid email address')
      .max(160),
    password: z.string().min(1, 'Password is required').max(128),
    captchaToken: z.string().trim().max(4096).optional().default(''),
  })
  .strict();

export const productVariantSchema = z
  .object({
    id: idParamSchema,
    label: z.string().trim().min(1).max(120),
    finish: z.string().trim().min(1).max(80),
    price: z.coerce.number().finite().min(0).max(10_000_000),
  })
  .strict();

export const updateFeaturedProductSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    category: z.string().trim().min(1).max(120).optional(),
    filterGroup: z
      .enum(['Furniture', 'Home Decor', 'Home Textile', 'Furnishing Fabrics'])
      .optional(),
    image: safeUrlSchema.optional(),
    rating: z.coerce.number().int().min(0).max(5).optional(),
    price: z.coerce.number().finite().min(0).max(10_000_000).nullable().optional(),
    originalPrice: z.coerce.number().finite().min(0).max(10_000_000).nullable().optional(),
    priceRange: z
      .object({
        min: z.coerce.number().finite().min(0).max(10_000_000),
        max: z.coerce.number().finite().min(0).max(10_000_000),
      })
      .strict()
      .nullable()
      .optional(),
    onSale: z.boolean().optional(),
    actionType: z.enum(['add', 'options']).optional(),
    measurementUnit: z.enum(['quantity', 'length_width']).optional(),
    description: z.string().trim().min(1, 'Product description cannot be empty').max(1500).optional(),
    dimensions: z.string().trim().min(1).max(160).optional(),
    material: z.string().trim().min(1).max(200).optional(),
    variants: z.array(productVariantSchema).max(12).optional(),
  })
  .strict();


