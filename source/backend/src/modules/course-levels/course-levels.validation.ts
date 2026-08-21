import { z } from 'zod';

export const createCourseLevelSchema = z.object({
  name: z.string().min(1).max(120),
  nameAr: z.string().max(120).optional().nullable(),
  slug: z.string().min(1).max(80),
  position: z.number().int().min(0).max(9999).optional(),
  status: z.enum(['active', 'inactive']).optional(),
});

export const updateCourseLevelSchema = createCourseLevelSchema.partial();
