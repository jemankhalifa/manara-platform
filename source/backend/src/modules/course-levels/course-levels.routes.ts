import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { courseLevelsController } from './course-levels.controller';
import { createCourseLevelSchema, updateCourseLevelSchema } from './course-levels.validation';

export const courseLevelsPublicRoutes = Router();

courseLevelsPublicRoutes.get('/', courseLevelsController.listPublic);

export const courseLevelsAdminRoutes = Router();

const adminAuth = [authenticate, authorize('ADMIN')];

courseLevelsAdminRoutes.get('/course-levels', ...adminAuth, courseLevelsController.listAdmin);
courseLevelsAdminRoutes.post(
  '/course-levels',
  ...adminAuth,
  validate(createCourseLevelSchema),
  courseLevelsController.create
);
courseLevelsAdminRoutes.put(
  '/course-levels/:id',
  ...adminAuth,
  validate(updateCourseLevelSchema),
  courseLevelsController.update
);
courseLevelsAdminRoutes.delete(
  '/course-levels/:id',
  ...adminAuth,
  courseLevelsController.delete
);
