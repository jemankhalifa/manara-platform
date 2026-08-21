import { Response } from 'express';
import { ApiResponse } from '../../utils/apiResponse';
import { AuthRequest } from '../../middleware/auth';
import { subscriptionsService } from './subscriptions.service';
import { subscriptionAccessService } from './subscription-access.service';

export const subscriptionsController = {
  async listGlobalPlans(req: AuthRequest, res: Response) {
    try {
      const includeInactive = req.user?.role === 'ADMIN' || req.user?.role === 'SUPER_ADMIN';
      if (!includeInactive) {
        const featureOn = await subscriptionAccessService.isSubscriptionsFeatureEnabled();
        if (!featureOn) return ApiResponse.success(res, []);
      }
      const data = await subscriptionsService.listGlobalPlans(includeInactive);
      return ApiResponse.success(res, data);
    } catch {
      return ApiResponse.error(res, 'Failed to list global plans', 500);
    }
  },

  async createGlobalPlan(req: AuthRequest, res: Response) {
    try {
      const data = await subscriptionsService.createGlobalPlan(req.body);
      return ApiResponse.created(res, data);
    } catch {
      return ApiResponse.error(res, 'Failed to create global plan', 500);
    }
  },

  async updateGlobalPlan(req: AuthRequest, res: Response) {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const data = await subscriptionsService.updateGlobalPlan(id, req.body);
      return ApiResponse.success(res, data, 'Global plan updated');
    } catch {
      return ApiResponse.error(res, 'Failed to update global plan', 500);
    }
  },

  async deleteGlobalPlan(req: AuthRequest, res: Response) {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      await subscriptionsService.deleteGlobalPlan(id);
      return ApiResponse.success(res, null, 'Global plan deleted');
    } catch {
      return ApiResponse.error(res, 'Failed to delete global plan', 500);
    }
  },

  async assignGlobalPlan(req: AuthRequest, res: Response) {
    try {
      const planId = Array.isArray(req.params.planId) ? req.params.planId[0] : req.params.planId;
      const data = await subscriptionsService.assignGlobalPlan(planId, req.body.studentId, req.body.startDate);
      return ApiResponse.created(res, data, 'Global subscription assigned');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to assign global plan';
      return ApiResponse.badRequest(res, message);
    }
  },

  async listGlobalPlanSubscribers(req: AuthRequest, res: Response) {
    try {
      const planId = Array.isArray(req.params.planId) ? req.params.planId[0] : req.params.planId;
      const data = await subscriptionsService.listGlobalPlanSubscribers(planId);
      return ApiResponse.success(res, data);
    } catch {
      return ApiResponse.error(res, 'Failed to list global plan subscribers', 500);
    }
  },

  async subscribeSelfGlobalPlan(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const featureOn = await subscriptionAccessService.isSubscriptionsFeatureEnabled();
      if (!featureOn) return ApiResponse.badRequest(res, 'Subscriptions are disabled for this tenant');
      const planId = Array.isArray(req.params.planId) ? req.params.planId[0] : req.params.planId;
      const data = await subscriptionsService.subscribeStudentToGlobalPlan(planId, req.user.id);
      return ApiResponse.created(res, data, 'Global subscription activated');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to subscribe to global plan';
      return ApiResponse.badRequest(res, message);
    }
  },

  async listCoursePlans(req: AuthRequest, res: Response) {
    try {
      const includeInactive = req.user?.role === 'ADMIN' || req.user?.role === 'SUPER_ADMIN';
      if (!includeInactive) {
        const featureOn = await subscriptionAccessService.isSubscriptionsFeatureEnabled();
        if (!featureOn) return ApiResponse.success(res, []);
      }
      const courseId = Array.isArray(req.params.courseId) ? req.params.courseId[0] : req.params.courseId;
      const data = await subscriptionsService.listCoursePlans(courseId, includeInactive);
      return ApiResponse.success(res, data);
    } catch {
      return ApiResponse.error(res, 'Failed to list course plans', 500);
    }
  },

  async listAllCoursePlans(req: AuthRequest, res: Response) {
    try {
      const includeInactive = req.user?.role === 'ADMIN' || req.user?.role === 'SUPER_ADMIN';
      const data = await subscriptionsService.listAllCoursePlans(includeInactive);
      return ApiResponse.success(res, data);
    } catch {
      return ApiResponse.error(res, 'Failed to list all course plans', 500);
    }
  },

  async createCoursePlan(req: AuthRequest, res: Response) {
    try {
      const data = await subscriptionsService.createCoursePlan(req.body);
      return ApiResponse.created(res, data);
    } catch {
      return ApiResponse.error(res, 'Failed to create course plan', 500);
    }
  },

  async updateCoursePlan(req: AuthRequest, res: Response) {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const data = await subscriptionsService.updateCoursePlan(id, req.body);
      return ApiResponse.success(res, data, 'Course plan updated');
    } catch {
      return ApiResponse.error(res, 'Failed to update course plan', 500);
    }
  },

  async deleteCoursePlan(req: AuthRequest, res: Response) {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      await subscriptionsService.deleteCoursePlan(id);
      return ApiResponse.success(res, null, 'Course plan deleted');
    } catch {
      return ApiResponse.error(res, 'Failed to delete course plan', 500);
    }
  },

  async assignCoursePlan(req: AuthRequest, res: Response) {
    try {
      const planId = Array.isArray(req.params.planId) ? req.params.planId[0] : req.params.planId;
      const data = await subscriptionsService.assignCoursePlan(
        planId,
        req.body.studentId,
        req.body.courseId,
        req.body.startDate
      );
      return ApiResponse.created(res, data, 'Course subscription assigned');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to assign course plan';
      return ApiResponse.badRequest(res, message);
    }
  },

  async listCoursePlanSubscribers(req: AuthRequest, res: Response) {
    try {
      const planId = Array.isArray(req.params.planId) ? req.params.planId[0] : req.params.planId;
      const data = await subscriptionsService.listCoursePlanSubscribers(planId);
      return ApiResponse.success(res, data);
    } catch {
      return ApiResponse.error(res, 'Failed to list course plan subscribers', 500);
    }
  },

  async subscribeSelfCoursePlan(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const featureOn = await subscriptionAccessService.isSubscriptionsFeatureEnabled();
      if (!featureOn) return ApiResponse.badRequest(res, 'Subscriptions are disabled for this tenant');
      const planId = Array.isArray(req.params.planId) ? req.params.planId[0] : req.params.planId;
      const data = await subscriptionsService.subscribeStudentToCoursePlan(planId, req.user.id);
      return ApiResponse.created(res, data, 'Course subscription activated');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to subscribe to course plan';
      return ApiResponse.badRequest(res, message);
    }
  },

  async mySubscriptionStatus(req: AuthRequest, res: Response) {
    try {
      if (!req.user) {
        return ApiResponse.success(res, {
          hasGlobal: false,
          globalSubscription: null,
          hasCourse: false,
          courseSubscription: null,
        });
      }
      const courseId = typeof req.query.courseId === 'string' ? req.query.courseId : undefined;
      const data = await subscriptionsService.getStudentSubscriptionState(req.user.id, courseId);
      return ApiResponse.success(res, data);
    } catch {
      return ApiResponse.error(res, 'Failed to get subscription status', 500);
    }
  },
};

