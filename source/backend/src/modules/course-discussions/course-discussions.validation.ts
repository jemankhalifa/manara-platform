import { z } from 'zod';

export const createDiscussionSchema = z.object({
  content: z.string().min(1).max(10000),
  parentId: z.string().uuid().optional(),
});

export const listAdminDiscussionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  courseId: z.string().uuid().optional(),
  unanswered: z.enum(['true', 'false']).optional(),
  search: z.string().max(200).optional(),
});
