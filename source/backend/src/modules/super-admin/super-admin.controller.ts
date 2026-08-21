import { Response } from 'express';
import fs from 'fs';
import { AuthRequest } from '../../middleware/auth';
import { ApiResponse } from '../../utils/apiResponse';
import { superAdminService } from './super-admin.service';
import { tenantHandoffService } from './tenant-handoff.service';

function qs(val: unknown): string | undefined {
  return typeof val === 'string' ? val : undefined;
}

export const superAdminController = {
  async getDashboardStats(_req: AuthRequest, res: Response) {
    try {
      const stats = await superAdminService.getDashboardStats();
      return ApiResponse.success(res, stats);
    } catch (error: any) {
      return ApiResponse.error(res, error.message);
    }
  },

  async listTenants(req: AuthRequest, res: Response) {
    try {
      const { page, limit, search, status } = req.query;
      const result = await superAdminService.listTenants({
        page: page ? Number(page) : undefined,
        limit: limit ? Number(limit) : undefined,
        search: qs(search),
        status: qs(status),
      });
      return ApiResponse.success(res, result);
    } catch (error: any) {
      return ApiResponse.error(res, error.message);
    }
  },

  async getTenant(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id);
      const tenant = await superAdminService.getTenant(id);
      return ApiResponse.success(res, tenant);
    } catch (error: any) {
      return ApiResponse.notFound(res, error.message);
    }
  },

  async createTenant(req: AuthRequest, res: Response) {
    try {
      const result = await superAdminService.createTenant(req.body);
      return ApiResponse.created(res, result, 'Platform created successfully');
    } catch (error: any) {
      return ApiResponse.badRequest(res, error.message);
    }
  },

  async updateTenant(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id);
      const tenant = await superAdminService.updateTenant(id, req.body);
      return ApiResponse.success(res, tenant, 'Platform updated successfully');
    } catch (error: any) {
      return ApiResponse.badRequest(res, error.message);
    }
  },

  async createTenantAdmin(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id);
      const { name, email, password } = req.body || {};
      const admin = await superAdminService.createTenantAdmin(id, { name, email, password });
      return ApiResponse.created(res, admin, 'Admin account created successfully');
    } catch (error: any) {
      return ApiResponse.badRequest(res, error.message);
    }
  },

  async toggleTenantStatus(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id);
      const tenant = await superAdminService.toggleTenantStatus(id);
      return ApiResponse.success(res, tenant, `Platform ${tenant.status === 'ACTIVE' ? 'activated' : 'deactivated'}`);
    } catch (error: any) {
      return ApiResponse.badRequest(res, error.message);
    }
  },

  async deleteTenant(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id);
      await superAdminService.deleteTenant(id);
      return ApiResponse.success(res, null, 'Platform deleted successfully');
    } catch (error: any) {
      return ApiResponse.badRequest(res, error.message);
    }
  },

  async getTenantConfig(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id);
      const config = await superAdminService.getTenantConfig(id);
      if (!config) return ApiResponse.notFound(res, 'Tenant not found');
      return ApiResponse.success(res, config);
    } catch (error: any) {
      return ApiResponse.error(res, error.message);
    }
  },

  async getTenantPaymentSettings(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id);
      const settings = await superAdminService.getTenantPaymentSettings(id);
      return ApiResponse.success(res, settings);
    } catch (error: any) {
      return ApiResponse.badRequest(res, error.message);
    }
  },

  async updateTenantPaymentSettings(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id);
      const settings = await superAdminService.updateTenantPaymentSettings(id, req.body || {});
      return ApiResponse.success(res, settings, 'Payment settings updated');
    } catch (error: any) {
      return ApiResponse.badRequest(res, error.message);
    }
  },

  async getSiteContent(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id);
      const content = await superAdminService.getSiteContent(id);
      return ApiResponse.success(res, content);
    } catch (error: any) {
      return ApiResponse.error(res, error.message);
    }
  },

  async updateSiteContent(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id);
      const content = await superAdminService.updateSiteContent(id, req.body);
      return ApiResponse.success(res, content, 'Site content updated');
    } catch (error: any) {
      return ApiResponse.badRequest(res, error.message);
    }
  },

  async generateAIContent(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id);
      const { openaiKey } = req.body || {};
      console.log(`[AI Controller] Generating content for tenant ${id}…`);
      const content = await superAdminService.generateAIContent(id, openaiKey);
      const keyCount = Object.keys(content).length;
      console.log(`[AI Controller] Done – returning ${keyCount} keys`);
      return ApiResponse.success(res, content, 'AI content generated successfully');
    } catch (error: any) {
      console.error('[AI Controller] Error:', error.message);
      return ApiResponse.badRequest(res, error.message);
    }
  },

  async generateAICourses(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id);
      const { openaiKey } = req.body || {};
      const courses = await superAdminService.generateAICourses(id, openaiKey);
      return ApiResponse.success(res, courses, 'AI courses generated successfully');
    } catch (error: any) {
      return ApiResponse.badRequest(res, error.message);
    }
  },

  async getTenantCategories(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id);
      const categories = await superAdminService.getTenantCategories(id);
      return ApiResponse.success(res, categories);
    } catch (error: any) {
      return ApiResponse.error(res, error.message);
    }
  },

  async addTenantCategory(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id);
      const { name, parentId, nameEn } = req.body;
      if (!name) return ApiResponse.badRequest(res, 'Category name is required');
      const category = await superAdminService.addTenantCategory(id, name, parentId, nameEn);
      return ApiResponse.created(res, category, 'Category added');
    } catch (error: any) {
      return ApiResponse.badRequest(res, error.message);
    }
  },

  async updateTenantCategory(req: AuthRequest, res: Response) {
    try {
      const categoryId = String(req.params.categoryId);
      const { name, nameEn, parentId } = req.body;
      const category = await superAdminService.updateTenantCategory(categoryId, { name, nameEn, parentId });
      return ApiResponse.success(res, category, 'Category updated');
    } catch (error: any) {
      return ApiResponse.badRequest(res, error.message);
    }
  },

  async deleteTenantCategory(req: AuthRequest, res: Response) {
    try {
      const categoryId = String(req.params.categoryId);
      await superAdminService.deleteTenantCategory(categoryId);
      return ApiResponse.success(res, null, 'Category deleted');
    } catch (error: any) {
      return ApiResponse.badRequest(res, error.message);
    }
  },

  async setDefaultTenant(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id);
      await superAdminService.setDefaultTenant(id);
      return ApiResponse.success(res, null, 'Default tenant updated');
    } catch (error: any) {
      return ApiResponse.badRequest(res, error.message);
    }
  },

  async uploadLogo(req: AuthRequest, res: Response) {
    try {
      const file = (req as AuthRequest & { file?: { filename: string } }).file;
      if (!file) return ApiResponse.badRequest(res, 'No file uploaded');
      const url = `/uploads/${file.filename}`;
      return ApiResponse.success(res, { url, path: url });
    } catch (error: any) {
      return ApiResponse.error(res, error.message);
    }
  },

  async addCustomDomain(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id);
      const { domain } = req.body;
      if (!domain) return ApiResponse.badRequest(res, 'Domain is required');
      const result = await superAdminService.addCustomDomain(id, domain);
      return ApiResponse.success(res, result, 'Custom domain added. Please configure DNS records.');
    } catch (error: any) {
      return ApiResponse.badRequest(res, error.message);
    }
  },

  async getCustomDomainInfo(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id);
      const result = await superAdminService.getCustomDomainInfo(id);
      return ApiResponse.success(res, result);
    } catch (error: any) {
      return ApiResponse.error(res, error.message);
    }
  },

  async verifyCustomDomain(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id);
      const result = await superAdminService.verifyCustomDomain(id);
      return ApiResponse.success(res, result);
    } catch (error: any) {
      return ApiResponse.badRequest(res, error.message);
    }
  },

  async removeCustomDomain(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id);
      const result = await superAdminService.removeCustomDomain(id);
      return ApiResponse.success(res, result, 'Custom domain removed');
    } catch (error: any) {
      return ApiResponse.badRequest(res, error.message);
    }
  },

  async getTenantPurchasePolicy(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id);
      const policy = await superAdminService.getPurchasePolicyForTenant(id);
      return ApiResponse.success(res, policy);
    } catch (error: any) {
      return ApiResponse.notFound(res, error.message);
    }
  },

  async updateTenantPurchasePolicy(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id);
      const policy = await superAdminService.updatePurchasePolicyForTenant(id, req.body);
      return ApiResponse.success(res, policy, 'Purchase policy updated for platform');
    } catch (error: any) {
      return ApiResponse.badRequest(res, error.message);
    }
  },

  async getTenantSessionSecurity(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id);
      const security = await superAdminService.getSessionSecurityForTenant(id);
      return ApiResponse.success(res, security);
    } catch (error: any) {
      return ApiResponse.notFound(res, error.message);
    }
  },

  async updateTenantSessionSecurity(req: AuthRequest, res: Response) {
    try {
      const id = String(req.params.id);
      const security = await superAdminService.updateSessionSecurityForTenant(id, req.body);
      return ApiResponse.success(res, security, 'Session security updated for platform');
    } catch (error: any) {
      return ApiResponse.badRequest(res, error.message);
    }
  },

  async exportTenantHandoff(req: AuthRequest, res: Response) {
    let cleanup: (() => Promise<void>) | undefined;
    try {
      const id = String(req.params.id);
      const result = await tenantHandoffService.exportHandoff(id);
      cleanup = result.cleanup;

      const { size } = await fs.promises.stat(result.zipPath);
      res.setHeader('Content-Type', 'application/zip');
      res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
      res.setHeader('Content-Length', String(size));
      res.setHeader('X-Accel-Buffering', 'no');

      await new Promise<void>((resolve, reject) => {
        const stream = fs.createReadStream(result.zipPath);
        const fail = (err: Error) => {
          stream.destroy();
          reject(err);
        };
        stream.on('error', fail);
        res.on('error', fail);
        res.on('finish', () => resolve());
        res.on('close', () => {
          stream.destroy();
          resolve();
        });
        stream.pipe(res);
      });
    } catch (error: any) {
      if (!res.headersSent) {
        return ApiResponse.error(res, error.message || 'Failed to export handoff package');
      }
    } finally {
      if (cleanup) await cleanup();
    }
  },
};