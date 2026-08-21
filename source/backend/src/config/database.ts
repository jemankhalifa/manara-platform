import { PrismaClient } from '@prisma/client';
import { getTenantId, isSuperAdminContext } from './tenant-context';

const TENANT_SCOPED_MODELS = new Set([
  'User',
  'Course',
  'Category',
  'CourseLevel',
  'Content',
  'PlatformSetting',
  'ContactMessage',
  'BrochureLead',
  'InstructorApplication',
  'ConsultationLead',
  'ActivityLog',
  'Coupon',
  'Certificate',
  'CertificateTemplate',
  'GlobalPlan',
  'GlobalSubscription',
  'CoursePlan',
  'CourseSubscription',
  'DemoClassSlot',
  'DemoClassBooking',
]);

const READ_ACTIONS = new Set([
  'findFirst',
  'findMany',
  'count',
  'aggregate',
  'groupBy',
]);

const WRITE_ACTIONS_WITH_WHERE = new Set([
  'update',
  'updateMany',
  'delete',
  'deleteMany',
]);

const BYPASS_TENANT_KEY = '__bypassTenant';

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
});

prisma.$use(async (params, next) => {
  if (!params.model || !TENANT_SCOPED_MODELS.has(params.model)) {
    return next(params);
  }

  if (isSuperAdminContext()) {
    return next(params);
  }

  if (params.args?.where?.[BYPASS_TENANT_KEY]) {
    delete params.args.where[BYPASS_TENANT_KEY];
    return next(params);
  }

  const tenantId = getTenantId();
  if (!tenantId) {
    return next(params);
  }

  if (READ_ACTIONS.has(params.action)) {
    params.args = params.args || {};
    const where = params.args.where || {};
    // Allow intentional platform-default reads (global rows use tenantId: null).
    if (Object.prototype.hasOwnProperty.call(where, 'tenantId') && where.tenantId === null) {
      return next(params);
    }
    params.args.where = { ...where, tenantId };
  }

  if (params.action === 'findUnique' || params.action === 'findUniqueOrThrow') {
    const where = params.args?.where || {};
    if (!where.id) {
      params.action = params.action === 'findUnique' ? 'findFirst' : 'findFirstOrThrow';
      params.args = params.args || {};
      params.args.where = { ...where, tenantId };
    }
  }

  if (params.action === 'create') {
    params.args = params.args || {};
    if (!params.args.data?.tenantId) {
      params.args.data = { ...params.args.data, tenantId };
    }
  }

  if (params.action === 'createMany') {
    params.args = params.args || {};
    if (Array.isArray(params.args.data)) {
      params.args.data = params.args.data.map((item: any) =>
        item.tenantId ? item : { ...item, tenantId }
      );
    }
  }

  if (WRITE_ACTIONS_WITH_WHERE.has(params.action)) {
    params.args = params.args || {};
    const where = params.args.where || {};
    if (!where.id) {
      params.args.where = { ...where, tenantId };
    }
  }

  return next(params);
});

export default prisma;

export const BYPASS_TENANT = { [BYPASS_TENANT_KEY]: true } as const;
