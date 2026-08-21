import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { ApiResponse } from '../../utils/apiResponse';
import { reportsService } from './reports.service';

export const reportsController = {
  async getInstructorStudents(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const result = await reportsService.getInstructorStudents(req.user.id, req.query);
      return ApiResponse.paginated(res, result.data, result.total, result.page, result.limit);
    } catch (err) {
      return ApiResponse.error(res, 'Failed to get student reports', 500);
    }
  },

  async getInstructorFinancial(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const data = await reportsService.getInstructorFinancial(req.user.id);
      return ApiResponse.success(res, data);
    } catch (err) {
      return ApiResponse.error(res, 'Failed to get financial reports', 500);
    }
  },

  async exportInstructorReport(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const type = Array.isArray(req.params.type) ? req.params.type[0] : req.params.type;
      if (type !== 'students' && type !== 'financial') {
        return ApiResponse.badRequest(res, 'Invalid export type. Use students or financial');
      }
      const data = await reportsService.exportInstructorReport(req.user.id, type);
      if (!data) return ApiResponse.badRequest(res, 'Export failed');
      return ApiResponse.success(res, data, 'Report exported');
    } catch (err) {
      return ApiResponse.error(res, 'Failed to export report', 500);
    }
  },

  async getTeacherStudents(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const result = await reportsService.getTeacherStudents(req.user.id, req.query);
      return ApiResponse.paginated(res, result.data, result.total, result.page, result.limit);
    } catch (err) {
      return ApiResponse.error(res, 'Failed to get student reports', 500);
    }
  },

  async getTeacherFinancial(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const data = await reportsService.getTeacherFinancial(req.user.id);
      return ApiResponse.success(res, data);
    } catch (err) {
      return ApiResponse.error(res, 'Failed to get financial reports', 500);
    }
  },

};
