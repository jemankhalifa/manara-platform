/**
 * Scheduled jobs for Goals Targets tenant only (trial expiry reminders).
 */
import prisma from '../config/database';
import {
  GOALS_TARGETS_SUBDOMAIN,
  GOALS_TARGETS_TRIAL_EXPIRY_WARNING_HOURS,
  getGoalsTargetsTrialPolicy,
  isGoalsTargetsTenantRecord,
} from '../lib/goals-targets';
import { computeTrialEndFromStart, resolveTrialStartDate } from '../services/goals-targets-trial.service';
import { notifyGoalsTargetsTrialExpiringSoon } from '../services/goals-targets-notifications.service';

const TRIAL_WARNING_TYPE = 'goals_targets_trial_expiring';

export async function runGoalsTargetsTrialExpiryReminders(): Promise<void> {
  const tenant = await prisma.tenant.findUnique({
    where: { subdomain: GOALS_TARGETS_SUBDOMAIN },
    select: { id: true, subdomain: true, name: true, customDomain: true, features: true },
  });
  if (!tenant || !isGoalsTargetsTenantRecord(tenant)) return;

  const tenantId = tenant.id;
  const now = new Date();
  const soonCutoff = new Date(now.getTime() + GOALS_TARGETS_TRIAL_EXPIRY_WARNING_HOURS * 60 * 60 * 1000);
  const trialPolicy = getGoalsTargetsTrialPolicy(tenant.features);

  const [students, activeSubs, alreadyNotified] = await Promise.all([
    prisma.user.findMany({
      where: { tenantId, role: 'STUDENT', status: 'ACTIVE' },
      select: {
        id: true,
        createdAt: true,
        recommendationTrialStartedAt: true,
        lastLoginAt: true,
      },
    }),
    prisma.globalSubscription.findMany({
      where: { tenantId, status: 'ACTIVE', endDate: { gte: now } },
      select: { studentId: true },
    }),
    prisma.notification.findMany({
      where: {
        type: TRIAL_WARNING_TYPE,
        createdAt: { gte: new Date(now.getTime() - 48 * 60 * 60 * 1000) },
        user: { tenantId },
      },
      select: { userId: true },
    }),
  ]);

  const subscribedIds = new Set(activeSubs.map((s) => s.studentId));
  const notifiedIds = new Set(alreadyNotified.map((n) => n.userId));

  for (const user of students) {
    if (subscribedIds.has(user.id) || notifiedIds.has(user.id)) continue;
    const trialStart = resolveTrialStartDate(user, trialPolicy);
    if (!trialStart) continue;
    const trialEndsAt = computeTrialEndFromStart(trialStart);
    if (trialEndsAt < now || trialEndsAt > soonCutoff) continue;

    await prisma.notification.create({
      data: {
        userId: user.id,
        title: 'Trial expiring (scheduled)',
        message: 'Goals Targets trial expiry reminder',
        type: TRIAL_WARNING_TYPE,
        channel: 'IN_APP',
        link: '/plans',
      },
    });
    await notifyGoalsTargetsTrialExpiringSoon(user.id, trialEndsAt, 'ar').catch(() => {});
  }
}

export function startGoalsTargetsScheduledJobs(): void {
  const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
  const run = () => {
    runGoalsTargetsTrialExpiryReminders().catch((err) => {
      console.error('[goals-targets-jobs] trial expiry reminders failed:', err);
    });
  };
  setTimeout(run, 60_000);
  setInterval(run, SIX_HOURS_MS);
}
