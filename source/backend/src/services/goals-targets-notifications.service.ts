/**
 * Email + in-app notifications for Goals Targets workflows only.
 */
import prisma from '../config/database';
import { getTenantId } from '../config/tenant-context';
import { sendEmail } from './email.service';
import { createNotification } from './notification.service';
import { getCurrentGoalsTargetsTenant } from '../lib/goals-targets';

async function assertGoalsTargetsContext(): Promise<boolean> {
  return Boolean(await getCurrentGoalsTargetsTenant());
}

export async function notifyGoalsTargetsTrialExpiringSoon(
  userId: string,
  trialEndsAt: Date,
  locale = 'ar'
): Promise<void> {
  if (!(await assertGoalsTargetsContext())) return;

  const endsLabel = trialEndsAt.toLocaleString(locale === 'ar' ? 'ar-EG' : 'en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  await createNotification({
    userId,
    title: 'Your 3-day recommendations trial ends soon',
    titleAr: 'تنتهي تجربة التوصيات المجانية (3 أيام) قريباً',
    message: `Your free trial ends on ${endsLabel}. Subscribe to keep access to member recommendations.`,
    messageAr: `تنتهي تجربتك المجانية في ${endsLabel}. اشترك للاستمرار في متابعة توصيات الأعضاء.`,
    type: 'warning',
    link: '/plans',
    sendEmail: true,
    locale,
  });
}

export async function notifyGoalsTargetsPaymentApproved(
  userId: string,
  amount: number,
  planName?: string | null,
  locale = 'ar'
): Promise<void> {
  if (!(await assertGoalsTargetsContext())) return;

  const planPart = planName
    ? locale === 'ar'
      ? ` — الخطة: ${planName}`
      : ` — Plan: ${planName}`
    : '';

  await createNotification({
    userId,
    title: 'Payment approved — access granted',
    titleAr: 'تمت الموافقة على الدفع — تم تفعيل الوصول',
    message: `Your payment of ${amount} was approved.${planPart} You now have full access to recommendations and your subscription.`,
    messageAr: `تمت الموافقة على دفعتك بقيمة ${amount}.${planPart} أصبح لديك وصول كامل للتوصيات والاشتراك.`,
    type: 'success',
    link: '/recommendations',
    sendEmail: true,
    locale,
  });
}

export async function notifyGoalsTargetsNewRecommendation(
  recommendationTitle: string,
  recommendationTitleAr?: string | null,
  slug?: string | null
): Promise<void> {
  const tenant = await getCurrentGoalsTargetsTenant();
  if (!tenant) return;

  const tenantId = getTenantId() ?? tenant.id;
  const link = slug ? `/recommendations#${slug}` : '/recommendations';

  const subscribers = await prisma.globalSubscription.findMany({
    where: { tenantId, status: 'ACTIVE', endDate: { gte: new Date() } },
    select: { studentId: true },
  });
  const subscriberIds = new Set(subscribers.map((s) => s.studentId));

  const students = await prisma.user.findMany({
    where: { tenantId, role: 'STUDENT', status: 'ACTIVE' },
    select: { id: true, email: true },
  });

  const titleEn = recommendationTitle;
  const titleAr = recommendationTitleAr || recommendationTitle;

  for (const student of students) {
    if (!subscriberIds.has(student.id)) continue;
    await createNotification({
      userId: student.id,
      title: `New recommendation: ${titleEn}`,
      titleAr: `توصية جديدة: ${titleAr}`,
      message: `A new trade recommendation was published on Goals Targets.`,
      messageAr: `تم نشر توصية تداول جديدة على Goals Targets.`,
      type: 'info',
      link,
      sendEmail: true,
      locale: 'ar',
    }).catch(() => {});
  }
}

export async function sendGoalsTargetsTestEmail(to: string): Promise<{ sent: boolean; error?: string }> {
  if (!(await assertGoalsTargetsContext())) {
    return { sent: false, error: 'Not a Goals Targets tenant context' };
  }
  return sendEmail({
    to,
    subject: 'Goals Targets — test email',
    text: 'SMTP is configured correctly for Goals Targets notifications.',
    html: '<p>SMTP is configured correctly for <strong>Goals Targets</strong> notifications.</p>',
  });
}
