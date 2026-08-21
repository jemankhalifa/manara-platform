import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { validate, validateQuery } from '../../middleware/validate';
import { freeWorkshopController } from './free-workshop.controller';
import {
  bookFreeWorkshopSchema,
  createFreeWorkshopSlotSchema,
  updateFreeWorkshopSlotSchema,
  updateFreeWorkshopBookingSchema,
  listFreeWorkshopBookingsQuerySchema,
} from './free-workshop.validation';

export const freeWorkshopPublicRoutes = Router();

freeWorkshopPublicRoutes.get('/slots', freeWorkshopController.listPublicSlots);
freeWorkshopPublicRoutes.post(
  '/book',
  validate(bookFreeWorkshopSchema),
  freeWorkshopController.book
);

export const freeWorkshopAdminRoutes = Router();

const adminAuth = [authenticate, authorize('ADMIN')];

freeWorkshopAdminRoutes.get('/free-workshop/slots', ...adminAuth, freeWorkshopController.listAdminSlots);
freeWorkshopAdminRoutes.post(
  '/free-workshop/slots',
  ...adminAuth,
  validate(createFreeWorkshopSlotSchema),
  freeWorkshopController.createSlot
);
freeWorkshopAdminRoutes.put(
  '/free-workshop/slots/:id',
  ...adminAuth,
  validate(updateFreeWorkshopSlotSchema),
  freeWorkshopController.updateSlot
);
freeWorkshopAdminRoutes.delete(
  '/free-workshop/slots/:id',
  ...adminAuth,
  freeWorkshopController.cancelSlot
);
freeWorkshopAdminRoutes.get(
  '/free-workshop/bookings',
  ...adminAuth,
  validateQuery(listFreeWorkshopBookingsQuerySchema),
  freeWorkshopController.listBookings
);
freeWorkshopAdminRoutes.patch(
  '/free-workshop/bookings/:id',
  ...adminAuth,
  validate(updateFreeWorkshopBookingSchema),
  freeWorkshopController.updateBooking
);
