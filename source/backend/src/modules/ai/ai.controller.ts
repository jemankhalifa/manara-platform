import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { ApiResponse } from '../../utils/apiResponse';
import { getTenantId } from '../../config/tenant-context';
import { aiService } from './ai.service';
import { getCurrentGoalsTargetsTenant } from '../../lib/goals-targets';
import { adminService } from '../admin/admin.service';

export const aiController = {
  async seraChat(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const tenantId = getTenantId();
      if (!tenantId || !req.user.tenantId || req.user.tenantId !== tenantId) {
        return ApiResponse.forbidden(res, 'Access denied for this platform');
      }

      const gtTenant = await getCurrentGoalsTargetsTenant();
      if (gtTenant) {
        const access = await adminService.getRecommendationAccess(req.user.id, req.user.role);
        if (!access.hasAccess) {
          return ApiResponse.forbidden(
            res,
            'AI chat is available during your free trial or after purchasing recommendations access.'
          );
        }
      }

      const message = typeof req.body?.message === 'string' ? req.body.message : '';
      const historyRaw: unknown[] = Array.isArray(req.body?.history) ? req.body.history : [];
      const history = historyRaw
        .filter((item): item is { role: 'user' | 'assistant'; content: string } =>
          !!item &&
          typeof item === 'object' &&
          typeof (item as { content?: unknown }).content === 'string' &&
          (((item as { role?: unknown }).role === 'user') || ((item as { role?: unknown }).role === 'assistant'))
        )
        .map((item) => ({ role: item.role, content: item.content }));

      if (!message.trim()) return ApiResponse.badRequest(res, 'Message is required');
      const data = await aiService.chatWithSera(message, history);
      return ApiResponse.success(res, data);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to process AI chat';
      return ApiResponse.badRequest(res, message);
    }
  },
};
