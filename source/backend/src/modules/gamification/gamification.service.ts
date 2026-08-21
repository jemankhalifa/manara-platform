import prisma from '../../config/database';
import { getTenantId } from '../../config/tenant-context';
import { isGamificationEnabledForTenant } from '../../lib/gamification-feature';
import {
  DEFAULT_GAMIFICATION_SETTINGS,
  computeLevel,
  getGamificationSettings,
  getGamificationSettingsMap,
  getXpAmountForAction,
} from '../../lib/gamification-settings';
import {
  XP_ACTION_META,
  XP_ACTION_SETTING_KEY,
  type XpActionCategory,
  type XpActionKey,
} from '../../lib/xp-action-rules';
import { gamificationEngine } from './gamification-engine.service';
import { gradeInRange, parseStudentGrade } from '../../lib/student-grade';
import { hasMathapexStudentExperience } from '../../lib/mathapex-student-experience';

async function assertGamificationEnabled() {
  const enabled = await isGamificationEnabledForTenant();
  if (!enabled) {
    throw Object.assign(new Error('Gamification module is disabled for this platform'), {
      statusCode: 403,
    });
  }
}

function tenantWhere() {
  const tenantId = getTenantId();
  if (!tenantId) throw Object.assign(new Error('Tenant required'), { statusCode: 400 });
  return { tenantId };
}

function parseJson(raw: string | null | undefined): Record<string, unknown> | null {
  if (!raw) return null;
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    return null;
  }
}

async function isMathapexStudentExperienceEnabled(tenantId: string) {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: {
      id: true,
      subdomain: true,
      customDomain: true,
      name: true,
      features: true,
    },
  });
  return hasMathapexStudentExperience(tenant);
}

export async function seedDefaultBadges(tenantId: string) {
  const count = await prisma.gamificationBadge.count({ where: { tenantId } });
  if (count > 0) return;

  const defaults = [
    {
      name: 'First Lesson',
      nameAr: 'أول درس',
      description: 'Complete your first lesson',
      descriptionAr: 'أكمل أول درس لك',
      triggerType: 'LESSON_COMPLETE' as const,
      triggerConfig: JSON.stringify({ count: 1 }),
      xpReward: 10,
      pointsReward: 10,
      rarity: 'COMMON' as const,
      sortOrder: 1,
    },
    {
      name: 'Course Graduate',
      nameAr: 'خريج الدورة',
      description: 'Complete your first course',
      descriptionAr: 'أكمل أول دورة لك',
      triggerType: 'COURSE_COMPLETE' as const,
      triggerConfig: JSON.stringify({ count: 1 }),
      xpReward: 50,
      pointsReward: 50,
      rarity: 'RARE' as const,
      sortOrder: 2,
    },
    {
      name: 'Week Warrior',
      nameAr: 'محارب الأسبوع',
      description: 'Maintain a 7-day login streak',
      descriptionAr: 'حافظ على سلسلة تسجيل دخول لمدة 7 أيام',
      triggerType: 'LOGIN_STREAK' as const,
      triggerConfig: JSON.stringify({ streakDays: 7 }),
      xpReward: 30,
      pointsReward: 30,
      rarity: 'EPIC' as const,
      sortOrder: 3,
    },
    {
      name: 'Century Club',
      nameAr: 'نادي المئة',
      description: 'Earn 100 XP',
      descriptionAr: 'احصل على 100 نقطة خبرة',
      triggerType: 'XP_THRESHOLD' as const,
      triggerConfig: JSON.stringify({ xpRequired: 100 }),
      xpReward: 20,
      pointsReward: 20,
      rarity: 'COMMON' as const,
      sortOrder: 4,
    },
  ];

  await prisma.gamificationBadge.createMany({
    data: defaults.map((d) => ({ ...d, tenantId, isActive: true })),
  });
}

export const gamificationService = {
  async getProfile(userId: string) {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();

    let profile = await prisma.userGamificationProfile.findUnique({
      where: { userId_tenantId: { userId, tenantId } },
    });

    if (!profile) {
      profile = await prisma.userGamificationProfile.create({
        data: { userId, tenantId, totalXp: 0, lifetimePoints: 0, availablePoints: 0, level: 1 },
      });
    }

    const useLifetimePoints = await isMathapexStudentExperienceEnabled(tenantId);
    const rank = await prisma.userGamificationProfile.count({
      where: useLifetimePoints
        ? { tenantId, lifetimePoints: { gt: profile.lifetimePoints } }
        : { tenantId, totalXp: { gt: profile.totalXp } },
    });

    const recentActivity = await prisma.gamificationActivityLog.findMany({
      where: { userId, tenantId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    return {
      ...profile,
      rank: rank + 1,
      recentActivity,
    };
  },

  async getBadges(userId: string) {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();

    const badges = await prisma.gamificationBadge.findMany({
      where: { tenantId, isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });

    const earned = await prisma.userBadge.findMany({
      where: { userId, badge: { tenantId } },
      select: { badgeId: true, earnedAt: true },
    });
    const earnedMap = new Map(earned.map((e) => [e.badgeId, e.earnedAt]));

    return badges.map((b) => ({
      ...b,
      triggerConfig: parseJson(b.triggerConfig),
      earned: earnedMap.has(b.id),
      earnedAt: earnedMap.get(b.id) ?? null,
    }));
  },

  async getAchievements(userId: string) {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();

    const earned = await prisma.userBadge.findMany({
      where: { userId, badge: { tenantId } },
      include: { badge: true },
      orderBy: { earnedAt: 'desc' },
    });

    return earned.map((e) => ({
      id: e.id,
      earnedAt: e.earnedAt,
      badge: {
        ...e.badge,
        triggerConfig: parseJson(e.badge.triggerConfig),
      },
    }));
  },

  async getLeaderboard(userId: string | null, query: { period?: string; limit?: number; courseId?: string }) {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();
    const settings = await getGamificationSettings(tenantId);
    if (!settings.leaderboard_enabled) {
      throw Object.assign(new Error('Leaderboard is disabled'), { statusCode: 403 });
    }

    const limit = Math.min(query.limit ?? 50, 100);
    const period = query.period ?? 'all';
    const useLifetimePoints = await isMathapexStudentExperienceEnabled(tenantId);

    // Per-course peers for MathApex (and whenever courseId is provided).
    let courseScopedUserIds: string[] | null = null;
    let resolvedCourseId: string | null = query.courseId ?? null;
    if (useLifetimePoints || resolvedCourseId) {
      if (!resolvedCourseId && userId) {
        const firstEnroll = await prisma.enrollment.findFirst({
          where: { userId, status: { in: ['ACTIVE', 'COMPLETED'] } },
          orderBy: { createdAt: 'desc' },
          select: { courseId: true },
        });
        resolvedCourseId = firstEnroll?.courseId ?? null;
      }
      if (resolvedCourseId) {
        if (userId) {
          const selfEnrolled = await prisma.enrollment.findFirst({
            where: {
              userId,
              courseId: resolvedCourseId,
              status: { in: ['ACTIVE', 'COMPLETED'] },
            },
            select: { id: true },
          });
          if (!selfEnrolled) {
            throw Object.assign(new Error('Not enrolled in this course'), { statusCode: 403 });
          }
        }
        const peers = await prisma.enrollment.findMany({
          where: {
            courseId: resolvedCourseId,
            status: { in: ['ACTIVE', 'COMPLETED'] },
            user: { role: 'STUDENT', status: 'ACTIVE' },
          },
          select: { userId: true },
        });
        courseScopedUserIds = [...new Set(peers.map((p) => p.userId))];
      }
    }

    if (period === 'all') {
      const rows = await prisma.userGamificationProfile.findMany({
        where: {
          tenantId,
          ...(courseScopedUserIds
            ? { userId: { in: courseScopedUserIds.length ? courseScopedUserIds : ['__none__'] } }
            : {}),
        },
        orderBy: useLifetimePoints ? { lifetimePoints: 'desc' } : { totalXp: 'desc' },
        take: limit,
        include: { user: { select: { id: true, name: true, avatar: true } } },
      });
      return {
        courseId: resolvedCourseId,
        rows: rows.map((r, i) => ({
          rank: i + 1,
          userId: r.userId,
          name: r.user.name,
          avatar: r.user.avatar,
          totalXp: r.totalXp,
          lifetimePoints: r.lifetimePoints,
          availablePoints: r.availablePoints,
          level: r.level,
          isCurrentUser: userId === r.userId,
        })),
      };
    }

    const now = new Date();
    const since = new Date(now);
    if (period === 'week') since.setDate(since.getDate() - 7);
    else if (period === 'month') since.setMonth(since.getMonth() - 1);
    else since.setFullYear(1970);

    const aggregated = await prisma.gamificationActivityLog.groupBy({
      by: ['userId'],
      where: {
        ...(useLifetimePoints
          ? { tenantId, createdAt: { gte: since }, pointsDelta: { gt: 0 } }
          : { tenantId, createdAt: { gte: since }, xpDelta: { gt: 0 } }),
        ...(courseScopedUserIds
          ? { userId: { in: courseScopedUserIds.length ? courseScopedUserIds : ['__none__'] } }
          : {}),
      },
      _sum: { xpDelta: true, pointsDelta: true },
    });

    aggregated.sort((a, b) => {
      const bValue = useLifetimePoints ? b._sum.pointsDelta : b._sum.xpDelta;
      const aValue = useLifetimePoints ? a._sum.pointsDelta : a._sum.xpDelta;
      return (bValue ?? 0) - (aValue ?? 0);
    });
    const top = aggregated.slice(0, limit);

    const userIds = top.map((a) => a.userId);
    const users = await prisma.user.findMany({
      where: { id: { in: userIds } },
      select: { id: true, name: true, avatar: true },
    });
    const userMap = new Map(users.map((u) => [u.id, u]));

    return {
      courseId: resolvedCourseId,
      rows: top.map((a, i) => {
        const u = userMap.get(a.userId);
        return {
          rank: i + 1,
          userId: a.userId,
          name: u?.name ?? 'Unknown',
          avatar: u?.avatar ?? null,
          totalXp: a._sum.xpDelta ?? 0,
          lifetimePoints: a._sum.pointsDelta ?? 0,
          level: computeLevel(a._sum.xpDelta ?? 0),
          isCurrentUser: userId === a.userId,
        };
      }),
    };
  },

  async getPublicLeaderboard(query: { gradeFrom: number; gradeTo: number; limit?: number }) {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();
    const settings = await getGamificationSettings(tenantId);
    if (!settings.leaderboard_enabled) {
      throw Object.assign(new Error('Leaderboard is disabled'), { statusCode: 403 });
    }

    const { gradeFrom, gradeTo } = query;
    if (gradeFrom > gradeTo) {
      throw Object.assign(new Error('Invalid grade range'), { statusCode: 400 });
    }

    const limit = Math.min(query.limit ?? 10, 50);

    const rows = await prisma.userGamificationProfile.findMany({
      where: {
        tenantId,
        user: {
          role: 'STUDENT',
          status: 'ACTIVE',
        },
      },
      orderBy: { totalXp: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            avatar: true,
            studentProfile: { select: { grade: true } },
          },
        },
      },
    });

    const filtered = rows
      .map((r) => {
        const grade = parseStudentGrade(r.user.studentProfile?.grade);
        return { profile: r, grade };
      })
      .filter(({ grade }) => gradeInRange(grade, gradeFrom, gradeTo))
      .slice(0, limit);

    return filtered.map(({ profile: r, grade }, i) => ({
      rank: i + 1,
      name: r.user.name,
      avatar: r.user.avatar,
      totalXp: r.totalXp,
      level: r.level,
      grade,
    }));
  },

  async getChallenges(userId: string) {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();
    const settings = await getGamificationSettings(tenantId);
    if (!settings.challenges_enabled) {
      throw Object.assign(new Error('Challenges are disabled'), { statusCode: 403 });
    }

    const now = new Date();
    const challenges = await prisma.gamificationChallenge.findMany({
      where: {
        tenantId,
        status: 'ACTIVE',
        startsAt: { lte: now },
        endsAt: { gte: now },
      },
      orderBy: { endsAt: 'asc' },
    });

    const progress = await prisma.userChallengeProgress.findMany({
      where: { userId, challengeId: { in: challenges.map((c) => c.id) } },
    });
    const progressMap = new Map(progress.map((p) => [p.challengeId, p]));

    return challenges.map((c) => {
      const p = progressMap.get(c.id);
      return {
        ...c,
        targetConfig: parseJson(c.targetConfig),
        progress: p?.currentValue ?? 0,
        completed: Boolean(p?.completedAt),
        claimed: Boolean(p?.claimedAt),
        progressId: p?.id ?? null,
      };
    });
  },

  async claimChallenge(userId: string, challengeId: string) {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();

    const progress = await prisma.userChallengeProgress.findUnique({
      where: { userId_challengeId: { userId, challengeId } },
      include: { challenge: true },
    });

    if (!progress?.completedAt) {
      throw Object.assign(new Error('Challenge not completed'), { statusCode: 400 });
    }
    if (progress.claimedAt) {
      throw Object.assign(new Error('Already claimed'), { statusCode: 409 });
    }

    await prisma.userChallengeProgress.update({
      where: { id: progress.id },
      data: { claimedAt: new Date() },
    });

    return { success: true, challenge: progress.challenge };
  },

  async getRewards(userId: string) {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();
    const settings = await getGamificationSettings(tenantId);
    if (!settings.rewards_enabled) {
      throw Object.assign(new Error('Rewards are disabled'), { statusCode: 403 });
    }

    const profile = await prisma.userGamificationProfile.findUnique({
      where: { userId_tenantId: { userId, tenantId } },
    });

    const rewards = await prisma.gamificationReward.findMany({
      where: { tenantId, isActive: true },
      orderBy: { costPoints: 'asc' },
    });

    const claims = await prisma.userRewardClaim.findMany({
      where: { userId, rewardId: { in: rewards.map((r) => r.id) } },
      select: { rewardId: true },
    });
    const claimedSet = new Set(claims.map((c) => c.rewardId));

    return {
      availablePoints: profile?.availablePoints ?? 0,
      rewards: rewards.map((r) => ({
        ...r,
        rewardConfig: parseJson(r.rewardConfig),
        outOfStock: r.stock !== null && r.claimedCount >= r.stock,
        alreadyClaimed: claimedSet.has(r.id),
        canAfford: (profile?.availablePoints ?? 0) >= r.costPoints,
      })),
    };
  },

  async redeemReward(userId: string, rewardId: string) {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();
    const settings = await getGamificationSettings(tenantId);
    if (!settings.rewards_enabled) {
      throw Object.assign(new Error('Rewards are disabled'), { statusCode: 403 });
    }

    const reward = await prisma.gamificationReward.findFirst({
      where: { id: rewardId, tenantId, isActive: true },
    });
    if (!reward) throw Object.assign(new Error('Reward not found'), { statusCode: 404 });
    if (reward.stock !== null && reward.claimedCount >= reward.stock) {
      throw Object.assign(new Error('Out of stock'), { statusCode: 409 });
    }

    const profile = await prisma.userGamificationProfile.findUnique({
      where: { userId_tenantId: { userId, tenantId } },
    });
    if (!profile || profile.availablePoints < reward.costPoints) {
      throw Object.assign(new Error('Insufficient points'), { statusCode: 400 });
    }

    const config = parseJson(reward.rewardConfig) ?? {};
    let metadata: Record<string, unknown> = {};

    if (reward.type === 'COUPON' && config.couponId) {
      const coupon = await prisma.coupon.findFirst({
        where: { id: String(config.couponId), tenantId },
      });
      if (coupon) metadata = { couponCode: coupon.code, couponId: coupon.id };
    } else if (reward.type === 'POINTS_BONUS') {
      const bonus = Number(config.bonusPoints ?? 0);
      if (bonus > 0) {
        await prisma.userGamificationProfile.update({
          where: { id: profile.id },
          data: { availablePoints: { increment: bonus }, totalXp: { increment: bonus } },
        });
        metadata = { bonusPoints: bonus };
      }
    }

    await prisma.$transaction([
      prisma.userGamificationProfile.update({
        where: { id: profile.id },
        data: { availablePoints: { decrement: reward.costPoints } },
      }),
      prisma.gamificationReward.update({
        where: { id: reward.id },
        data: { claimedCount: { increment: 1 } },
      }),
      prisma.userRewardClaim.create({
        data: {
          userId,
          rewardId: reward.id,
          metadata: JSON.stringify(metadata),
        },
      }),
      prisma.gamificationActivityLog.create({
        data: {
          userId,
          tenantId,
          actionType: 'REWARD_REDEEM',
          xpDelta: 0,
          pointsDelta: -reward.costPoints,
          referenceType: 'reward',
          referenceId: reward.id,
        },
      }),
    ]);

    return { success: true, metadata };
  },

  // ---- Admin ----

  async listBadgesAdmin() {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();
    await seedDefaultBadges(tenantId);
    const badges = await prisma.gamificationBadge.findMany({
      where: { tenantId },
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      include: { _count: { select: { userBadges: true } } },
    });
    return badges.map((b) => ({ ...b, triggerConfig: parseJson(b.triggerConfig) }));
  },

  async createBadgeAdmin(data: Record<string, unknown>) {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();
    return prisma.gamificationBadge.create({
      data: {
        tenantId,
        name: String(data.name),
        nameAr: data.nameAr ? String(data.nameAr) : null,
        description: data.description ? String(data.description) : null,
        descriptionAr: data.descriptionAr ? String(data.descriptionAr) : null,
        iconUrl: data.iconUrl ? String(data.iconUrl) : null,
        triggerType: (data.triggerType as never) ?? 'MANUAL',
        triggerConfig: data.triggerConfig ? JSON.stringify(data.triggerConfig) : null,
        xpReward: Number(data.xpReward ?? 0),
        pointsReward: Number(data.pointsReward ?? 0),
        rarity: (data.rarity as never) ?? 'COMMON',
        isActive: data.isActive !== false,
        sortOrder: Number(data.sortOrder ?? 0),
      },
    });
  },

  async updateBadgeAdmin(id: string, data: Record<string, unknown>) {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();
    const existing = await prisma.gamificationBadge.findFirst({ where: { id, tenantId } });
    if (!existing) return null;

    return prisma.gamificationBadge.update({
      where: { id },
      data: {
        ...(data.name !== undefined ? { name: String(data.name) } : {}),
        ...(data.nameAr !== undefined ? { nameAr: data.nameAr ? String(data.nameAr) : null } : {}),
        ...(data.description !== undefined ? { description: data.description ? String(data.description) : null } : {}),
        ...(data.descriptionAr !== undefined ? { descriptionAr: data.descriptionAr ? String(data.descriptionAr) : null } : {}),
        ...(data.iconUrl !== undefined ? { iconUrl: data.iconUrl ? String(data.iconUrl) : null } : {}),
        ...(data.triggerType !== undefined ? { triggerType: data.triggerType as never } : {}),
        ...(data.triggerConfig !== undefined ? { triggerConfig: data.triggerConfig ? JSON.stringify(data.triggerConfig) : null } : {}),
        ...(data.xpReward !== undefined ? { xpReward: Number(data.xpReward) } : {}),
        ...(data.pointsReward !== undefined ? { pointsReward: Number(data.pointsReward) } : {}),
        ...(data.rarity !== undefined ? { rarity: data.rarity as never } : {}),
        ...(data.isActive !== undefined ? { isActive: Boolean(data.isActive) } : {}),
        ...(data.sortOrder !== undefined ? { sortOrder: Number(data.sortOrder) } : {}),
      },
    });
  },

  async deleteBadgeAdmin(id: string) {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();
    const existing = await prisma.gamificationBadge.findFirst({ where: { id, tenantId } });
    if (!existing) return false;
    await prisma.gamificationBadge.delete({ where: { id } });
    return true;
  },

  async listChallengesAdmin() {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();
    const rows = await prisma.gamificationChallenge.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      include: { badge: { select: { id: true, name: true } }, _count: { select: { progress: true } } },
    });
    return rows.map((r) => ({ ...r, targetConfig: parseJson(r.targetConfig) }));
  },

  async createChallengeAdmin(data: Record<string, unknown>) {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();
    return prisma.gamificationChallenge.create({
      data: {
        tenantId,
        title: String(data.title),
        titleAr: data.titleAr ? String(data.titleAr) : null,
        description: data.description ? String(data.description) : null,
        descriptionAr: data.descriptionAr ? String(data.descriptionAr) : null,
        type: (data.type as never) ?? 'EARN_XP',
        targetValue: Number(data.targetValue ?? 1),
        targetConfig: data.targetConfig ? JSON.stringify(data.targetConfig) : null,
        xpReward: Number(data.xpReward ?? 0),
        pointsReward: Number(data.pointsReward ?? 0),
        badgeId: data.badgeId ? String(data.badgeId) : null,
        startsAt: new Date(String(data.startsAt)),
        endsAt: new Date(String(data.endsAt)),
        status: (data.status as never) ?? 'DRAFT',
      },
    });
  },

  async updateChallengeAdmin(id: string, data: Record<string, unknown>) {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();
    const existing = await prisma.gamificationChallenge.findFirst({ where: { id, tenantId } });
    if (!existing) return null;

    return prisma.gamificationChallenge.update({
      where: { id },
      data: {
        ...(data.title !== undefined ? { title: String(data.title) } : {}),
        ...(data.titleAr !== undefined ? { titleAr: data.titleAr ? String(data.titleAr) : null } : {}),
        ...(data.description !== undefined ? { description: data.description ? String(data.description) : null } : {}),
        ...(data.descriptionAr !== undefined ? { descriptionAr: data.descriptionAr ? String(data.descriptionAr) : null } : {}),
        ...(data.type !== undefined ? { type: data.type as never } : {}),
        ...(data.targetValue !== undefined ? { targetValue: Number(data.targetValue) } : {}),
        ...(data.targetConfig !== undefined ? { targetConfig: data.targetConfig ? JSON.stringify(data.targetConfig) : null } : {}),
        ...(data.xpReward !== undefined ? { xpReward: Number(data.xpReward) } : {}),
        ...(data.pointsReward !== undefined ? { pointsReward: Number(data.pointsReward) } : {}),
        ...(data.badgeId !== undefined ? { badgeId: data.badgeId ? String(data.badgeId) : null } : {}),
        ...(data.startsAt !== undefined ? { startsAt: new Date(String(data.startsAt)) } : {}),
        ...(data.endsAt !== undefined ? { endsAt: new Date(String(data.endsAt)) } : {}),
        ...(data.status !== undefined ? { status: data.status as never } : {}),
      },
    });
  },

  async deleteChallengeAdmin(id: string) {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();
    const existing = await prisma.gamificationChallenge.findFirst({ where: { id, tenantId } });
    if (!existing) return false;
    await prisma.gamificationChallenge.delete({ where: { id } });
    return true;
  },

  async listRewardsAdmin() {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();
    const rows = await prisma.gamificationReward.findMany({
      where: { tenantId },
      orderBy: { createdAt: 'desc' },
      include: { _count: { select: { claims: true } } },
    });
    return rows.map((r) => ({ ...r, rewardConfig: parseJson(r.rewardConfig) }));
  },

  async createRewardAdmin(data: Record<string, unknown>) {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();
    return prisma.gamificationReward.create({
      data: {
        tenantId,
        title: String(data.title),
        titleAr: data.titleAr ? String(data.titleAr) : null,
        description: data.description ? String(data.description) : null,
        descriptionAr: data.descriptionAr ? String(data.descriptionAr) : null,
        type: (data.type as never) ?? 'CUSTOM',
        costPoints: Number(data.costPoints ?? 0),
        rewardConfig: data.rewardConfig ? JSON.stringify(data.rewardConfig) : null,
        stock: data.stock != null ? Number(data.stock) : null,
        isActive: data.isActive !== false,
      },
    });
  },

  async updateRewardAdmin(id: string, data: Record<string, unknown>) {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();
    const existing = await prisma.gamificationReward.findFirst({ where: { id, tenantId } });
    if (!existing) return null;

    return prisma.gamificationReward.update({
      where: { id },
      data: {
        ...(data.title !== undefined ? { title: String(data.title) } : {}),
        ...(data.titleAr !== undefined ? { titleAr: data.titleAr ? String(data.titleAr) : null } : {}),
        ...(data.description !== undefined ? { description: data.description ? String(data.description) : null } : {}),
        ...(data.descriptionAr !== undefined ? { descriptionAr: data.descriptionAr ? String(data.descriptionAr) : null } : {}),
        ...(data.type !== undefined ? { type: data.type as never } : {}),
        ...(data.costPoints !== undefined ? { costPoints: Number(data.costPoints) } : {}),
        ...(data.rewardConfig !== undefined ? { rewardConfig: data.rewardConfig ? JSON.stringify(data.rewardConfig) : null } : {}),
        ...(data.stock !== undefined ? { stock: data.stock != null ? Number(data.stock) : null } : {}),
        ...(data.isActive !== undefined ? { isActive: Boolean(data.isActive) } : {}),
      },
    });
  },

  async deleteRewardAdmin(id: string) {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();
    const existing = await prisma.gamificationReward.findFirst({ where: { id, tenantId } });
    if (!existing) return false;
    await prisma.gamificationReward.delete({ where: { id } });
    return true;
  },

  async getStatsAdmin() {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();

    const [profiles, badges, challenges, rewards, recentLogs] = await Promise.all([
      prisma.userGamificationProfile.count({ where: { tenantId } }),
      prisma.gamificationBadge.count({ where: { tenantId, isActive: true } }),
      prisma.gamificationChallenge.count({ where: { tenantId, status: 'ACTIVE' } }),
      prisma.gamificationReward.count({ where: { tenantId, isActive: true } }),
      prisma.gamificationActivityLog.count({
        where: { tenantId, createdAt: { gte: new Date(Date.now() - 7 * 86400000) } },
      }),
    ]);

    return { profiles, badges, activeChallenges: challenges, rewards, weeklyActivity: recentLogs };
  },

  async getSettingsAdmin() {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();
    await seedDefaultBadges(tenantId);
    const settings = await getGamificationSettings(tenantId);
    const map = await getGamificationSettingsMap(tenantId);
    let examPointsPerCorrect = '1';
    if (tenantId) {
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        select: { features: true },
      });
      try {
        const features = tenant?.features ? JSON.parse(tenant.features) : {};
        if (features?.exam_points_per_correct_answer != null) {
          examPointsPerCorrect = String(features.exam_points_per_correct_answer);
        }
      } catch {
        /* ignore */
      }
    }
    return {
      ...settings,
      ...Object.fromEntries(
        Object.entries(map).filter(([k]) => k.startsWith('xp_')),
      ),
      exam_points_per_correct_answer: examPointsPerCorrect,
    };
  },

  async getSettingsInstructor() {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();
    if (!(await isMathapexStudentExperienceEnabled(tenantId))) {
      throw Object.assign(new Error('MathApex student experience is not enabled'), {
        statusCode: 403,
      });
    }
    return this.getSettingsAdmin();
  },

  async updateSettingsAdmin(data: Record<string, string>) {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();

    for (const [key, value] of Object.entries(data)) {
      if (key === 'exam_points_per_correct_answer') continue;
      if (!DEFAULT_GAMIFICATION_SETTINGS[key]) continue;
      await prisma.platformSetting.upsert({
        where: { key_tenantId: { key, tenantId } },
        create: { key, value: String(value), group: 'gamification', tenantId },
        update: { value: String(value) },
      });
    }

    if (data.exam_points_per_correct_answer != null && tenantId) {
      const safe = Math.max(0, Math.floor(Number(data.exam_points_per_correct_answer) || 0));
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
        select: { features: true },
      });
      let features: Record<string, unknown> = {};
      try {
        features = tenant?.features ? JSON.parse(tenant.features) : {};
      } catch {
        features = {};
      }
      features.exam_points_per_correct_answer = safe;
      await prisma.tenant.update({
        where: { id: tenantId },
        data: { features: JSON.stringify(features) },
      });
    }

    return this.getSettingsAdmin();
  },

  async updateSettingsInstructor(data: Record<string, string>) {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();
    if (!(await isMathapexStudentExperienceEnabled(tenantId))) {
      throw Object.assign(new Error('MathApex student experience is not enabled'), {
        statusCode: 403,
      });
    }
    return this.updateSettingsAdmin(data);
  },

  async manualAwardBadgeAdmin(userId: string, badgeId: string) {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();
    const badge = await prisma.gamificationBadge.findFirst({ where: { id: badgeId, tenantId } });
    if (!badge) throw Object.assign(new Error('Badge not found'), { statusCode: 404 });
    return gamificationEngine.manualAwardBadge(userId, badgeId, tenantId);
  },

  async manualAwardPoints(
    actor: { id: string; role: string },
    userId: string,
    points: number,
    reason: string,
  ) {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();
    if (!(await isMathapexStudentExperienceEnabled(tenantId))) {
      throw Object.assign(new Error('MathApex student experience is not enabled'), {
        statusCode: 403,
      });
    }

    const student = await prisma.user.findFirst({
      where: { id: userId, tenantId, role: 'STUDENT', status: 'ACTIVE' },
      select: { id: true },
    });
    if (!student) throw Object.assign(new Error('Student not found'), { statusCode: 404 });

    if (actor.role === 'TEACHER' || actor.role === 'INSTRUCTOR') {
      const [courseAssigned, classAssigned] = await Promise.all([
        prisma.enrollment.findFirst({
          where: {
            userId,
            course: { instructorId: actor.id },
          },
          select: { id: true },
        }),
        prisma.classStudent.findFirst({
          where: {
            studentId: userId,
            class: { teacherId: actor.id },
            status: 'active',
          },
          select: { id: true },
        }),
      ]);
      if (!courseAssigned && !classAssigned) {
        throw Object.assign(new Error('You can award points only to assigned students'), {
          statusCode: 403,
        });
      }
    }

    const safePoints = Math.max(1, Math.floor(points));
    const profile = await prisma.$transaction(async (tx) => {
      const updated = await tx.userGamificationProfile.upsert({
        where: { userId_tenantId: { userId, tenantId } },
        create: {
          userId,
          tenantId,
          lifetimePoints: safePoints,
          availablePoints: safePoints,
        },
        update: {
          lifetimePoints: { increment: safePoints },
          availablePoints: { increment: safePoints },
        },
      });
      await tx.gamificationActivityLog.create({
        data: {
          userId,
          tenantId,
          actionType: 'MANUAL_POINTS_AWARD',
          pointsDelta: safePoints,
          actorId: actor.id,
          actorRole: actor.role,
          reason: reason.trim(),
          referenceType: 'MANUAL_AWARD',
        },
      });
      return updated;
    });

    return {
      userId,
      awardedPoints: safePoints,
      lifetimePoints: profile.lifetimePoints,
      availablePoints: profile.availablePoints,
      reason: reason.trim(),
    };
  },

  async getLeaderboardAdmin(query: { period?: string; limit?: number; courseId?: string }) {
    const data = await this.getLeaderboard(null, query);
    return Array.isArray(data) ? data : data.rows;
  },

  async getXpRules() {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();
    const settings = await getGamificationSettingsMap(tenantId);

    const categories: Record<XpActionCategory, string> = {
      learning: 'Learning & participation',
      sessions: 'Attending sessions',
      community: 'Community participation',
      renewal: 'Renewal rewards',
      quiz: 'Quiz bonus',
    };

    const rules = (Object.keys(XP_ACTION_META) as XpActionKey[]).map((actionKey) => {
      const meta = XP_ACTION_META[actionKey];
      const settingKey = XP_ACTION_SETTING_KEY[actionKey];
      const xp = Number(settings[settingKey] ?? 0);
      return {
        actionKey,
        category: meta.category,
        categoryLabel: categories[meta.category],
        labelEn: meta.labelEn,
        labelAr: meta.labelAr,
        xp,
      };
    });

    return { rules };
  },

  async claimAction(userId: string, action: XpActionKey, referenceId: string) {
    await assertGamificationEnabled();
    const { tenantId } = tenantWhere();

    const result = await gamificationEngine.processAction(userId, action, {
      tenantId,
      referenceId,
    });

    if (!result) {
      throw Object.assign(new Error('Action already claimed or not eligible'), { statusCode: 409 });
    }

    return result;
  },
};
