import { Response, NextFunction } from 'express';
import prisma from '../config/database';
import { AuthRequest } from './auth';
import { ApiResponse } from '../utils/apiResponse';
import {
  accessLevelMeets,
  LOCKED_NONE_MODULES,
  permissionModuleKey,
  type AccessLevel,
  type PermissionModule,
} from '../lib/permissions/default-permissions';

const SUPER_ADMIN_ROLES = new Set(['SUPER_ADMIN', 'super_admin', 'Super Admin']);

function normalizeUserRole(role?: string | null): string {
  return String(role ?? '').trim();
}

function roleNameFromUser(userRole: string): string | null {
  const r = userRole.toLowerCase();
  if (r === 'admin') return 'Admin';
  if (r === 'teacher') return 'Teacher';
  if (r === 'student') return 'Student';
  return null;
}

export async function getUserModuleAccessLevel(
  userRole: string,
  module: PermissionModule
): Promise<AccessLevel> {
  if (SUPER_ADMIN_ROLES.has(userRole) || userRole === 'Super Admin') {
    return 'full';
  }

  const roleName = roleNameFromUser(userRole);
  if (!roleName) return 'none';

  if (LOCKED_NONE_MODULES.includes(module)) {
    return 'none';
  }

  const role = await prisma.role.findUnique({ where: { name: roleName } });
  if (!role) return 'none';

  const perm = await prisma.permission.findUnique({
    where: { name: permissionModuleKey(module) },
  });
  if (!perm) return 'none';

  const link = await prisma.rolePermission.findUnique({
    where: { roleId_permissionId: { roleId: role.id, permissionId: perm.id } },
  });

  return (link?.accessLevel ?? 'none') as AccessLevel;
}

export function requireModuleAccess(module: PermissionModule, minimum: AccessLevel = 'view') {
  return async (req: AuthRequest, res: Response, next: NextFunction) => {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const userRole = normalizeUserRole(req.user.role);
      if (SUPER_ADMIN_ROLES.has(userRole) || userRole === 'Super Admin') {
        return next();
      }
      const level = await getUserModuleAccessLevel(userRole, module);
      if (!accessLevelMeets(level, minimum)) {
        return ApiResponse.forbidden(res, `Insufficient access to ${module}`);
      }
      (req as AuthRequest & { moduleAccessLevel?: AccessLevel }).moduleAccessLevel = level;
      return next();
    } catch {
      return ApiResponse.error(res, 'Permission check failed', 500);
    }
  };
}

/** Prevent assigning RolesPermissions access to non–Super Admin roles */
export function sanitizeRolePermissionUpdate(
  roleName: string,
  module: PermissionModule,
  requestedLevel: AccessLevel
): AccessLevel {
  if (LOCKED_NONE_MODULES.includes(module) && roleName !== 'Super Admin') {
    return 'none';
  }
  return requestedLevel;
}
