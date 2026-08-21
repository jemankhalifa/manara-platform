import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { ApiResponse } from '../../utils/apiResponse';
import { courseLevelsService } from './course-levels.service';

export const courseLevelsController = {
  async listPublic(_req: AuthRequest, res: Response) {
    const levels = await courseLevelsService.listPublic();
    return ApiResponse.success(res, levels);
  },

  async listAdmin(_req: AuthRequest, res: Response) {
    try {
      const levels = await courseLevelsService.listAdmin();
      return ApiResponse.success(res, levels);
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      throw err;
    }
  },

  async create(req: AuthRequest, res: Response) {
    try {
      const level = await courseLevelsService.create(req.body);
      return ApiResponse.success(res, level, 'Course level created');
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      if (e.statusCode === 400) return ApiResponse.error(res, e.message || 'Bad request', 400);
      throw err;
    }
  },

  async update(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id ?? '');
      const level = await courseLevelsService.update(id, req.body);
      if (!level) return ApiResponse.notFound(res, 'Course level not found');
      return ApiResponse.success(res, level, 'Course level updated');
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      throw err;
    }
  },

  async delete(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id ?? '');
      const level = await courseLevelsService.delete(id);
      if (!level) return ApiResponse.notFound(res, 'Course level not found');
      return ApiResponse.success(res, level, 'Course level deleted');
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      if (e.statusCode === 409) return ApiResponse.error(res, e.message || 'Conflict', 409);
      throw err;
    }
  },
};
