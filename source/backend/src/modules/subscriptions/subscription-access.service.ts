import prisma from '../../config/database';
import { getTenantId } from '../../config/tenant-context';
import { getTenantPurchasePolicy } from '../../lib/platform-purchase-policy';

export const subscriptionAccessService = {
  async isSubscriptionsFeatureEnabled(): Promise<boolean> {
    const tenantId = getTenantId();
    if (!tenantId) return false;
    const policy = await getTenantPurchasePolicy(tenantId);
    return policy.subscriptions_purchase_enabled === true;
  },

  async markExpiredSubscriptions(): Promise<void> {
    const now = new Date();
    await Promise.all([
      prisma.globalSubscription.updateMany({
        where: { status: 'ACTIVE', endDate: { lt: now } },
        data: { status: 'EXPIRED' },
      }),
      prisma.courseSubscription.updateMany({
        where: { status: 'ACTIVE', endDate: { lt: now } },
        data: { status: 'EXPIRED' },
      }),
    ]);
  },

  async hasActiveGlobalSubscription(userId: string): Promise<boolean> {
    await this.markExpiredSubscriptions();
    const now = new Date();
    const tenantId = getTenantId();
    const row = await prisma.globalSubscription.findFirst({
      where: {
        studentId: userId,
        status: 'ACTIVE',
        endDate: { gte: now },
        ...(tenantId ? { tenantId } : { tenantId: null }),
      },
      select: { id: true },
    });
    return Boolean(row);
  },

  async hasActiveCourseSubscription(userId: string, courseId: string): Promise<boolean> {
    await this.markExpiredSubscriptions();
    const now = new Date();
    const tenantId = getTenantId();
    const row = await prisma.courseSubscription.findFirst({
      where: {
        studentId: userId,
        courseId,
        status: 'ACTIVE',
        endDate: { gte: now },
        ...(tenantId ? { tenantId } : { tenantId: null }),
      },
      select: { id: true },
    });
    return Boolean(row);
  },

  async hasAccessToCourse(userId: string, courseId: string): Promise<boolean> {
    const [hasGlobal, hasCourse] = await Promise.all([
      this.hasActiveGlobalSubscription(userId),
      this.hasActiveCourseSubscription(userId, courseId),
    ]);
    return hasGlobal || hasCourse;
  },
};

