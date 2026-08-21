import { Response, NextFunction } from 'express';
import prisma from '../config/database';
import { getTenantId } from '../config/tenant-context';
import { ApiResponse } from '../utils/apiResponse';
import { AuthRequest } from '../middleware/auth';

export type ParentFeatureKey =
  | 'parent_dashboard'
  | 'parent_progress'
  | 'parent_attendance'
  | 'parent_grades'
  | 'parent_certificates'
  | 'parent_payments'
  | 'parent_upcoming_classes'
  | 'parent_notifications'
  | 'parent_whatsapp'
  | 'parent_reports'
  | 'parent_messages';

const DEFAULT_PARENT_FEATURES: Record<ParentFeatureKey, boolean> = {
  parent_dashboard: true,
  parent_progress: true,
  parent_attendance: true,
  parent_grades: true,
  parent_certificates: true,
  parent_payments: true,
  parent_upcoming_classes: true,
  parent_notifications: true,
  parent_whatsapp: true,
  parent_reports: true,
  parent_messages: true,
};

function parseFeatures(raw: string | null | undefined): Record<string, boolean> {
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, boolean>;
  } catch {
    return {};
  }
}

export async function isParentFeatureEnabledForTenant(
  tenantId: string | null | undefined,
  key: ParentFeatureKey,
): Promise<boolean> {
  const id = tenantId ?? getTenantId();
  if (!id) return DEFAULT_PARENT_FEATURES[key] !== false;

  const tenant = await prisma.tenant.findUnique({
    where: { id },
    select: { features: true },
  });
  const features = { ...DEFAULT_PARENT_FEATURES, ...parseFeatures(tenant?.features ?? null) };
  if (features.parent_dashboard === false) return false;
  return features[key] !== false;
}

export function requireParentFeature(key: ParentFeatureKey) {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      const tenantId = req.user?.tenantId ?? getTenantId();
      const enabled = await isParentFeatureEnabledForTenant(tenantId, key);
      if (!enabled) {
        return ApiResponse.forbidden(res, 'Parent dashboard feature is disabled for this platform');
      }
      next();
    } catch {
      return ApiResponse.error(res, 'Failed to verify parent feature access', 500);
    }
  };
}
