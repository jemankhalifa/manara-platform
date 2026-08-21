import { Router } from 'express';
import { authenticate, authorize, optionalAuth } from '../../middleware/auth';
import { validate, validateQuery } from '../../middleware/validate';
import { courseDiscussionsController } from './course-discussions.controller';
import { createDiscussionSchema, listAdminDiscussionsQuerySchema } from './course-discussions.validation';

const router = Router();

router.get(
  '/courses/:courseId/discussions',
  optionalAuth,
  courseDiscussionsController.listByCourse
);
router.post(
  '/courses/:courseId/discussions',
  authenticate,
  validate(createDiscussionSchema),
  courseDiscussionsController.create
);
router.delete(
  '/discussions/:id',
  authenticate,
  courseDiscussionsController.remove
);

const adminRouter = Router();
const adminAuth = [authenticate, authorize('ADMIN')];

adminRouter.get(
  '/course-discussions',
  ...adminAuth,
  validateQuery(listAdminDiscussionsQuerySchema),
  courseDiscussionsController.listAdmin
);
adminRouter.post(
  '/course-discussions/:id/reply',
  ...adminAuth,
  validate(createDiscussionSchema.pick({ content: true })),
  courseDiscussionsController.replyAdmin
);

export { adminRouter as courseDiscussionsAdminRoutes };
export default router;
