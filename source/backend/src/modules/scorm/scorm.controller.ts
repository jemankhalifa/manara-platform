import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { ApiResponse } from '../../utils/apiResponse';
import { scormService } from './scorm.service';
import { isScormEnabledForTenant } from '../../lib/scorm-feature';

export const scormController = {
  async upload(req: AuthRequest, res: Response) {
    try {
      if (!(await isScormEnabledForTenant())) {
        return ApiResponse.error(res, 'SCORM module is disabled for this tenant', 403);
      }
      if (!req.file) {
        return ApiResponse.error(res, 'SCORM zip file is required', 400);
      }
      const meta = await scormService.uploadPackage(req.file);
      return ApiResponse.success(res, meta, 'SCORM package uploaded');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'SCORM upload failed';
      return ApiResponse.error(res, msg, 400);
    }
  },

  async getState(req: AuthRequest, res: Response) {
    try {
      if (!(await isScormEnabledForTenant())) {
        return ApiResponse.error(res, 'SCORM module is disabled for this tenant', 403);
      }
      const lessonId = String(req.params.id || '');
      const userId = req.user!.id;
      const state = await scormService.getLearnerState(lessonId, userId);
      return ApiResponse.success(res, state);
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to load SCORM state';
      return ApiResponse.error(res, msg, 500);
    }
  },

  async commit(req: AuthRequest, res: Response) {
    try {
      if (!(await isScormEnabledForTenant())) {
        return ApiResponse.error(res, 'SCORM module is disabled for this tenant', 403);
      }
      const lessonId = String(req.params.id || '');
      const userId = req.user!.id;
      const cmi = (req.body?.cmi ?? {}) as Record<string, string>;
      const result = await scormService.commitLearnerState(lessonId, userId, cmi);
      return ApiResponse.success(res, result, 'SCORM progress saved');
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : 'Failed to save SCORM progress';
      return ApiResponse.error(res, msg, 500);
    }
  },
};
