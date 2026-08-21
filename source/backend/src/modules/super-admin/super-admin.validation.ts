import { z } from 'zod';

/** Accepts domain-style input; Zod .url() rejects values without a scheme (e.g. facebook.com/page). */
const socialUrlSchema = z
  .string()
  .trim()
  .min(1, 'URL is required')
  .transform((s) => (/^https?:\/\//i.test(s) ? s : `https://${s}`))
  .pipe(z.string().url('Invalid social link URL'));

const socialMediaItemSchema = z.object({
  platform: z.string(),
  url: socialUrlSchema,
});

const customFieldSchema = z.object({
  id: z.string(),
  name: z.string(),
  type: z.enum(['text', 'number', 'select', 'date', 'email', 'phone', 'textarea']),
  required: z.boolean().default(false),
  options: z.array(z.string()).optional(),
});

const tenantLanguageCodeSchema = z.enum(['ar', 'en', 'fr', 'tr']);
const enabledLanguagesSchema = z
  .object({
    ar: z.boolean().optional(),
    en: z.boolean().optional(),
    fr: z.boolean().optional(),
    tr: z.boolean().optional(),
  })
  .refine((m) => Object.values(m).filter(Boolean).length >= 1, {
    message: 'At least one language must be enabled',
  });

const pageKeySchema = z.enum(['home', 'about', 'contact', 'community', 'instructors', 'courses', 'store']);
const pageBlockSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  enabled: z.boolean(),
}).passthrough();

/** Empty/null allowed; valid emails kept; invalid legacy values coerced to null on update. */
const optionalNullableEmailSchema = z.preprocess(
  (val) => {
    if (val === null || val === undefined) return null;
    const s = String(val).trim();
    if (!s) return null;
    return z.string().email().safeParse(s).success ? s : null;
  },
  z.string().email().nullable().optional(),
);

const pageBuilderConfigSchema = z.object({
  version: z.literal(1),
  pages: z
    .object({
      home: z.object({ blocks: z.array(pageBlockSchema).max(50) }).partial().optional(),
      about: z.object({ blocks: z.array(pageBlockSchema).max(50) }).partial().optional(),
      contact: z.object({ blocks: z.array(pageBlockSchema).max(50) }).partial().optional(),
      community: z.object({ blocks: z.array(pageBlockSchema).max(50) }).partial().optional(),
      instructors: z.object({ blocks: z.array(pageBlockSchema).max(50) }).partial().optional(),
      courses: z.object({ blocks: z.array(pageBlockSchema).max(50) }).partial().optional(),
      store: z.object({ blocks: z.array(pageBlockSchema).max(50) }).partial().optional(),
    })
    .optional(),
}).partial();

export const createTenantSchema = z.object({
  name: z.string().min(2, 'Platform name must be at least 2 characters'),
  subdomain: z
    .string()
    .min(2, 'Subdomain must be at least 2 characters')
    .max(50)
    .regex(/^[a-z0-9-]+$/, 'Subdomain can only contain lowercase letters, numbers, and hyphens'),
  domain: z.string().optional(),
  logo: z.string().optional(),
  contactEmail: z.string().email().optional(),
  contactPhone: z.string().optional(),
  plan: z.enum(['basic', 'pro', 'enterprise']).optional(),
  maxUsers: z.coerce.number().int().positive().optional(),
  theme: z.record(z.any()).optional(),
  features: z.record(z.boolean()).optional(),
  adminEmail: z.string().email('Valid admin email is required'),
  adminPassword: z.string().min(6, 'Admin password must be at least 6 characters'),
  adminName: z.string().min(2, 'Admin name must be at least 2 characters'),

  description: z.string().optional(),
  language: z.string().optional(),
  socialMedia: z.array(socialMediaItemSchema).optional(),
  whatsapp: z.string().optional(),
  address: z.string().optional(),
  sectionConfig: z.record(z.boolean()).optional(),
  pageConfig: z.record(z.boolean()).optional(),
  registrationConfig: z.object({
    student: z.boolean().optional(),
    instructor: z.boolean().optional(),
    teacher: z.boolean().optional(),
    parent: z.boolean().optional(),
  }).optional(),
  loginConfig: z.object({
    method: z.enum(['email', 'phone', 'both']).optional(),
  }).optional(),
  customFields: z.array(customFieldSchema).optional(),
  generalSettings: z.object({
    multi_trainer: z.boolean().optional(),
    show_categories_in_header: z.boolean().optional(),
    navbar_top_bar_enabled: z.boolean().optional(),
    enabled_languages: enabledLanguagesSchema.optional(),
    default_language: tenantLanguageCodeSchema.optional(),
    course_purchase_enabled: z.boolean().optional(),
    chapter_purchase_enabled: z.boolean().optional(),
    sequential_lessons_enabled: z.boolean().optional(),
    lesson_purchase_enabled: z.boolean().optional(),
    category_purchase_enabled: z.boolean().optional(),
  }).optional(),
  communityConfig: z.record(z.any()).optional(),
  pageBuilderConfig: pageBuilderConfigSchema.optional(),
  categories: z.array(z.union([z.string(), z.any()])).optional(),
});

export const updateTenantSchema = z.object({
  name: z.string().min(2).optional(),
  subdomain: z
    .string()
    .min(2)
    .max(50)
    .regex(/^[a-z0-9-]+$/)
    .optional(),
  domain: z.string().optional().nullable(),
  logo: z.string().optional().nullable(),
  contactEmail: optionalNullableEmailSchema,
  contactPhone: z.string().optional().nullable(),
  plan: z.enum(['basic', 'pro', 'enterprise']).optional(),
  maxUsers: z.coerce.number().int().positive().optional(),
  status: z.enum(['ACTIVE', 'INACTIVE', 'SUSPENDED']).optional(),
  theme: z.record(z.any()).optional(),
  features: z.record(z.boolean()).optional(),

  description: z.string().optional().nullable(),
  language: z.string().optional(),
  socialMedia: z.array(socialMediaItemSchema).optional(),
  whatsapp: z.string().optional().nullable(),
  address: z.string().optional().nullable(),
  siteContent: z.record(z.any()).optional(),
  sectionConfig: z.record(z.boolean()).optional(),
  pageConfig: z.record(z.boolean()).optional(),
  registrationConfig: z.record(z.any()).optional(),
  loginConfig: z.record(z.any()).optional(),
  customFields: z.array(customFieldSchema).optional(),
  generalSettings: z.object({
    multi_trainer: z.boolean().optional(),
    show_categories_in_header: z.boolean().optional(),
    navbar_top_bar_enabled: z.boolean().optional(),
    enabled_languages: enabledLanguagesSchema.optional(),
    default_language: tenantLanguageCodeSchema.optional(),
    course_purchase_enabled: z.boolean().optional(),
    chapter_purchase_enabled: z.boolean().optional(),
    sequential_lessons_enabled: z.boolean().optional(),
    lesson_purchase_enabled: z.boolean().optional(),
    category_purchase_enabled: z.boolean().optional(),
  }).optional(),
  communityConfig: z.record(z.any()).optional(),
  pageBuilderConfig: pageBuilderConfigSchema.optional(),
});

export const createTenantAdminSchema = z.object({
  name: z.string().trim().min(2, 'Admin name must be at least 2 characters'),
  email: z.string().trim().email('Valid admin email is required'),
  password: z.string().min(6, 'Admin password must be at least 6 characters'),
});

export const updateTenantPaymentSettingsSchema = z.object({
  fawaterakEnabled: z.boolean(),
  fawaterakApiKey: z.string().trim().optional().nullable(),
  fawaterakSecretKey: z.string().trim().optional().nullable(),
  fawaterakMerchantCode: z.string().trim().optional().nullable(),
});

export const updatePlatformPurchasePolicySchema = z.object({
  course_purchase_enabled: z.boolean().optional(),
  category_bundle_purchase_enabled: z.boolean().optional(),
  subscriptions_purchase_enabled: z.boolean().optional(),
  chapter_purchase_enabled: z.boolean().optional(),
  lesson_purchase_enabled: z.boolean().optional(),
});

export const updatePlatformSessionSecuritySchema = z.object({
  single_device_session_enabled: z.boolean().optional(),
});
