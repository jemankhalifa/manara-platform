import { Router } from 'express';
import { authenticate, authorize, optionalAuth } from '../../middleware/auth';
import { validate, validateQuery } from '../../middleware/validate';
import { eventsWorkshopsController } from './events-workshops.controller';
import {
  createPlatformEventSchema,
  updatePlatformEventSchema,
  registerEventSchema,
  updateEventRegistrationSchema,
  listEventRegistrationsQuerySchema,
  listPublicEventsQuerySchema,
} from './events-workshops.validation';

export const eventsWorkshopsPublicRoutes = Router();

eventsWorkshopsPublicRoutes.get(
  '/',
  validateQuery(listPublicEventsQuerySchema),
  eventsWorkshopsController.listPublic
);
eventsWorkshopsPublicRoutes.get('/:slug', eventsWorkshopsController.getPublicBySlug);
eventsWorkshopsPublicRoutes.post(
  '/:slug/register',
  optionalAuth,
  validate(registerEventSchema),
  eventsWorkshopsController.register
);

export const eventsWorkshopsAdminRoutes = Router();

const adminAuth = [authenticate, authorize('ADMIN')];

eventsWorkshopsAdminRoutes.get('/events', ...adminAuth, eventsWorkshopsController.listAdmin);
eventsWorkshopsAdminRoutes.get('/events/:id', ...adminAuth, eventsWorkshopsController.getAdminById);
eventsWorkshopsAdminRoutes.post(
  '/events',
  ...adminAuth,
  validate(createPlatformEventSchema),
  eventsWorkshopsController.create
);
eventsWorkshopsAdminRoutes.put(
  '/events/:id',
  ...adminAuth,
  validate(updatePlatformEventSchema),
  eventsWorkshopsController.update
);
eventsWorkshopsAdminRoutes.delete(
  '/events/:id',
  ...adminAuth,
  eventsWorkshopsController.remove
);
eventsWorkshopsAdminRoutes.get(
  '/event-registrations',
  ...adminAuth,
  validateQuery(listEventRegistrationsQuerySchema),
  eventsWorkshopsController.listRegistrations
);
eventsWorkshopsAdminRoutes.patch(
  '/event-registrations/:id',
  ...adminAuth,
  validate(updateEventRegistrationSchema),
  eventsWorkshopsController.updateRegistration
);
