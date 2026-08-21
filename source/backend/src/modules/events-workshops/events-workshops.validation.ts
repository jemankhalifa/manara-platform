import { z } from 'zod';

export const listPublicEventsQuerySchema = z.object({
  type: z.enum(['WORKSHOP', 'EVENT']).optional(),
  free: z.enum(['true', 'false']).optional(),
  featured: z.enum(['true', 'false']).optional(),
});

export const createPlatformEventSchema = z.object({
  type: z.enum(['WORKSHOP', 'EVENT']).default('EVENT'),
  slug: z.string().min(1).max(120).optional(),
  title: z.string().min(1).max(300),
  titleAr: z.string().max(300).optional().nullable(),
  description: z.string().max(20000).optional().nullable(),
  descriptionAr: z.string().max(20000).optional().nullable(),
  imageUrl: z.string().max(2000).optional().nullable(),
  videoUrl: z.string().max(2000).optional().nullable(),
  galleryImages: z.union([z.string().max(50000), z.array(z.string().max(2000))]).optional().nullable(),
  locationMode: z.enum(['PLATFORM', 'GOOGLE_MAPS', 'ONLINE', 'TEXT']).optional(),
  location: z.string().max(1000).optional().nullable(),
  locationMapUrl: z.string().max(2000).optional().nullable(),
  meetingUrl: z.string().max(2000).optional().nullable(),
  startsAt: z.string().datetime({ message: 'Invalid start datetime' }),
  endsAt: z.string().datetime({ message: 'Invalid end datetime' }).optional().nullable(),
  capacity: z.number().int().min(0).max(10000).optional(),
  price: z.number().min(0).optional(),
  currency: z.string().max(10).optional(),
  status: z.enum(['DRAFT', 'PUBLISHED', 'CANCELLED', 'COMPLETED']).optional(),
  featured: z.boolean().optional(),
});

export const updatePlatformEventSchema = createPlatformEventSchema.partial();

export const registerEventSchema = z.object({
  name: z.string().min(1).max(200),
  email: z.string().email(),
  phone: z.string().min(6).max(30),
});

export const updateEventRegistrationSchema = z.object({
  status: z.enum(['CONFIRMED', 'PENDING_PAYMENT', 'CANCELLED', 'ATTENDED']).optional(),
  notes: z.string().max(2000).optional().nullable(),
});

export const listEventRegistrationsQuerySchema = z.object({
  status: z.string().optional(),
  search: z.string().optional(),
  eventId: z.string().optional(),
  page: z.coerce.number().min(1).optional(),
  limit: z.coerce.number().min(1).max(100).optional(),
});
