import { NextFunction, Response } from 'express';
import prisma from '../config/database';
import { AuthRequest } from './auth';
import { ApiResponse } from '../utils/apiResponse';
import { subscriptionAccessService } from '../modules/subscriptions/subscription-access.service';
import { isEnrollmentAccessCurrentlyValid } from '../utils/enrollment-access';

type CourseResolver = (req: AuthRequest) => Promise<string | null>;

async function defaultCourseResolver(req: AuthRequest): Promise<string | null> {
  const courseId = typeof req.params.courseId === 'string' ? req.params.courseId : null;
  if (courseId) return courseId;

  const id = typeof req.params.id === 'string' ? req.params.id : null;
  if (!id) return null;

  const lesson = await prisma.lesson.findUnique({
    where: { id },
    select: { chapter: { select: { courseId: true } } },
  });
  if (lesson?.chapter?.courseId) return lesson.chapter.courseId;

  const chapter = await prisma.chapter.findUnique({
    where: { id },
    select: { courseId: true },
  });
  if (chapter?.courseId) return chapter.courseId;

  return id;
}

export function checkCourseAccess(resolveCourseId: CourseResolver = defaultCourseResolver) {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);

      if (req.user.role === 'ADMIN' || req.user.role === 'SUPER_ADMIN' || req.user.role === 'INSTRUCTOR' || req.user.role === 'TEACHER') {
        return next();
      }

      const courseId = await resolveCourseId(req);
      if (!courseId) return ApiResponse.badRequest(res, 'Course id is required');

      const featureOn = await subscriptionAccessService.isSubscriptionsFeatureEnabled();
      const enrollment = await prisma.enrollment.findUnique({
        where: { userId_courseId: { userId: req.user.id, courseId } },
        select: { id: true, status: true, expiresAt: true },
      });

      if (!featureOn) {
        if (enrollment && isEnrollmentAccessCurrentlyValid(enrollment)) return next();
        return ApiResponse.forbidden(res, 'Course access denied');
      }

      if (enrollment && isEnrollmentAccessCurrentlyValid(enrollment)) return next();
      const hasSubscriptionAccess = await subscriptionAccessService.hasAccessToCourse(req.user.id, courseId);
      if (hasSubscriptionAccess) return next();

      return ApiResponse.forbidden(
        res,
        'Course access denied. Your subscription may be expired; please renew to continue.'
      );
    } catch {
      return ApiResponse.error(res, 'Failed to check course access', 500);
    }
  };
}
