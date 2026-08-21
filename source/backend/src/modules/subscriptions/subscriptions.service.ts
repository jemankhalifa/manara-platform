import prisma from '../../config/database';
import { getTenantId } from '../../config/tenant-context';
import { assertPurchaseModeEnabled } from '../../lib/platform-purchase-policy';
import {
  computeSubscriptionEndDate,
  getStudentAccessPolicy,
} from '../../lib/student-access-policy';
import { subscriptionAccessService } from './subscription-access.service';

export const subscriptionsService = {
  async listGlobalPlans(includeInactive = false) {
    const tenantId = getTenantId();
    return prisma.globalPlan.findMany({
      where: {
        ...(includeInactive ? {} : { isActive: true }),
        ...(tenantId ? { tenantId } : { tenantId: null }),
      },
      orderBy: [{ durationDays: 'asc' }, { createdAt: 'desc' }],
      include: {
        _count: {
          select: {
            subscriptions: {
              where: { status: 'ACTIVE', endDate: { gte: new Date() } },
            },
          },
        },
      },
    });
  },

  async createGlobalPlan(input: {
    name: string;
    description?: string | null;
    price: number;
    durationDays: number;
    isActive?: boolean;
  }) {
    const tenantId = getTenantId();
    return prisma.globalPlan.create({ data: { ...input, tenantId } });
  },

  async updateGlobalPlan(
    id: string,
    input: Partial<{ name: string; description: string | null; price: number; durationDays: number; isActive: boolean }>
  ) {
    return prisma.globalPlan.update({ where: { id }, data: input });
  },

  async deleteGlobalPlan(id: string) {
    return prisma.globalPlan.delete({ where: { id } });
  },

  async assignGlobalPlan(planId: string, studentId: string, startDate?: string) {
    const plan = await prisma.globalPlan.findUnique({ where: { id: planId } });
    if (!plan) throw new Error('Plan not found');
    const start = startDate ? new Date(startDate) : new Date();
    const policy = await getStudentAccessPolicy(plan.tenantId ?? getTenantId());
    return prisma.globalSubscription.create({
      data: {
        planId,
        studentId,
        tenantId: plan.tenantId ?? getTenantId() ?? undefined,
        startDate: start,
        endDate: computeSubscriptionEndDate(policy, plan.durationDays, start),
        status: 'ACTIVE',
      },
    });
  },

  async subscribeStudentToGlobalPlan(planId: string, studentId: string) {
    await assertPurchaseModeEnabled('subscriptions');
    const tenantId = getTenantId();
    const plan = await prisma.globalPlan.findFirst({
      where: {
        id: planId,
        isActive: true,
        ...(tenantId ? { tenantId } : { tenantId: null }),
      },
    });
    if (!plan) throw new Error('Global plan not found');
    const start = new Date();
    const policy = await getStudentAccessPolicy(plan.tenantId ?? tenantId);
    return prisma.globalSubscription.create({
      data: {
        planId: plan.id,
        studentId,
        tenantId,
        startDate: start,
        endDate: computeSubscriptionEndDate(policy, plan.durationDays, start),
        status: 'ACTIVE',
      },
    });
  },

  async listGlobalPlanSubscribers(planId: string) {
    const subscriptions = await prisma.globalSubscription.findMany({
      where: { planId },
      orderBy: { createdAt: 'desc' },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    const missingStudentIds = subscriptions
      .filter((s) => !s.student || !s.student.name || !s.student.email)
      .map((s) => s.studentId);

    if (missingStudentIds.length === 0) return subscriptions;

    const users = await prisma.user.findMany({
      where: { id: { in: Array.from(new Set(missingStudentIds)) } },
      select: { id: true, name: true, email: true },
    });
    const userMap = new Map(users.map((u) => [u.id, u]));

    return subscriptions.map((s) => {
      const fallback = userMap.get(s.studentId);
      if (!fallback) return s;
      return {
        ...s,
        student: {
          id: s.student?.id || fallback.id,
          name: s.student?.name || fallback.name,
          email: s.student?.email || fallback.email,
        },
      };
    });
  },

  async listCoursePlans(courseId: string, includeInactive = false) {
    return prisma.coursePlan.findMany({
      where: { courseId, ...(includeInactive ? {} : { isActive: true }) },
      orderBy: [{ durationDays: 'asc' }, { createdAt: 'desc' }],
      include: {
        _count: {
          select: {
            subscriptions: {
              where: { status: 'ACTIVE', endDate: { gte: new Date() } },
            },
          },
        },
      },
    });
  },

  async listAllCoursePlans(includeInactive = false) {
    return prisma.coursePlan.findMany({
      where: includeInactive ? undefined : { isActive: true },
      orderBy: [{ durationDays: 'asc' }, { createdAt: 'desc' }],
      include: {
        course: { select: { id: true, title: true } },
        _count: {
          select: {
            subscriptions: {
              where: { status: 'ACTIVE', endDate: { gte: new Date() } },
            },
          },
        },
      },
    });
  },

  async createCoursePlan(input: { courseId: string; name: string; price: number; durationDays: number; isActive?: boolean }) {
    return prisma.coursePlan.create({ data: input });
  },

  async updateCoursePlan(id: string, input: Partial<{ name: string; price: number; durationDays: number; isActive: boolean }>) {
    return prisma.coursePlan.update({ where: { id }, data: input });
  },

  async deleteCoursePlan(id: string) {
    return prisma.coursePlan.delete({ where: { id } });
  },

  async assignCoursePlan(planId: string, studentId: string, courseId: string, startDate?: string) {
    const plan = await prisma.coursePlan.findUnique({ where: { id: planId } });
    if (!plan) throw new Error('Plan not found');
    const start = startDate ? new Date(startDate) : new Date();
    const policy = await getStudentAccessPolicy(plan.tenantId ?? getTenantId());
    return prisma.courseSubscription.create({
      data: {
        planId,
        studentId,
        courseId,
        tenantId: plan.tenantId ?? getTenantId() ?? undefined,
        startDate: start,
        endDate: computeSubscriptionEndDate(policy, plan.durationDays, start),
        status: 'ACTIVE',
      },
    });
  },

  async subscribeStudentToCoursePlan(planId: string, studentId: string) {
    await assertPurchaseModeEnabled('subscriptions');
    const plan = await prisma.coursePlan.findUnique({ where: { id: planId } });
    if (!plan || !plan.isActive) throw new Error('Course plan not found');
    const start = new Date();
    const policy = await getStudentAccessPolicy(plan.tenantId ?? getTenantId());
    return prisma.courseSubscription.create({
      data: {
        planId: plan.id,
        studentId,
        courseId: plan.courseId,
        tenantId: plan.tenantId ?? getTenantId() ?? undefined,
        startDate: start,
        endDate: computeSubscriptionEndDate(policy, plan.durationDays, start),
        status: 'ACTIVE',
      },
    });
  },

  async listCoursePlanSubscribers(planId: string) {
    const subscriptions = await prisma.courseSubscription.findMany({
      where: { planId },
      orderBy: { createdAt: 'desc' },
      include: {
        student: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    });

    const missingStudentIds = subscriptions
      .filter((s) => !s.student || !s.student.name || !s.student.email)
      .map((s) => s.studentId);

    if (missingStudentIds.length === 0) return subscriptions;

    const users = await prisma.user.findMany({
      where: { id: { in: Array.from(new Set(missingStudentIds)) } },
      select: { id: true, name: true, email: true },
    });
    const userMap = new Map(users.map((u) => [u.id, u]));

    return subscriptions.map((s) => {
      const fallback = userMap.get(s.studentId);
      if (!fallback) return s;
      return {
        ...s,
        student: {
          id: s.student?.id || fallback.id,
          name: s.student?.name || fallback.name,
          email: s.student?.email || fallback.email,
        },
      };
    });
  },

  async getStudentSubscriptionState(studentId: string, courseId?: string) {
    await subscriptionAccessService.markExpiredSubscriptions();
    const now = new Date();
    const [globalSub, courseSub] = await Promise.all([
      prisma.globalSubscription.findFirst({
        where: { studentId, status: 'ACTIVE', endDate: { gte: now } },
        include: { plan: true },
        orderBy: { endDate: 'desc' },
      }),
      courseId
        ? prisma.courseSubscription.findFirst({
            where: { studentId, courseId, status: 'ACTIVE', endDate: { gte: now } },
            include: { plan: true },
            orderBy: { endDate: 'desc' },
          })
        : Promise.resolve(null),
    ]);

    return {
      hasGlobal: Boolean(globalSub),
      globalSubscription: globalSub,
      hasCourse: Boolean(courseSub),
      courseSubscription: courseSub,
    };
  },
};

