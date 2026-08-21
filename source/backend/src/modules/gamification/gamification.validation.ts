import { z } from 'zod';

export const gamificationSettingsSchema = z.object({
  leaderboard_enabled: z.string().optional(),
  challenges_enabled: z.string().optional(),
  rewards_enabled: z.string().optional(),
  xp_lesson_complete: z.string().optional(),
  xp_course_complete: z.string().optional(),
  xp_exam_pass: z.string().optional(),
  xp_daily_login: z.string().optional(),
  xp_certificate: z.string().optional(),
  xp_view_recap_video: z.string().optional(),
  xp_finish_profile: z.string().optional(),
  xp_upload_social_profiles: z.string().optional(),
  xp_completed_level: z.string().optional(),
  xp_completed_grade: z.string().optional(),
  xp_upload_photo: z.string().optional(),
  xp_upload_password: z.string().optional(),
  xp_submit_project: z.string().optional(),
  xp_upload_project_presentation: z.string().optional(),
  xp_session_join_on_time: z.string().optional(),
  xp_community_announcement: z.string().optional(),
  xp_subscription_renewal_3m: z.string().optional(),
  xp_subscription_renewal_6m: z.string().optional(),
  xp_subscription_renewal_12m: z.string().optional(),
  xp_quiz_24h_score_5_6: z.string().optional(),
  xp_quiz_24h_score_7_9: z.string().optional(),
  xp_session_quiz_24h_1_3: z.string().optional(),
  xp_session_quiz_24h_2_3: z.string().optional(),
  exam_points_per_correct_answer: z.string().optional(),
});

export const claimXpActionSchema = z.object({
  action: z.enum(['VIEW_RECAP_VIDEO', 'SESSION_JOIN_ON_TIME']),
  referenceId: z.string().min(1),
});

export const createBadgeSchema = z.object({
  name: z.string().min(1),
  nameAr: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  descriptionAr: z.string().optional().nullable(),
  iconUrl: z.string().optional().nullable(),
  triggerType: z.enum([
    'COURSE_COMPLETE',
    'LESSON_COMPLETE',
    'EXAM_PASS',
    'LOGIN_STREAK',
    'XP_THRESHOLD',
    'CHALLENGE_COMPLETE',
    'MANUAL',
  ]),
  triggerConfig: z.record(z.unknown()).optional().nullable(),
  xpReward: z.number().int().min(0).optional(),
  pointsReward: z.number().int().min(0).optional(),
  rarity: z.enum(['COMMON', 'RARE', 'EPIC', 'LEGENDARY']).optional(),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export const updateBadgeSchema = createBadgeSchema.partial();

export const createChallengeSchema = z.object({
  title: z.string().min(1),
  titleAr: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  descriptionAr: z.string().optional().nullable(),
  type: z.enum(['COMPLETE_LESSONS', 'COMPLETE_COURSES', 'EARN_XP', 'LOGIN_STREAK']),
  targetValue: z.number().int().min(1),
  targetConfig: z.record(z.unknown()).optional().nullable(),
  xpReward: z.number().int().min(0).optional(),
  pointsReward: z.number().int().min(0).optional(),
  badgeId: z.string().uuid().optional().nullable(),
  startsAt: z.string().datetime().or(z.string()),
  endsAt: z.string().datetime().or(z.string()),
  status: z.enum(['DRAFT', 'ACTIVE', 'COMPLETED', 'CANCELLED']).optional(),
});

export const updateChallengeSchema = createChallengeSchema.partial();

export const createRewardSchema = z.object({
  title: z.string().min(1),
  titleAr: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
  descriptionAr: z.string().optional().nullable(),
  type: z.enum(['COUPON', 'POINTS_BONUS', 'CUSTOM']),
  costPoints: z.number().int().min(0),
  rewardConfig: z.record(z.unknown()).optional().nullable(),
  stock: z.number().int().min(0).optional().nullable(),
  isActive: z.boolean().optional(),
});

export const updateRewardSchema = createRewardSchema.partial();

export const manualBadgeAwardSchema = z.object({
  badgeId: z.string().uuid(),
});

export const manualPointsAwardSchema = z.object({
  points: z.number().int().min(1).max(100000),
  reason: z.string().trim().min(3).max(1000),
});

export const leaderboardQuerySchema = z.object({
  period: z.enum(['all', 'week', 'month']).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  courseId: z.string().uuid().optional(),
});

export const publicLeaderboardQuerySchema = z.object({
  gradeFrom: z.coerce.number().int().min(1).max(12),
  gradeTo: z.coerce.number().int().min(1).max(12),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});

export const awardBadgeParamsSchema = z.object({
  userId: z.string().uuid(),
});
