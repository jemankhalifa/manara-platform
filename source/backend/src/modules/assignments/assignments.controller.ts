import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { ApiResponse } from '../../utils/apiResponse';
import { assignmentsService } from './assignments.service';

export const assignmentsController = {
  async listStudentAssignments(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const result = await assignmentsService.listStudentAssignments(
        req.user.id,
        req.query as Record<string, unknown>
      );
      return ApiResponse.paginated(res, result.data, result.total, result.page, result.limit);
    } catch (err) {
      return ApiResponse.error(res, 'Failed to list assignments', 500);
    }
  },

  async getStudentReminders(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const reminders = await assignmentsService.getStudentAssignmentReminders(req.user.id);
      return ApiResponse.success(res, reminders);
    } catch (err) {
      return ApiResponse.error(res, 'Failed to get reminders', 500);
    }
  },

  async submitCourseAssignment(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const assignmentId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const submission = await assignmentsService.submitCourseAssignment(
        req.user.id,
        assignmentId,
        req.body
      );
      if (submission && typeof submission === 'object' && '__error' in submission) {
        const reason = (submission as { __error?: string }).__error;
        if (reason === 'max_attempts') {
          return ApiResponse.error(res, 'Maximum attempts reached', 403);
        }
        if (reason === 'passed') {
          return ApiResponse.error(res, 'Already passed — retakes not allowed', 403);
        }
        return ApiResponse.forbidden(res, 'Cannot submit');
      }
      if (!submission) return ApiResponse.forbidden(res, 'Not enrolled or assignment not found');
      return ApiResponse.created(res, submission, 'Submission saved');
    } catch (err) {
      return ApiResponse.error(res, 'Failed to submit', 500);
    }
  },

  async submitTeacherAssignment(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const assignmentId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const submission = await assignmentsService.submitTeacherAssignment(
        req.user.id,
        assignmentId,
        req.body
      );
      if (!submission) return ApiResponse.forbidden(res, 'Not in class or assignment not found');
      return ApiResponse.created(res, submission, 'Submission saved');
    } catch (err) {
      return ApiResponse.error(res, 'Failed to submit', 500);
    }
  },
};
