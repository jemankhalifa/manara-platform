import { Request, Response } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { ApiResponse } from '../../utils/apiResponse';
import { inquiriesService } from './inquiries.service';
import { parseInquiryFormsJson } from '../../lib/inquiry-forms';

export const inquiriesController = {
  async submit(req: Request, res: Response) {
    try {
      const formId = String(req.body?.formId ?? '').trim();
      const payload = req.body?.payload ?? req.body?.fields ?? req.body;
      if (!formId) return ApiResponse.badRequest(res, 'formId is required');
      if (!payload || typeof payload !== 'object') {
        return ApiResponse.badRequest(res, 'payload is required');
      }
      const { formId: _ignored, payload: nestedPayload, ...rest } = payload as Record<string, unknown>;
      const data =
        nestedPayload && typeof nestedPayload === 'object'
          ? (nestedPayload as Record<string, unknown>)
          : rest;

      const row = await inquiriesService.submitInquiry(formId, data);
      return ApiResponse.created(res, row, 'Inquiry submitted');
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string; errors?: Record<string, string> };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      if (e.statusCode === 404) return ApiResponse.notFound(res, e.message || 'Not found');
      if (e.statusCode === 400) {
        return res.status(400).json({
          success: false,
          message: e.message || 'Validation failed',
          errors: e.errors,
        });
      }
      return ApiResponse.error(res, 'Failed to submit inquiry', 500);
    }
  },

  async getAdminForms(_req: AuthRequest, res: Response) {
    try {
      const forms = await inquiriesService.getAdminForms();
      return ApiResponse.success(res, forms);
    } catch (err) {
      return ApiResponse.error(res, 'Failed to load inquiry forms', 500);
    }
  },

  async saveAdminForms(req: AuthRequest, res: Response) {
    try {
      const raw = req.body?.forms ?? req.body;
      const forms = parseInquiryFormsJson(raw);
      const saved = await inquiriesService.saveAdminForms(forms);
      return ApiResponse.success(res, saved, 'Inquiry forms saved');
    } catch (err) {
      return ApiResponse.error(res, 'Failed to save inquiry forms', 500);
    }
  },

  async listSubmissions(req: AuthRequest, res: Response) {
    try {
      const result = await inquiriesService.listSubmissions(req.query as Record<string, unknown>);
      return ApiResponse.paginated(res, result.data, result.total, result.page, result.limit);
    } catch (err) {
      return ApiResponse.error(res, 'Failed to list inquiry submissions', 500);
    }
  },

  async updateSubmissionStatus(req: AuthRequest, res: Response) {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const status = String(req.body?.status ?? '').trim();
      const notes = req.body?.notes != null ? String(req.body.notes) : undefined;
      if (!status) return ApiResponse.badRequest(res, 'status is required');
      const row = await inquiriesService.updateSubmissionStatus(id, status, notes);
      if (!row) return ApiResponse.notFound(res, 'Submission not found');
      return ApiResponse.success(res, row, 'Status updated');
    } catch (err) {
      return ApiResponse.error(res, 'Failed to update submission status', 500);
    }
  },
};
