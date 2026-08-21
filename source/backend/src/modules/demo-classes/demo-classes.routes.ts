import { Router } from 'express';
import { authenticate, authorize, optionalAuth } from '../../middleware/auth';
import { validate, validateQuery } from '../../middleware/validate';
import { demoClassesController } from './demo-classes.controller';
import {
  bookDemoSlotSchema,
  createDemoSlotSchema,
  updateDemoSlotSchema,
  updateDemoBookingSchema,
  listDemoBookingsQuerySchema,
} from './demo-classes.validation';

export const demoClassesPublicRoutes = Router({ mergeParams: true });

demoClassesPublicRoutes.get('/:courseId/demo-slots', demoClassesController.listPublicSlots);
demoClassesPublicRoutes.post(
  '/:courseId/demo-slots/:slotId/book',
  optionalAuth,
  validate(bookDemoSlotSchema),
  demoClassesController.bookSlot
);

export const demoClassesAdminRoutes = Router();

const adminAuth = [authenticate, authorize('ADMIN')];

demoClassesAdminRoutes.get(
  '/demo-slots',
  ...adminAuth,
  demoClassesController.listAdminSlots
);
demoClassesAdminRoutes.get(
  '/courses/:courseId/demo-slots',
  ...adminAuth,
  demoClassesController.listAdminSlots
);
demoClassesAdminRoutes.post(
  '/courses/:courseId/demo-slots',
  ...adminAuth,
  validate(createDemoSlotSchema),
  demoClassesController.createSlot
);
demoClassesAdminRoutes.put(
  '/demo-slots/:id',
  ...adminAuth,
  validate(updateDemoSlotSchema),
  demoClassesController.updateSlot
);
demoClassesAdminRoutes.delete(
  '/demo-slots/:id',
  ...adminAuth,
  demoClassesController.cancelSlot
);
demoClassesAdminRoutes.get(
  '/demo-bookings',
  ...adminAuth,
  validateQuery(listDemoBookingsQuerySchema),
  demoClassesController.listBookings
);
demoClassesAdminRoutes.patch(
  '/demo-bookings/:id',
  ...adminAuth,
  validate(updateDemoBookingSchema),
  demoClassesController.updateBooking
);
