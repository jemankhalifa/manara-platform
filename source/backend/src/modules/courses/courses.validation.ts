import { z } from 'zod';

const courseStatusEnum = z
  .string()
  .optional()
  .transform((s) => {
    const u = (s || 'draft').toUpperCase();
    return ['DRAFT', 'REVIEW', 'PUBLISHED', 'HIDDEN', 'UPCOMING'].includes(u) ? u : 'DRAFT';
  });
const sortEnum = z.enum(['popular', 'newest', 'priceAsc', 'priceDesc', 'rating']);

export const listCoursesQuerySchema = z.object({
  page: z.coerce.number().min(1).optional(),
  limit: z.coerce.number().min(1).max(200).optional(),
  search: z.string().optional(),
  category: z.string().optional(),
  status: courseStatusEnum.optional(),
  sort: sortEnum.optional(),
});

const courseFieldsSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  titleAr: z.string().max(200).optional(),
  description: z.string().optional(),
  descriptionAr: z.string().optional(),
  thumbnail: z.string().optional(),
  previewVideo: z.string().optional(),
  brochureUrl: z.string().optional(),
  price: z.number().min(0).optional(),
  currency: z.string().max(10).optional(),
  discountPrice: z.number().min(0).optional(),
  category: z.string().max(100).optional(),
  level: z.string().max(50).optional(),
  minAge: z.number().int().min(0).max(120).optional().nullable(),
  maxAge: z.number().int().min(0).max(120).optional().nullable(),
  ageLabel: z.string().max(100).optional().nullable(),
  courseDetails: z.string().optional().nullable(),
  courseDetailsAr: z.string().optional().nullable(),
  termsContent: z.string().optional().nullable(),
  termsContentAr: z.string().optional().nullable(),
  freeVideosJson: z.string().optional().nullable(),
  learningOutcomes: z.union([z.string(), z.array(z.string())]).optional().nullable(),
  learningOutcomesAr: z.union([z.string(), z.array(z.string())]).optional().nullable(),
  duration: z.number().int().min(0).optional(),
  language: z.string().max(120).optional(),
  status: courseStatusEnum.optional(),
  featured: z.boolean().optional(),
});

export const createCourseSchema = courseFieldsSchema.refine(
  (data) => {
    if (data.minAge != null && data.maxAge != null) return data.minAge <= data.maxAge;
    return true;
  },
  { message: 'minAge must be less than or equal to maxAge' }
);

export const updateCourseSchema = courseFieldsSchema.partial();

export const updateCourseStatusSchema = z.object({
  status: z.enum(['PUBLISHED', 'HIDDEN', 'DRAFT', 'UPCOMING']),
});

export type ListCoursesQuery = z.infer<typeof listCoursesQuerySchema>;
export type CreateCourseInput = z.infer<typeof createCourseSchema>;
export type UpdateCourseInput = z.infer<typeof updateCourseSchema>;
export type UpdateCourseStatusInput = z.infer<typeof updateCourseStatusSchema>;
