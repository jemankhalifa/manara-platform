import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { ApiResponse } from '../../utils/apiResponse';
import { freeWorkshopService } from './free-workshop.service';

export const freeWorkshopController = {
  async listPublicSlots(_req: AuthRequest, res: Response) {
    try {
      const slots = await freeWorkshopService.listPublicSlots();
      return ApiResponse.success(res, slots);
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      throw err;
    }
  },

  async book(req: AuthRequest, res: Response) {
    try {
      const result = await freeWorkshopService.book(req.body);
      return ApiResponse.success(res, result, 'Booking confirmed');
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      if (e.statusCode === 404) return ApiResponse.notFound(res, e.message || 'Not found');
      if (e.statusCode === 400) return ApiResponse.badRequest(res, e.message || 'Bad request');
      if (e.statusCode === 409) return ApiResponse.error(res, e.message || 'Conflict', 409);
      throw err;
    }
  },

  async listAdminSlots(_req: AuthRequest, res: Response) {
    try {
      const slots = await freeWorkshopService.listAdminSlots();
      return ApiResponse.success(res, slots);
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      throw err;
    }
  },

  async createSlot(req: AuthRequest, res: Response) {
    try {
      const slot = await freeWorkshopService.createSlot(req.body, req.user?.id);
      return ApiResponse.success(res, slot, 'Slot created');
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      if (e.statusCode === 400) return ApiResponse.badRequest(res, e.message || 'Bad request');
      throw err;
    }
  },

  async updateSlot(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id ?? '');
      const slot = await freeWorkshopService.updateSlot(id, req.body);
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
      const slot = await freeWorkshopService.cancelSlot(id);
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
      const result = await freeWorkshopService.listBookings(req.query as Record<string, unknown>);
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
      const row = await freeWorkshopService.updateBooking(id, req.body);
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
