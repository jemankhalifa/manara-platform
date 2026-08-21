import { z } from 'zod';

export const createDemoSlotSchema = z.object({
  startsAt: z.string().datetime({ message: 'Invalid start datetime' }),
  endsAt: z.string().datetime({ message: 'Invalid end datetime' }),
  capacity: z.number().int().min(1).max(500).optional(),
  meetingUrl: z.string().max(500).optional().nullable(),
});

export const updateDemoSlotSchema = createDemoSlotSchema.partial().extend({
  status: z.enum(['ACTIVE', 'CANCELLED']).optional(),
});

export const bookDemoSlotSchema = z.object({
  name: z.string().min(1).max(200),
  email: z.string().email(),
  phone: z.string().min(6).max(30),
});

export const updateDemoBookingSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'CANCELLED', 'ATTENDED', 'NO_SHOW']).optional(),
  notes: z.string().max(2000).optional().nullable(),
});

export const listDemoBookingsQuerySchema = z.object({
  status: z.string().optional(),
  search: z.string().optional(),
  courseId: z.string().optional(),
  page: z.coerce.number().min(1).optional(),
  limit: z.coerce.number().min(1).max(100).optional(),
});
