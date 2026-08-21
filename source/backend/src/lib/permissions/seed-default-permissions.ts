import prisma from '../../config/database';
import {
  DEFAULT_PERMISSION_MATRIX,
  LOCKED_NONE_MODULES,
  PERMISSION_MODULES,
  permissionModuleKey,
  type AccessLevel,
  type RbacRoleName,
} from './default-permissions';

/**
 * Seeds rbac module permissions and default access levels for Admin, Teacher, Student.
 * Safe to run multiple times — upserts permissions and role links.
 */
export async function seedDefaultPermissions(): Promise<void> {
  for (const roleName of ['Admin', 'Teacher', 'Student'] as RbacRoleName[]) {
    await prisma.role.upsert({
      where: { name: roleName },
      update: { isSystem: true },
      create: { name: roleName, isSystem: true, description: `Default ${roleName} role` },
    });
  }

  for (const module of PERMISSION_MODULES) {
    const name = permissionModuleKey(module);
    await prisma.permission.upsert({
      where: { name },
      update: { module: 'rbac', action: module },
      create: { name, module: 'rbac', action: module },
    });
  }

  for (const roleName of ['Admin', 'Teacher', 'Student'] as RbacRoleName[]) {
    const role = await prisma.role.findUnique({ where: { name: roleName } });
    if (!role) continue;

    for (const module of PERMISSION_MODULES) {
      const permission = await prisma.permission.findUnique({
        where: { name: permissionModuleKey(module) },
      });
      if (!permission) continue;

      let level: AccessLevel = DEFAULT_PERMISSION_MATRIX[module][roleName];
      if (LOCKED_NONE_MODULES.includes(module)) {
        level = 'none';
      }

      const existing = await prisma.rolePermission.findUnique({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
      });

      if (existing) {
        if (LOCKED_NONE_MODULES.includes(module) && existing.accessLevel !== 'none') {
          await prisma.rolePermission.update({
            where: { id: existing.id },
            data: { accessLevel: 'none' },
          });
        }
        continue;
      }

      await prisma.rolePermission.create({
        data: {
          roleId: role.id,
          permissionId: permission.id,
          accessLevel: level,
        },
      });
    }
  }
}
