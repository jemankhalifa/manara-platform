import { NextFunction, Response } from 'express';
import prisma from '../config/database';
import { AuthRequest } from './auth';
import { ApiResponse } from '../utils/apiResponse';
import { subscriptionAccessService } from '../modules/subscriptions/subscription-access.service';
import {
  isFreePreviewLessonsEnabled,
  lessonCountsAsFreePreview,
} from '../lib/free-preview-lessons';
import { isEnrollmentAccessCurrentlyValid } from '../utils/enrollment-access';
import { isTimedAccessCurrentlyValid } from '../lib/student-access-policy';

export function checkLessonAccess() {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);

      if (
        req.user.role === 'ADMIN' ||
        req.user.role === 'SUPER_ADMIN' ||
        req.user.role === 'INSTRUCTOR' ||
        req.user.role === 'TEACHER'
      ) {
        return next();
      }

      const lessonId = typeof req.params.id === 'string' ? req.params.id : null;
      if (!lessonId) return ApiResponse.badRequest(res, 'Lesson id is required');

      const lesson = await prisma.lesson.findUnique({
        where: { id: lessonId },
        select: {
          id: true,
          isPublished: true,
          isFree: true,
          isPreview: true,
          chapterId: true,
          chapter: {
            select: {
              isPublished: true,
              courseId: true,
              course: { select: { tenantId: true } },
            },
          },
        },
      });
      if (!lesson?.chapter?.courseId) return ApiResponse.notFound(res, 'Lesson not found');

      if (lesson.isPublished === false || lesson.chapter.isPublished === false) {
        return ApiResponse.notFound(res, 'Lesson not found');
      }

      const freePreviewEnabled = await isFreePreviewLessonsEnabled(
        lesson.chapter.course?.tenantId,
      );
      if (lessonCountsAsFreePreview(lesson, freePreviewEnabled)) return next();

      const courseId = lesson.chapter.courseId;

      const enrollment = await prisma.enrollment.findUnique({
        where: { userId_courseId: { userId: req.user.id, courseId } },
        select: { id: true, status: true, expiresAt: true },
      });
      if (enrollment && isEnrollmentAccessCurrentlyValid(enrollment)) return next();

      const chapterAccess = await prisma.chapterAccess.findUnique({
        where: { userId_chapterId: { userId: req.user.id, chapterId: lesson.chapterId } },
        select: { id: true, expiresAt: true },
      });
      if (chapterAccess && isTimedAccessCurrentlyValid(chapterAccess.expiresAt)) return next();

      const lessonAccess = await prisma.lessonAccess.findUnique({
        where: { userId_lessonId: { userId: req.user.id, lessonId: lesson.id } },
        select: { id: true, expiresAt: true },
      });
      if (lessonAccess && isTimedAccessCurrentlyValid(lessonAccess.expiresAt)) return next();

      const subscriptionsOn = await subscriptionAccessService.isSubscriptionsFeatureEnabled();
      if (subscriptionsOn) {
        const hasSubscriptionAccess = await subscriptionAccessService.hasAccessToCourse(req.user.id, courseId);
        if (hasSubscriptionAccess) return next();
      }

      return ApiResponse.forbidden(res, 'Lesson access denied');
    } catch {
      return ApiResponse.error(res, 'Failed to check lesson access', 500);
    }
  };
}
