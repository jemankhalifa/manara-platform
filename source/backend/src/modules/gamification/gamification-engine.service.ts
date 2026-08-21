import prisma from '../../config/database';
import { getTenantId } from '../../config/tenant-context';
import { isGamificationEnabledForTenant } from '../../lib/gamification-feature';
import {
  computeLevel,
  getGamificationSettings,
  getXpAmountForAction,
} from '../../lib/gamification-settings';
import {
  XP_ONCE_PER_USER,
  type XpActionKey,
} from '../../lib/xp-action-rules';
import type { GamificationTriggerType, ChallengeType } from '@prisma/client';

export type GamificationEventType =
  | 'LESSON_COMPLETE'
  | 'COURSE_COMPLETE'
  | 'EXAM_PASS'
  | 'DAILY_LOGIN'
  | 'CERTIFICATE_EARNED';

export interface GamificationEventContext {
  tenantId?: string | null;
  lessonId?: string;
  courseId?: string;
  examId?: string;
  certificateId?: string;
}

function parseConfig(raw: string | null | undefined): Record<string, unknown> {
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return {};
  }
}

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function isSameDay(a: Date, b: Date): boolean {
  return startOfDay(a).getTime() === startOfDay(b).getTime();
}

function isYesterday(today: Date, prev: Date): boolean {
  const y = startOfDay(today);
  y.setDate(y.getDate() - 1);
  return startOfDay(prev).getTime() === y.getTime();
}

async function notifyUser(userId: string, title: string, message: string, link?: string) {
  await prisma.notification.create({
    data: {
      userId,
      title,
      message,
      type: 'gamification',
      link: link ?? '/dashboard/gamification',
    },
  });
}

async function getOrCreateProfile(userId: string, tenantId: string) {
  return prisma.userGamificationProfile.upsert({
    where: { userId_tenantId: { userId, tenantId } },
    create: { userId, tenantId, totalXp: 0, lifetimePoints: 0, availablePoints: 0, level: 1 },
    update: {},
  });
}

async function awardXpAndPoints(
  userId: string,
  tenantId: string,
  xp: number,
  points: number,
  actionType: string,
  referenceType?: string,
  referenceId?: string,
  metadata?: Record<string, unknown>,
) {
  if (xp <= 0 && points <= 0) return null;

  const profile = await getOrCreateProfile(userId, tenantId);
  const newTotalXp = profile.totalXp + xp;
  const newLifetimePoints = profile.lifetimePoints + points;
  const newPoints = profile.availablePoints + points;
  const newLevel = computeLevel(newTotalXp);

  await prisma.$transaction([
    prisma.userGamificationProfile.update({
      where: { id: profile.id },
      data: {
        totalXp: newTotalXp,
        lifetimePoints: newLifetimePoints,
        availablePoints: newPoints,
        level: newLevel,
      },
    }),
    prisma.gamificationActivityLog.create({
      data: {
        userId,
        tenantId,
        actionType,
        xpDelta: xp,
        pointsDelta: points,
        referenceType: referenceType ?? null,
        referenceId: referenceId ?? null,
        metadata: metadata ? JSON.stringify(metadata) : null,
      },
    }),
  ]);

  return {
    totalXp: newTotalXp,
    lifetimePoints: newLifetimePoints,
    availablePoints: newPoints,
    level: newLevel,
  };
}

async function awardBadge(userId: string, badgeId: string, tenantId: string) {
  const existing = await prisma.userBadge.findUnique({
    where: { userId_badgeId: { userId, badgeId } },
  });
  if (existing) return null;

  const badge = await prisma.gamificationBadge.findFirst({
    where: { id: badgeId, tenantId, isActive: true },
  });
  if (!badge) return null;

  await prisma.userBadge.create({
    data: { userId, badgeId },
  });

  if (badge.xpReward > 0 || badge.pointsReward > 0) {
    await awardXpAndPoints(
      userId,
      tenantId,
      badge.xpReward,
      badge.pointsReward,
      'BADGE_EARN',
      'badge',
      badgeId,
    );
  }

  await prisma.gamificationActivityLog.create({
    data: {
      userId,
      tenantId,
      actionType: 'BADGE_EARN',
      xpDelta: 0,
      pointsDelta: 0,
      referenceType: 'badge',
      referenceId: badgeId,
    },
  });

  await notifyUser(
    userId,
    'New badge earned!',
    `You earned the "${badge.name}" badge.`,
  );

  return badge;
}

async function checkBadgeTriggers(
  userId: string,
  tenantId: string,
  eventType: GamificationEventType,
  ctx: GamificationEventContext,
) {
  const badges = await prisma.gamificationBadge.findMany({
    where: { tenantId, isActive: true, triggerType: { not: 'MANUAL' } },
  });

  const earned = await prisma.userBadge.findMany({
    where: { userId, badge: { tenantId } },
    select: { badgeId: true },
  });
  const earnedSet = new Set(earned.map((b) => b.badgeId));

  const profile = await prisma.userGamificationProfile.findUnique({
    where: { userId_tenantId: { userId, tenantId } },
  });

  for (const badge of badges) {
    if (earnedSet.has(badge.id)) continue;
    const config = parseConfig(badge.triggerConfig);
    let match = false;

    switch (badge.triggerType as GamificationTriggerType) {
      case 'LESSON_COMPLETE': {
        if (eventType !== 'LESSON_COMPLETE') break;
        const count = Number(config.count ?? 1);
        const completed = await prisma.lessonProgress.count({
          where: { userId, completed: true },
        });
        match = completed >= count;
        break;
      }
      case 'COURSE_COMPLETE': {
        if (eventType !== 'COURSE_COMPLETE') break;
        const courseId = config.courseId as string | undefined;
        const count = Number(config.count ?? 1);
        if (courseId) {
          const en = await prisma.enrollment.findFirst({
            where: {
              userId,
              courseId,
              OR: [{ status: 'COMPLETED' }, { progress: { gte: 100 } }],
            },
          });
          match = Boolean(en);
        } else {
          const completed = await prisma.enrollment.count({
            where: {
              userId,
              OR: [{ status: 'COMPLETED' }, { progress: { gte: 100 } }],
            },
          });
          match = completed >= count;
        }
        break;
      }
      case 'EXAM_PASS':
        match = eventType === 'EXAM_PASS';
        break;
      case 'LOGIN_STREAK': {
        const days = Number(config.streakDays ?? 7);
        match = (profile?.currentStreak ?? 0) >= days;
        break;
      }
      case 'XP_THRESHOLD': {
        const required = Number(config.xpRequired ?? 100);
        match = (profile?.totalXp ?? 0) >= required;
        break;
      }
      case 'CHALLENGE_COMPLETE':
        break;
      default:
        break;
    }

    if (match) {
      await awardBadge(userId, badge.id, tenantId);
    }
  }
}

async function updateChallengeProgress(
  userId: string,
  tenantId: string,
  eventType: GamificationEventType,
  increment: number,
  settings: Awaited<ReturnType<typeof getGamificationSettings>>,
) {
  if (!settings.challenges_enabled || increment <= 0) return;

  const now = new Date();
  const challenges = await prisma.gamificationChallenge.findMany({
    where: {
      tenantId,
      status: 'ACTIVE',
      startsAt: { lte: now },
      endsAt: { gte: now },
    },
  });

  for (const challenge of challenges) {
    const typeMap: Record<GamificationEventType, ChallengeType | null> = {
      LESSON_COMPLETE: 'COMPLETE_LESSONS',
      COURSE_COMPLETE: 'COMPLETE_COURSES',
      EXAM_PASS: null,
      DAILY_LOGIN: 'LOGIN_STREAK',
      CERTIFICATE_EARNED: null,
    };

    let shouldIncrement = false;
    let delta = increment;

    if (challenge.type === 'EARN_XP' && increment > 0) {
      shouldIncrement = true;
      delta = increment;
    } else if (challenge.type === typeMap[eventType]) {
      shouldIncrement = true;
      delta = eventType === 'DAILY_LOGIN' ? 1 : 1;
    }

    if (!shouldIncrement) continue;

    const existing = await prisma.userChallengeProgress.findUnique({
      where: { userId_challengeId: { userId, challengeId: challenge.id } },
    });
    if (existing?.completedAt) continue;

    const currentValue = (existing?.currentValue ?? 0) + delta;
    const completed = currentValue >= challenge.targetValue;

    await prisma.userChallengeProgress.upsert({
      where: { userId_challengeId: { userId, challengeId: challenge.id } },
      create: {
        userId,
        challengeId: challenge.id,
        currentValue: Math.min(challenge.targetValue, currentValue),
        completedAt: completed ? now : null,
      },
      update: {
        currentValue: Math.min(challenge.targetValue, currentValue),
        completedAt: completed ? now : null,
      },
    });

    if (completed && !existing?.completedAt) {
      if (challenge.xpReward > 0 || challenge.pointsReward > 0) {
        await awardXpAndPoints(
          userId,
          tenantId,
          challenge.xpReward,
          challenge.pointsReward,
          'CHALLENGE_COMPLETE',
          'challenge',
          challenge.id,
        );
      }

      if (challenge.badgeId) {
        await awardBadge(userId, challenge.badgeId, tenantId);
      }

      await notifyUser(
        userId,
        'Challenge completed!',
        `You completed the challenge "${challenge.title}". Claim your reward in gamification.`,
      );
    }
  }
}

async function updateStreak(userId: string, tenantId: string) {
  const profile = await getOrCreateProfile(userId, tenantId);
  const now = new Date();
  let currentStreak = profile.currentStreak;
  let longestStreak = profile.longestStreak;

  if (!profile.lastActivityDate) {
    currentStreak = 1;
  } else if (isSameDay(now, profile.lastActivityDate)) {
    // same day — no streak change
  } else if (isYesterday(now, profile.lastActivityDate)) {
    currentStreak += 1;
  } else {
    currentStreak = 1;
  }

  longestStreak = Math.max(longestStreak, currentStreak);

  await prisma.userGamificationProfile.update({
    where: { id: profile.id },
    data: { currentStreak, longestStreak, lastActivityDate: now },
  });

  return currentStreak;
}

async function hasExistingActionAward(
  userId: string,
  tenantId: string,
  actionType: string,
  referenceId?: string,
) {
  const oncePerUser = XP_ONCE_PER_USER.includes(actionType as XpActionKey);
  if (oncePerUser) {
    return prisma.gamificationActivityLog.findFirst({
      where: { userId, tenantId, actionType },
    });
  }
  if (referenceId) {
    return prisma.gamificationActivityLog.findFirst({
      where: { userId, tenantId, actionType, referenceId },
    });
  }
  return null;
}

export const gamificationEngine = {
  async processAction(
    userId: string,
    actionKey: XpActionKey,
    ctx: {
      tenantId?: string | null;
      referenceId?: string;
      referenceType?: string;
      metadata?: Record<string, unknown>;
    } = {},
  ) {
    const tenantId = ctx.tenantId ?? getTenantId();
    if (!tenantId) return null;

    const enabled = await isGamificationEnabledForTenant(tenantId);
    if (!enabled) return null;

    const existing = await hasExistingActionAward(
      userId,
      tenantId,
      actionKey,
      ctx.referenceId,
    );
    if (existing) return null;

    const xp = await getXpAmountForAction(actionKey, tenantId);
    if (xp <= 0) return null;

    const result = await awardXpAndPoints(
      userId,
      tenantId,
      xp,
      xp,
      actionKey,
      ctx.referenceType,
      ctx.referenceId,
      ctx.metadata,
    );

    if (result) {
      const settings = await getGamificationSettings(tenantId);
      await updateChallengeProgress(userId, tenantId, 'LESSON_COMPLETE', xp, settings);
    }

    return result;
  },

  async processEvent(
    userId: string,
    eventType: GamificationEventType,
    ctx: GamificationEventContext = {},
  ) {
    const tenantId = ctx.tenantId ?? getTenantId();
    if (!tenantId) return;

    const enabled = await isGamificationEnabledForTenant(tenantId);
    if (!enabled) return;

    const settings = await getGamificationSettings(tenantId);

    const xpMap: Record<GamificationEventType, number> = {
      LESSON_COMPLETE: settings.xp_lesson_complete,
      COURSE_COMPLETE: settings.xp_course_complete,
      EXAM_PASS: settings.xp_exam_pass,
      DAILY_LOGIN: settings.xp_daily_login,
      CERTIFICATE_EARNED: settings.xp_certificate,
    };

    let xpToAward = xpMap[eventType] ?? 0;

    if (eventType === 'DAILY_LOGIN') {
      const todayStart = startOfDay(new Date());
      const existing = await prisma.gamificationActivityLog.findFirst({
        where: {
          userId,
          tenantId,
          actionType: 'DAILY_LOGIN',
          createdAt: { gte: todayStart },
        },
      });
      if (existing) return;
      await updateStreak(userId, tenantId);
    }

    if (xpToAward > 0) {
      await awardXpAndPoints(
        userId,
        tenantId,
        xpToAward,
        xpToAward,
        eventType,
        ctx.courseId ? 'course' : ctx.lessonId ? 'lesson' : undefined,
        ctx.courseId ?? ctx.lessonId ?? ctx.examId ?? ctx.certificateId,
        ctx as Record<string, unknown>,
      );
      await updateChallengeProgress(userId, tenantId, eventType, xpToAward, settings);
    } else if (eventType === 'LESSON_COMPLETE' || eventType === 'COURSE_COMPLETE' || eventType === 'DAILY_LOGIN') {
      await updateChallengeProgress(userId, tenantId, eventType, 1, settings);
    }

    if (eventType === 'COURSE_COMPLETE' && ctx.courseId) {
      await gamificationEngine.processAction(userId, 'COMPLETED_LEVEL', {
        tenantId,
        referenceId: ctx.courseId,
        referenceType: 'course',
      });
    }

    await checkBadgeTriggers(userId, tenantId, eventType, ctx);

    if (eventType === 'DAILY_LOGIN') {
      await checkBadgeTriggers(userId, tenantId, 'DAILY_LOGIN', ctx);
    }
  },

  async manualAwardBadge(userId: string, badgeId: string, tenantId?: string | null) {
    const tid = tenantId ?? getTenantId();
    if (!tid) throw Object.assign(new Error('Tenant required'), { statusCode: 400 });
    const enabled = await isGamificationEnabledForTenant(tid);
    if (!enabled) throw Object.assign(new Error('Gamification disabled'), { statusCode: 403 });
    return awardBadge(userId, badgeId, tid);
  },
};

/** Fire-and-forget wrapper for hooks in other services. */
export function triggerGamificationEvent(
  userId: string,
  eventType: GamificationEventType,
  ctx: GamificationEventContext = {},
) {
  gamificationEngine.processEvent(userId, eventType, ctx).catch((err) => {
    console.error('[gamification] processEvent failed:', err);
  });
}

/** Fire-and-forget wrapper for configurable XP actions. */
export function triggerGamificationAction(
  userId: string,
  actionKey: XpActionKey,
  ctx: {
    tenantId?: string | null;
    referenceId?: string;
    referenceType?: string;
    metadata?: Record<string, unknown>;
  } = {},
) {
  gamificationEngine.processAction(userId, actionKey, ctx).catch((err) => {
    console.error('[gamification] processAction failed:', err);
  });
}
