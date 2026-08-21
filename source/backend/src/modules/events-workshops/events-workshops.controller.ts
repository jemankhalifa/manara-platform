import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { ApiResponse } from '../../utils/apiResponse';
import { eventsWorkshopsService } from './events-workshops.service';

export const eventsWorkshopsController = {
  async listPublic(req: AuthRequest, res: Response) {
    try {
      const data = await eventsWorkshopsService.listPublic(req.query as Record<string, unknown>);
      return ApiResponse.success(res, data);
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      throw err;
    }
  },

  async getPublicBySlug(req: AuthRequest, res: Response) {
    try {
      const slug = String(req.params.slug ?? '');
      const event = await eventsWorkshopsService.getPublicBySlug(slug);
      if (!event) return ApiResponse.notFound(res, 'Event not found');
      return ApiResponse.success(res, event);
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      throw err;
    }
  },

  async register(req: AuthRequest, res: Response) {
    try {
      const slug = String(req.params.slug ?? '');
      const result = await eventsWorkshopsService.register(slug, {
        ...req.body,
        userId: req.user?.id ?? null,
      });
      return ApiResponse.success(res, result, result.message);
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      if (e.statusCode === 404) return ApiResponse.notFound(res, e.message || 'Not found');
      if (e.statusCode === 400) return ApiResponse.error(res, e.message || 'Bad request', 400);
      if (e.statusCode === 409) return ApiResponse.error(res, e.message || 'Conflict', 409);
      throw err;
    }
  },

  async listAdmin(req: AuthRequest, res: Response) {
    try {
      const data = await eventsWorkshopsService.listAdmin(req.query as Record<string, unknown>);
      return ApiResponse.success(res, data);
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      throw err;
    }
  },

  async getAdminById(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id ?? '');
      const event = await eventsWorkshopsService.getAdminById(id);
      if (!event) return ApiResponse.notFound(res, 'Event not found');
      return ApiResponse.success(res, event);
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      throw err;
    }
  },

  async create(req: AuthRequest, res: Response) {
    try {
      const event = await eventsWorkshopsService.create(req.body);
      return ApiResponse.success(res, event, 'Event created');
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
      const event = await eventsWorkshopsService.update(id, req.body);
      if (!event) return ApiResponse.notFound(res, 'Event not found');
      return ApiResponse.success(res, event, 'Event updated');
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      if (e.statusCode === 400) return ApiResponse.error(res, e.message || 'Bad request', 400);
      throw err;
    }
  },

  async remove(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id ?? '');
      const result = await eventsWorkshopsService.remove(id);
      if (!result) return ApiResponse.notFound(res, 'Event not found');
      return ApiResponse.success(res, result, 'Event deleted');
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      throw err;
    }
  },

  async listRegistrations(req: AuthRequest, res: Response) {
    try {
      const result = await eventsWorkshopsService.listRegistrations(
        req.query as Record<string, unknown>
      );
      return ApiResponse.success(res, result);
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      throw err;
    }
  },

  async updateRegistration(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id ?? '');
      const row = await eventsWorkshopsService.updateRegistration(id, req.body);
      if (!row) return ApiResponse.notFound(res, 'Registration not found');
      return ApiResponse.success(res, row, 'Registration updated');
    } catch (err: unknown) {
      const e = err as { statusCode?: number; message?: string };
      if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
      if (e.statusCode === 409) return ApiResponse.error(res, e.message || 'Conflict', 409);
      throw err;
    }
  },
};
