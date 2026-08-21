/**
 * Recommendations trial logic — Goals Targets tenant only.
 */
import prisma from '../config/database';
import { getTenantId } from '../config/tenant-context';
import {
  GOALS_TARGETS_TRIAL_DAYS,
  getCurrentGoalsTargetsTenant,
  getGoalsTargetsTrialPolicy,
  type GoalsTargetsTrialPolicy,
} from '../lib/goals-targets';

export function computeTrialEndFromStart(start: Date): Date {
  const end = new Date(start);
  end.setDate(end.getDate() + GOALS_TARGETS_TRIAL_DAYS);
  return end;
}

export function resolveTrialStartDate(user: {
  createdAt: Date;
  recommendationTrialStartedAt?: Date | null;
  lastLoginAt?: Date | null;
}, policy: GoalsTargetsTrialPolicy): Date | null {
  if (user.recommendationTrialStartedAt) {
    return user.recommendationTrialStartedAt;
  }
  if (policy === 'registration') {
    return user.createdAt;
  }
  if (policy === 'first_login') {
    return user.lastLoginAt ?? null;
  }
  return null;
}

export async function getGoalsTargetsTrialPolicyForCurrentTenant(): Promise<GoalsTargetsTrialPolicy> {
  const tenant = await getCurrentGoalsTargetsTenant();
  if (!tenant) return 'registration';
  return getGoalsTargetsTrialPolicy(tenant.features);
}

export async function maybeStartTrialOnFirstLogin(userId: string, hadPriorLogin: boolean): Promise<void> {
  const tenant = await getCurrentGoalsTargetsTenant();
  if (!tenant) return;
  const policy = getGoalsTargetsTrialPolicy(tenant.features);
  if (policy !== 'first_login' || hadPriorLogin) return;

  const tenantId = getTenantId();
  await prisma.user.updateMany({
    where: {
      id: userId,
      recommendationTrialStartedAt: null,
      ...(tenantId ? { tenantId } : {}),
    },
    data: { recommendationTrialStartedAt: new Date() },
  });
}

export async function startExplicitRecommendationTrial(userId: string): Promise<{ trialEndsAt: Date } | null> {
  const tenant = await getCurrentGoalsTargetsTenant();
  if (!tenant) return null;
  const policy = getGoalsTargetsTrialPolicy(tenant.features);
  if (policy !== 'explicit_opt_in') return null;

  const tenantId = getTenantId();
  const now = new Date();
  const user = await prisma.user.findFirst({
    where: tenantId ? { id: userId, tenantId } : { id: userId, tenantId: null },
    select: { id: true, recommendationTrialStartedAt: true },
  });
  if (!user) return null;

  const startedAt = user.recommendationTrialStartedAt ?? now;
  if (!user.recommendationTrialStartedAt) {
    await prisma.user.update({
      where: { id: userId },
      data: { recommendationTrialStartedAt: startedAt },
    });
  }
  return { trialEndsAt: computeTrialEndFromStart(startedAt) };
}
