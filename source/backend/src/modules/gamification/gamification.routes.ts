import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { validate, validateQuery } from '../../middleware/validate';
import { gamificationController } from './gamification.controller';
import {
  createBadgeSchema,
  updateBadgeSchema,
  createChallengeSchema,
  updateChallengeSchema,
  createRewardSchema,
  updateRewardSchema,
  manualBadgeAwardSchema,
  manualPointsAwardSchema,
  leaderboardQuerySchema,
  gamificationSettingsSchema,
  claimXpActionSchema,
} from './gamification.validation';

export const gamificationStudentRoutes = Router();

const studentAuth = [authenticate];

gamificationStudentRoutes.get('/profile', ...studentAuth, gamificationController.getProfile);
gamificationStudentRoutes.get('/badges', ...studentAuth, gamificationController.getBadges);
gamificationStudentRoutes.get('/achievements', ...studentAuth, gamificationController.getAchievements);
gamificationStudentRoutes.get(
  '/leaderboard',
  ...studentAuth,
  validateQuery(leaderboardQuerySchema),
  gamificationController.getLeaderboard,
);
gamificationStudentRoutes.get('/challenges', ...studentAuth, gamificationController.getChallenges);
gamificationStudentRoutes.post('/challenges/:id/claim', ...studentAuth, gamificationController.claimChallenge);
gamificationStudentRoutes.get('/rewards', ...studentAuth, gamificationController.getRewards);
gamificationStudentRoutes.post('/rewards/:id/redeem', ...studentAuth, gamificationController.redeemReward);
gamificationStudentRoutes.get('/xp-rules', ...studentAuth, gamificationController.getXpRules);
gamificationStudentRoutes.post(
  '/claim-action',
  ...studentAuth,
  validate(claimXpActionSchema),
  gamificationController.claimAction,
);

export const gamificationAdminRoutes = Router();

const adminAuth = [authenticate, authorize('ADMIN')];
const pointsStaffAuth = [
  authenticate,
  authorize('ADMIN', 'SUPER_ADMIN', 'INSTRUCTOR', 'TEACHER'),
];
const instructorSettingsAuth = [
  authenticate,
  authorize('INSTRUCTOR', 'TEACHER'),
];

gamificationAdminRoutes.get('/gamification/badges', ...adminAuth, gamificationController.listBadgesAdmin);
gamificationAdminRoutes.post(
  '/gamification/badges',
  ...adminAuth,
  validate(createBadgeSchema),
  gamificationController.createBadgeAdmin,
);
gamificationAdminRoutes.put(
  '/gamification/badges/:id',
  ...adminAuth,
  validate(updateBadgeSchema),
  gamificationController.updateBadgeAdmin,
);
gamificationAdminRoutes.delete('/gamification/badges/:id', ...adminAuth, gamificationController.deleteBadgeAdmin);

gamificationAdminRoutes.get('/gamification/challenges', ...adminAuth, gamificationController.listChallengesAdmin);
gamificationAdminRoutes.post(
  '/gamification/challenges',
  ...adminAuth,
  validate(createChallengeSchema),
  gamificationController.createChallengeAdmin,
);
gamificationAdminRoutes.put(
  '/gamification/challenges/:id',
  ...adminAuth,
  validate(updateChallengeSchema),
  gamificationController.updateChallengeAdmin,
);
gamificationAdminRoutes.delete('/gamification/challenges/:id', ...adminAuth, gamificationController.deleteChallengeAdmin);

gamificationAdminRoutes.get('/gamification/rewards', ...adminAuth, gamificationController.listRewardsAdmin);
gamificationAdminRoutes.post(
  '/gamification/rewards',
  ...adminAuth,
  validate(createRewardSchema),
  gamificationController.createRewardAdmin,
);
gamificationAdminRoutes.put(
  '/gamification/rewards/:id',
  ...adminAuth,
  validate(updateRewardSchema),
  gamificationController.updateRewardAdmin,
);
gamificationAdminRoutes.delete('/gamification/rewards/:id', ...adminAuth, gamificationController.deleteRewardAdmin);

gamificationAdminRoutes.get('/gamification/stats', ...adminAuth, gamificationController.getStatsAdmin);
gamificationAdminRoutes.get(
  '/gamification/leaderboard',
  ...adminAuth,
  validateQuery(leaderboardQuerySchema),
  gamificationController.getLeaderboardAdmin,
);
gamificationAdminRoutes.get('/gamification/settings', ...adminAuth, gamificationController.getSettingsAdmin);
gamificationAdminRoutes.put(
  '/gamification/settings',
  ...adminAuth,
  validate(gamificationSettingsSchema),
  gamificationController.updateSettingsAdmin,
);
gamificationAdminRoutes.post(
  '/gamification/users/:userId/badges',
  ...adminAuth,
  validate(manualBadgeAwardSchema),
  gamificationController.manualAwardBadgeAdmin,
);
gamificationAdminRoutes.post(
  '/gamification/users/:userId/points',
  ...pointsStaffAuth,
  validate(manualPointsAwardSchema),
  gamificationController.manualAwardPoints,
);

/** Instructor/teacher MathApex gamification settings (mounted under /api/instructor). */
export const gamificationInstructorRoutes = Router();
gamificationInstructorRoutes.get(
  '/gamification/settings',
  ...instructorSettingsAuth,
  gamificationController.getSettingsInstructor,
);
gamificationInstructorRoutes.put(
  '/gamification/settings',
  ...instructorSettingsAuth,
  validate(gamificationSettingsSchema),
  gamificationController.updateSettingsInstructor,
);
