import { z } from 'zod';

export const createFreeWorkshopSlotSchema = z.object({
  startsAt: z.string().datetime({ message: 'Invalid start datetime' }),
  endsAt: z.string().datetime({ message: 'Invalid end datetime' }),
  capacity: z.number().int().min(1).max(500).optional(),
  meetingUrl: z.string().max(500).optional().nullable(),
});

export const updateFreeWorkshopSlotSchema = createFreeWorkshopSlotSchema.partial().extend({
  status: z.enum(['ACTIVE', 'CANCELLED']).optional(),
});

export const bookFreeWorkshopSchema = z.object({
  slotId: z.string().min(1),
  name: z.string().min(1).max(200),
  age: z.number().int().min(6).max(18),
  email: z.string().email(),
  phone: z.string().min(6).max(30),
  timezone: z.string().min(1).max(200),
  hasPcCamera: z.boolean(),
});

export const updateFreeWorkshopBookingSchema = z.object({
  status: z.enum(['PENDING', 'CONFIRMED', 'CANCELLED', 'ATTENDED', 'NO_SHOW']).optional(),
  notes: z.string().max(2000).optional().nullable(),
});

export const listFreeWorkshopBookingsQuerySchema = z.object({
  status: z.string().optional(),
  search: z.string().optional(),
  page: z.coerce.number().min(1).optional(),
  limit: z.coerce.number().min(1).max(100).optional(),
});
