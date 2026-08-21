import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { ApiResponse } from '../../utils/apiResponse';
import { demoClassesService } from './demo-classes.service';

export const demoClassesController = {
  async listPublicSlots(req: AuthRequest, res: Response) {
    try {
      const courseId = String(req.params.courseId ?? '');
      const slots = await demoClassesService.listPublicSlots(courseId);
      if (slots === null) {
        return ApiResponse.notFound(res, 'Course not found');
      }
      return ApiResponse.success(res, slots);
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      throw err;
    }
  },

  async bookSlot(req: AuthRequest, res: Response) {
    try {
      const slotId = String(req.params.slotId ?? '');
      const courseId = String(req.params.courseId ?? '');
      const result = await demoClassesService.bookSlot(courseId, slotId, {
        ...req.body,
        userId: req.user?.id ?? null,
      });
      return ApiResponse.success(res, result, 'Booking confirmed');
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      if (e.statusCode === 404) return ApiResponse.notFound(res, e.message || 'Not found');
      if (e.statusCode === 409) return ApiResponse.error(res, e.message || 'Conflict', 409);
      throw err;
    }
  },

  async listAdminSlots(req: AuthRequest, res: Response) {
    try {
      const courseId = req.params.courseId ? String(req.params.courseId) : (req.query.courseId as string | undefined);
      const slots = await demoClassesService.listAdminSlots(courseId);
      return ApiResponse.success(res, slots);
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      throw err;
    }
  },

  async createSlot(req: AuthRequest, res: Response) {
    try {
      const courseId = String(req.params.courseId ?? '');
      const slot = await demoClassesService.createSlot(courseId, req.body, req.user?.id);
      return ApiResponse.success(res, slot, 'Slot created');
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      if (e.statusCode === 404) return ApiResponse.notFound(res, e.message || 'Not found');
      if (e.statusCode === 400) return ApiResponse.badRequest(res, e.message || 'Bad request');
      throw err;
    }
  },

  async updateSlot(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id ?? '');
      const slot = await demoClassesService.updateSlot(id, req.body);
      if (!slot) return ApiResponse.notFound(res, 'Slot not found');
      return ApiResponse.success(res, slot, 'Slot updated');
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      if (e.statusCode === 400) return ApiResponse.badRequest(res, e.message || 'Bad request');
      throw err;
    }
  },

  async cancelSlot(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id ?? '');
      const slot = await demoClassesService.cancelSlot(id);
      if (!slot) return ApiResponse.notFound(res, 'Slot not found');
      return ApiResponse.success(res, slot, 'Slot cancelled');
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      throw err;
    }
  },

  async listBookings(req: AuthRequest, res: Response) {
    try {
      const result = await demoClassesService.listBookings(req.query as Record<string, unknown>);
      return ApiResponse.success(res, result);
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      throw err;
    }
  },

  async updateBooking(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id ?? '');
      const row = await demoClassesService.updateBooking(id, req.body);
      if (!row) return ApiResponse.notFound(res, 'Booking not found');
      return ApiResponse.success(res, row, 'Booking updated');
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      if (e.statusCode === 409) return ApiResponse.error(res, e.message || 'Conflict', 409);
      throw err;
    }
  },
};
