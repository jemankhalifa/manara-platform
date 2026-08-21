import { Router } from 'express';
import { authenticate, authorize, optionalAuth } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { subscriptionsController } from './subscriptions.controller';
import { z } from 'zod';
import { coursePlanSchema, globalPlanSchema, manualAssignSchema } from './subscriptions.validation';

const router = Router();
const adminAuth = [authenticate, authorize('ADMIN')];

router.get('/global-plans', optionalAuth, subscriptionsController.listGlobalPlans);
router.get('/course-plans/:courseId', optionalAuth, subscriptionsController.listCoursePlans);
router.get('/my-status', authenticate, subscriptionsController.mySubscriptionStatus);

router.post('/admin/global-plans', ...adminAuth, validate(globalPlanSchema), subscriptionsController.createGlobalPlan);
router.put('/admin/global-plans/:id', ...adminAuth, subscriptionsController.updateGlobalPlan);
router.delete('/admin/global-plans/:id', ...adminAuth, subscriptionsController.deleteGlobalPlan);
router.post('/admin/global-plans/:planId/assign', ...adminAuth, validate(manualAssignSchema), subscriptionsController.assignGlobalPlan);
router.get('/admin/global-plans/:planId/subscribers', ...adminAuth, subscriptionsController.listGlobalPlanSubscribers);
router.post('/global-plans/:planId/subscribe', authenticate, subscriptionsController.subscribeSelfGlobalPlan);

router.get('/admin/course-plans', ...adminAuth, subscriptionsController.listAllCoursePlans);
router.post('/admin/course-plans', ...adminAuth, validate(coursePlanSchema), subscriptionsController.createCoursePlan);
router.put('/admin/course-plans/:id', ...adminAuth, subscriptionsController.updateCoursePlan);
router.delete('/admin/course-plans/:id', ...adminAuth, subscriptionsController.deleteCoursePlan);
router.get('/admin/course-plans/:planId/subscribers', ...adminAuth, subscriptionsController.listCoursePlanSubscribers);
router.post('/course-plans/:planId/subscribe', authenticate, subscriptionsController.subscribeSelfCoursePlan);
router.post(
  '/admin/course-plans/:planId/assign',
  ...adminAuth,
  validate(manualAssignSchema.extend({ courseId: z.string().uuid() })),
  subscriptionsController.assignCoursePlan
);

export default router;

