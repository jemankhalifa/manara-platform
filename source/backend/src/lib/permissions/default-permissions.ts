/** Default role-based access levels per module. Editable via Roles & Permissions UI after seed. */

export const ACCESS_LEVELS = ['full', 'view', 'own', 'none'] as const;
export type AccessLevel = (typeof ACCESS_LEVELS)[number];

export const RBAC_ROLES = ['Admin', 'Teacher', 'Student'] as const;
export type RbacRoleName = (typeof RBAC_ROLES)[number];

/** Module keys — must match Permission.name for rbac modules */
export const PERMISSION_MODULES = [
  'Categories',
  'Certificates',
  'Communities',
  'ComprehensiveExams',
  'Content',
  'ContentBank',
  'Coupons',
  'Courses',
  'Dashboard',
  'Enrollments',
  'Exams',
  'Files',
  'InstructorsTeachers',
  'Lessons',
  'Messages',
  'Notifications',
  'Parents',
  'QuestionBank',
  'Reports',
  'Reviews',
  'RolesPermissions',
  'Settings',
  'Store',
  'StoreOrders',
  'StudentRequests',
  'Students',
  'Users',
] as const;

export type PermissionModule = (typeof PERMISSION_MODULES)[number];

export type ModuleAccessMatrix = Record<
  PermissionModule,
  Record<RbacRoleName, AccessLevel>
>;

/** Default matrix — seed only; Super Admin can override via UI */
export const DEFAULT_PERMISSION_MATRIX: ModuleAccessMatrix = {
  Categories: { Admin: 'full', Teacher: 'view', Student: 'none' },
  Certificates: { Admin: 'full', Teacher: 'view', Student: 'own' },
  Communities: { Admin: 'full', Teacher: 'own', Student: 'own' },
  ComprehensiveExams: { Admin: 'full', Teacher: 'own', Student: 'own' },
  Content: { Admin: 'full', Teacher: 'own', Student: 'view' },
  ContentBank: { Admin: 'full', Teacher: 'view', Student: 'none' },
  Coupons: { Admin: 'full', Teacher: 'none', Student: 'own' },
  Courses: { Admin: 'full', Teacher: 'own', Student: 'view' },
  Dashboard: { Admin: 'full', Teacher: 'full', Student: 'full' },
  Enrollments: { Admin: 'full', Teacher: 'view', Student: 'own' },
  Exams: { Admin: 'full', Teacher: 'own', Student: 'own' },
  Files: { Admin: 'full', Teacher: 'own', Student: 'view' },
  InstructorsTeachers: { Admin: 'full', Teacher: 'none', Student: 'view' },
  Lessons: { Admin: 'full', Teacher: 'own', Student: 'view' },
  Messages: { Admin: 'full', Teacher: 'full', Student: 'full' },
  Notifications: { Admin: 'full', Teacher: 'full', Student: 'full' },
  Parents: { Admin: 'full', Teacher: 'own', Student: 'none' },
  QuestionBank: { Admin: 'full', Teacher: 'own', Student: 'none' },
  Reports: { Admin: 'full', Teacher: 'view', Student: 'view' },
  Reviews: { Admin: 'full', Teacher: 'own', Student: 'own' },
  RolesPermissions: { Admin: 'none', Teacher: 'none', Student: 'none' },
  Settings: { Admin: 'full', Teacher: 'none', Student: 'none' },
  Store: { Admin: 'full', Teacher: 'none', Student: 'view' },
  StoreOrders: { Admin: 'full', Teacher: 'none', Student: 'own' },
  StudentRequests: { Admin: 'full', Teacher: 'own', Student: 'own' },
  Students: { Admin: 'full', Teacher: 'view', Student: 'none' },
  Users: { Admin: 'full', Teacher: 'none', Student: 'none' },
};

/** RolesPermissions is always locked — cannot be granted to Admin/Teacher/Student */
export const LOCKED_NONE_MODULES: PermissionModule[] = ['RolesPermissions'];

export const ACCESS_LEVEL_RANK: Record<AccessLevel, number> = {
  none: 0,
  view: 1,
  own: 2,
  full: 3,
};

export function accessLevelMeets(actual: AccessLevel, required: AccessLevel): boolean {
  return ACCESS_LEVEL_RANK[actual] >= ACCESS_LEVEL_RANK[required];
}

export function permissionModuleKey(module: PermissionModule): string {
  return `rbac.${module}`;
}
