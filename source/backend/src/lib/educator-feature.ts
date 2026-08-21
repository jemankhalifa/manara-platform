import { Response, NextFunction } from 'express';
import prisma from '../config/database';
import { getTenantId } from '../config/tenant-context';
import { AuthRequest } from '../middleware/auth';
import { ApiResponse } from '../utils/apiResponse';

export type EducatorFeatureKey =
  | 'classes'
  | 'attendance'
  | 'schedule'
  | 'student_evaluations'
  | 'performance_reports'
  | 'assignments';

const DEFAULT_FEATURES: Record<string, boolean> = {
  classes: true,
  attendance: true,
  schedule: true,
  student_evaluations: true,
  performance_reports: true,
  assignments: true,
};

function parseFeatures(raw: string | null | undefined): Record<string, boolean> {
  if (!raw) return { ...DEFAULT_FEATURES };
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return { ...DEFAULT_FEATURES, ...(parsed as Record<string, boolean>) };
  } catch {
    return { ...DEFAULT_FEATURES };
  }
}

export async function isEducatorFeatureEnabled(
  feature: EducatorFeatureKey,
  tenantId?: string | null,
): Promise<boolean> {
  const id = tenantId ?? getTenantId();
  if (!id) return true;
  const tenant = await prisma.tenant.findUnique({
    where: { id },
    select: { features: true },
  });
  const features = parseFeatures(tenant?.features ?? null);
  return features[feature] === true;
}

export function requireEducatorFeature(feature: EducatorFeatureKey) {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (req.user?.role === 'SUPER_ADMIN') return next();
      const tenantId = req.user?.tenantId ?? getTenantId();
      const enabled = await isEducatorFeatureEnabled(feature, tenantId);
      if (!enabled) {
        return ApiResponse.forbidden(res, `Feature "${feature}" is disabled for this platform`);
      }
      return next();
    } catch {
      return ApiResponse.error(res, 'Failed to verify feature access', 500);
    }
  };
}
