/**
 * Scheduled job: alert students + tenant admins when paid access ends soon.
 */
import prisma from '../config/database';
import { pickLocalizedPlanText } from '../lib/localized-plan-text';
import { getStudentAccessPolicy } from '../lib/student-access-policy';
import {
  notifyAccessEndingSoonAdmin,
  notifyAccessEndingSoonStudent,
} from '../services/notification.service';

const STUDENT_TYPE = 'access_ending_soon';
const ADMIN_TYPE = 'access_ending_soon_admin';
const DEDUPE_MS = 48 * 60 * 60 * 1000;

export async function runSubscriptionExpiryReminders(): Promise<void> {
  const tenants = await prisma.tenant.findMany({
    where: { status: 'ACTIVE' },
    select: { id: true },
  });

  for (const tenant of tenants) {
    try {
      await processTenant(tenant.id);
    } catch (err) {
      console.error(`[subscription-expiry-jobs] tenant ${tenant.id} failed:`, err);
    }
  }
}

async function processTenant(tenantId: string): Promise<void> {
  const policy = await getStudentAccessPolicy(tenantId);
  if (policy.mode !== 'monthly') return;

  const now = new Date();
  const soon = new Date(now);
  soon.setDate(soon.getDate() + policy.alertDays);
  const since = new Date(now.getTime() - DEDUPE_MS);

  const [globalSubs, courseSubs, enrollments, admins] = await Promise.all([
    prisma.globalSubscription.findMany({
      where: {
        tenantId,
        status: 'ACTIVE',
        endDate: { gte: now, lte: soon },
      },
      include: {
        student: { select: { id: true, name: true, email: true } },
        plan: { select: { name: true } },
      },
    }),
    prisma.courseSubscription.findMany({
      where: {
        tenantId,
        status: 'ACTIVE',
        endDate: { gte: now, lte: soon },
      },
      include: {
        student: { select: { id: true, name: true, email: true } },
        course: { select: { title: true, titleAr: true } },
        plan: { select: { name: true } },
      },
    }),
    prisma.enrollment.findMany({
      where: {
        status: 'ACTIVE',
        expiresAt: { gte: now, lte: soon },
        course: { tenantId },
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
        course: { select: { title: true, titleAr: true } },
      },
    }),
    prisma.user.findMany({
      where: { tenantId, role: 'ADMIN', status: 'ACTIVE' },
      select: { id: true },
    }),
  ]);

  type Item = {
    studentId: string;
    studentName: string;
    label: string;
    labelAr: string;
    endsAt: Date;
  };

  const items: Item[] = [
    ...globalSubs.map((s) => {
      const planEn = pickLocalizedPlanText(s.plan?.name, 'en');
      const planAr = pickLocalizedPlanText(s.plan?.name, 'ar');
      return {
        studentId: s.studentId,
        studentName: s.student?.name || s.student?.email || 'Student',
        label: planEn ? `Subscription: ${planEn}` : 'Platform subscription',
        labelAr: planAr ? `اشتراك: ${planAr}` : 'اشتراك المنصة',
        endsAt: s.endDate,
      };
    }),
    ...courseSubs.map((s) => {
      const planEn = pickLocalizedPlanText(s.plan?.name, 'en');
      const planAr = pickLocalizedPlanText(s.plan?.name, 'ar');
      return {
        studentId: s.studentId,
        studentName: s.student?.name || s.student?.email || 'Student',
        label: s.course?.title
          ? `Course: ${s.course.title}${planEn ? ` (${planEn})` : ''}`
          : 'Course subscription',
        labelAr: s.course?.titleAr || s.course?.title
          ? `دورة: ${s.course?.titleAr || s.course?.title}${planAr ? ` (${planAr})` : ''}`
          : 'اشتراك الدورة',
        endsAt: s.endDate,
      };
    }),
    ...enrollments.map((e) => ({
      studentId: e.userId,
      studentName: e.user?.name || e.user?.email || 'Student',
      label: e.course?.title ? `Course: ${e.course.title}` : 'Course access',
      labelAr: e.course?.titleAr || e.course?.title
        ? `دورة: ${e.course?.titleAr || e.course?.title}`
        : 'وصول الدورة',
      endsAt: e.expiresAt as Date,
    })),
  ];

  if (items.length === 0) return;

  const studentIds = Array.from(new Set(items.map((i) => i.studentId)));
  const [studentNotified, adminNotified] = await Promise.all([
    prisma.notification.findMany({
      where: {
        type: STUDENT_TYPE,
        createdAt: { gte: since },
        userId: { in: studentIds },
      },
      select: { userId: true },
    }),
    admins.length
      ? prisma.notification.findMany({
          where: {
            type: ADMIN_TYPE,
            createdAt: { gte: since },
            userId: { in: admins.map((a) => a.id) },
          },
          select: { userId: true },
        })
      : Promise.resolve([] as { userId: string }[]),
  ]);

  const notifiedStudents = new Set(studentNotified.map((n) => n.userId));
  const notifiedAdmins = new Set(adminNotified.map((n) => n.userId));

  // One student notification per student (soonest ending item)
  const byStudent = new Map<string, Item>();
  for (const item of items) {
    const prev = byStudent.get(item.studentId);
    if (!prev || item.endsAt < prev.endsAt) byStudent.set(item.studentId, item);
  }

  for (const item of byStudent.values()) {
    if (notifiedStudents.has(item.studentId)) continue;
    await notifyAccessEndingSoonStudent(
      item.studentId,
      item.label,
      item.labelAr,
      item.endsAt,
      'ar'
    ).catch(() => {});
  }

  const summaryCount = byStudent.size;
  const earliest = items.reduce((min, i) => (i.endsAt < min ? i.endsAt : min), items[0].endsAt);
  for (const admin of admins) {
    if (notifiedAdmins.has(admin.id)) continue;
    await notifyAccessEndingSoonAdmin(admin.id, summaryCount, earliest, 'ar').catch(() => {});
  }
}

export function startSubscriptionExpiryJobs(): void {
  const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
  const run = () => {
    runSubscriptionExpiryReminders().catch((err) => {
      console.error('[subscription-expiry-jobs] failed:', err);
    });
  };
  setTimeout(run, 90_000);
  setInterval(run, SIX_HOURS_MS);
}
