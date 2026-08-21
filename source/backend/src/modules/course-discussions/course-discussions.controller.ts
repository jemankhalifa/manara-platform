import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { ApiResponse } from '../../utils/apiResponse';
import { courseDiscussionsService } from './course-discussions.service';

function handleServiceError(res: Response, err: unknown, fallback: string) {
  const e = err as { statusCode?: number; message?: string };
  const status = e.statusCode || 500;
  const message = e.message || fallback;
  if (status === 400) return ApiResponse.badRequest(res, message);
  if (status === 401) return ApiResponse.unauthorized(res, message);
  if (status === 403) return ApiResponse.forbidden(res, message);
  if (status === 404) return ApiResponse.notFound(res, message);
  console.error(fallback, err);
  return ApiResponse.error(res, fallback, 500);
}

export const courseDiscussionsController = {
  async listByCourse(req: AuthRequest, res: Response) {
    try {
      const courseId = Array.isArray(req.params.courseId) ? req.params.courseId[0] : req.params.courseId;
      const data = await courseDiscussionsService.listForCourse(
        courseId,
        req.user?.id,
        req.user?.role
      );
      if (!data) return ApiResponse.notFound(res, 'Course not found');
      return ApiResponse.success(res, data);
    } catch (err) {
      return handleServiceError(res, err, 'Failed to load discussions');
    }
  },

  async create(req: AuthRequest, res: Response) {
    try {
      const courseId = Array.isArray(req.params.courseId) ? req.params.courseId[0] : req.params.courseId;
      const { content, parentId } = req.body;
      const data = await courseDiscussionsService.createEntry(
        courseId,
        req.user!.id,
        req.user!.role,
        content,
        parentId
      );
      if (!data) return ApiResponse.notFound(res, 'Course not found');
      return ApiResponse.created(res, data);
    } catch (err) {
      return handleServiceError(res, err, 'Failed to post');
    }
  },

  async remove(req: AuthRequest, res: Response) {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const data = await courseDiscussionsService.deleteEntry(id, req.user!.id, req.user!.role);
      if (!data) return ApiResponse.notFound(res, 'Not found');
      return ApiResponse.success(res, data);
    } catch (err) {
      return handleServiceError(res, err, 'Failed to delete');
    }
  },

  async listAdmin(req: AuthRequest, res: Response) {
    try {
      const result = await courseDiscussionsService.listForAdmin(req.query as Record<string, unknown>);
      return res.status(200).json({
        success: true,
        data: result.threads,
        stats: result.stats,
        pagination: {
          page: result.page,
          limit: result.limit,
          total: result.total,
          pages: Math.ceil(result.total / result.limit) || 1,
        },
      });
    } catch (err) {
      return handleServiceError(res, err, 'Failed to load discussions');
    }
  },

  async replyAdmin(req: AuthRequest, res: Response) {
    try {
      const questionId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const data = await courseDiscussionsService.adminReplyToQuestion(
        questionId,
        req.user!.id,
        req.user!.role,
        req.body.content
      );
      if (!data) return ApiResponse.notFound(res, 'Question not found');
      return ApiResponse.created(res, data);
    } catch (err) {
      return handleServiceError(res, err, 'Failed to reply');
    }
  },
};
