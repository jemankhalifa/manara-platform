import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { ApiResponse } from '../../utils/apiResponse';
import { portfolioService } from './portfolio.service';

export const portfolioController = {
  async listMine(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const projects = await portfolioService.listMyProjects(req.user.id);
      return ApiResponse.success(res, projects);
    } catch {
      return ApiResponse.error(res, 'Failed to list projects', 500);
    }
  },

  async listAdmin(req: AuthRequest, res: Response) {
    try {
      const { page, limit, total, data } = await portfolioService.listAdmin(
        req.query as Record<string, unknown>,
        {
          status: req.query.status as string | undefined,
          search: req.query.search as string | undefined,
        }
      );
      return ApiResponse.paginated(res, data, total, page, limit);
    } catch {
      return ApiResponse.error(res, 'Failed to list projects', 500);
    }
  },

  async create(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const body = req.body as { title?: string };
      if (!body?.title?.trim()) return ApiResponse.badRequest(res, 'Title is required');
      const project = await portfolioService.create(req.user.id, req.body);
      return ApiResponse.created(res, project, 'Project created');
    } catch {
      return ApiResponse.error(res, 'Failed to create project', 500);
    }
  },

  async updateMine(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const project = await portfolioService.updateOwn(req.user.id, id, req.body);
      if (!project) return ApiResponse.notFound(res, 'Project not found');
      return ApiResponse.success(res, project, 'Project updated');
    } catch {
      return ApiResponse.error(res, 'Failed to update project', 500);
    }
  },

  async updateAdmin(req: AuthRequest, res: Response) {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const project = await portfolioService.updateAdmin(id, req.body);
      if (!project) return ApiResponse.notFound(res, 'Project not found');
      return ApiResponse.success(res, project, 'Project updated');
    } catch {
      return ApiResponse.error(res, 'Failed to update project', 500);
    }
  },

  async deleteMine(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const ok = await portfolioService.deleteOwn(req.user.id, id);
      if (!ok) return ApiResponse.notFound(res, 'Project not found');
      return ApiResponse.success(res, null, 'Project deleted');
    } catch {
      return ApiResponse.error(res, 'Failed to delete project', 500);
    }
  },

  async deleteAdmin(req: AuthRequest, res: Response) {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const ok = await portfolioService.deleteAdmin(id);
      if (!ok) return ApiResponse.notFound(res, 'Project not found');
      return ApiResponse.success(res, null, 'Project deleted');
    } catch {
      return ApiResponse.error(res, 'Failed to delete project', 500);
    }
  },
};
