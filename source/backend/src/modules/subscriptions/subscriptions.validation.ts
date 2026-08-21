import { z } from 'zod';

export const globalPlanSchema = z.object({
  name: z.string().min(1),
  description: z.string().max(8000).optional().nullable(),
  price: z.number().min(0),
  durationDays: z.number().int().positive(),
  isActive: z.boolean().optional(),
});

export const coursePlanSchema = z.object({
  courseId: z.string().uuid(),
  name: z.string().min(1),
  price: z.number().min(0),
  durationDays: z.number().int().positive(),
  isActive: z.boolean().optional(),
});

export const manualAssignSchema = z.object({
  studentId: z.string().uuid(),
  startDate: z.string().datetime().optional(),
});

export const checkoutSubscriptionSchema = z.object({
  type: z.enum(['GLOBAL', 'COURSE']),
  planId: z.string().uuid(),
  courseId: z.string().uuid().optional(),
  successUrl: z.string().url(),
  cancelUrl: z.string().url(),
});

