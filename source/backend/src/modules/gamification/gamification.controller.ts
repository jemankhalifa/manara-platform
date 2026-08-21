import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { ApiResponse } from '../../utils/apiResponse';
import { gamificationService } from './gamification.service';

function handleError(res: Response, err: unknown) {
  const e = err as { statusCode?: number; message?: string };
  if (e.statusCode === 403) return ApiResponse.forbidden(res, e.message || 'Forbidden');
  if (e.statusCode === 404) return ApiResponse.notFound(res, e.message || 'Not found');
  if (e.statusCode === 400) return ApiResponse.error(res, e.message || 'Bad request', 400);
  if (e.statusCode === 409) return ApiResponse.error(res, e.message || 'Conflict', 409);
  throw err;
}

export const gamificationController = {
  async getProfile(req: AuthRequest, res: Response) {
    try {
      const data = await gamificationService.getProfile(req.user!.id);
      return ApiResponse.success(res, data);
    } catch (err) {
      return handleError(res, err);
    }
  },

  async getBadges(req: AuthRequest, res: Response) {
    try {
      const data = await gamificationService.getBadges(req.user!.id);
      return ApiResponse.success(res, data);
    } catch (err) {
      return handleError(res, err);
    }
  },

  async getAchievements(req: AuthRequest, res: Response) {
    try {
      const data = await gamificationService.getAchievements(req.user!.id);
      return ApiResponse.success(res, data);
    } catch (err) {
      return handleError(res, err);
    }
  },

  async getLeaderboard(req: AuthRequest, res: Response) {
    try {
      const data = await gamificationService.getLeaderboard(req.user?.id ?? null, req.query as {
        period?: string;
        limit?: number;
        courseId?: string;
      });
      return ApiResponse.success(res, data);
    } catch (err) {
      return handleError(res, err);
    }
  },

  async getPublicLeaderboard(req: AuthRequest, res: Response) {
    try {
      const q = req.query as { gradeFrom?: number; gradeTo?: number; limit?: number };
      const data = await gamificationService.getPublicLeaderboard({
        gradeFrom: Number(q.gradeFrom),
        gradeTo: Number(q.gradeTo),
        limit: q.limit,
      });
      return ApiResponse.success(res, data);
    } catch (err) {
      return handleError(res, err);
    }
  },

  async getChallenges(req: AuthRequest, res: Response) {
    try {
      const data = await gamificationService.getChallenges(req.user!.id);
      return ApiResponse.success(res, data);
    } catch (err) {
      return handleError(res, err);
    }
  },

  async claimChallenge(req: AuthRequest, res: Response) {
    try {
      const data = await gamificationService.claimChallenge(req.user!.id, String(req.params.id));
      return ApiResponse.success(res, data);
    } catch (err) {
      return handleError(res, err);
    }
  },

  async getRewards(req: AuthRequest, res: Response) {
    try {
      const data = await gamificationService.getRewards(req.user!.id);
      return ApiResponse.success(res, data);
    } catch (err) {
      return handleError(res, err);
    }
  },

  async redeemReward(req: AuthRequest, res: Response) {
    try {
      const data = await gamificationService.redeemReward(req.user!.id, String(req.params.id));
      return ApiResponse.success(res, data);
    } catch (err) {
      return handleError(res, err);
    }
  },

  // Admin
  async listBadgesAdmin(_req: AuthRequest, res: Response) {
    try {
      const data = await gamificationService.listBadgesAdmin();
      return ApiResponse.success(res, data);
    } catch (err) {
      return handleError(res, err);
    }
  },

  async createBadgeAdmin(req: AuthRequest, res: Response) {
    try {
      const data = await gamificationService.createBadgeAdmin(req.body);
      return ApiResponse.success(res, data, 'Badge created');
    } catch (err) {
      return handleError(res, err);
    }
  },

  async updateBadgeAdmin(req: AuthRequest, res: Response) {
    try {
      const data = await gamificationService.updateBadgeAdmin(String(req.params.id), req.body);
      if (!data) return ApiResponse.notFound(res, 'Badge not found');
      return ApiResponse.success(res, data, 'Badge updated');
    } catch (err) {
      return handleError(res, err);
    }
  },

  async deleteBadgeAdmin(req: AuthRequest, res: Response) {
    try {
      const ok = await gamificationService.deleteBadgeAdmin(String(req.params.id));
      if (!ok) return ApiResponse.notFound(res, 'Badge not found');
      return ApiResponse.success(res, { deleted: true });
    } catch (err) {
      return handleError(res, err);
    }
  },

  async listChallengesAdmin(_req: AuthRequest, res: Response) {
    try {
      const data = await gamificationService.listChallengesAdmin();
      return ApiResponse.success(res, data);
    } catch (err) {
      return handleError(res, err);
    }
  },

  async createChallengeAdmin(req: AuthRequest, res: Response) {
    try {
      const data = await gamificationService.createChallengeAdmin(req.body);
      return ApiResponse.success(res, data, 'Challenge created');
    } catch (err) {
      return handleError(res, err);
    }
  },

  async updateChallengeAdmin(req: AuthRequest, res: Response) {
    try {
      const data = await gamificationService.updateChallengeAdmin(String(req.params.id), req.body);
      if (!data) return ApiResponse.notFound(res, 'Challenge not found');
      return ApiResponse.success(res, data, 'Challenge updated');
    } catch (err) {
      return handleError(res, err);
    }
  },

  async deleteChallengeAdmin(req: AuthRequest, res: Response) {
    try {
      const ok = await gamificationService.deleteChallengeAdmin(String(req.params.id));
      if (!ok) return ApiResponse.notFound(res, 'Challenge not found');
      return ApiResponse.success(res, { deleted: true });
    } catch (err) {
      return handleError(res, err);
    }
  },

  async listRewardsAdmin(_req: AuthRequest, res: Response) {
    try {
      const data = await gamificationService.listRewardsAdmin();
      return ApiResponse.success(res, data);
    } catch (err) {
      return handleError(res, err);
    }
  },

  async createRewardAdmin(req: AuthRequest, res: Response) {
    try {
      const data = await gamificationService.createRewardAdmin(req.body);
      return ApiResponse.success(res, data, 'Reward created');
    } catch (err) {
      return handleError(res, err);
    }
  },

  async updateRewardAdmin(req: AuthRequest, res: Response) {
    try {
      const data = await gamificationService.updateRewardAdmin(String(req.params.id), req.body);
      if (!data) return ApiResponse.notFound(res, 'Reward not found');
      return ApiResponse.success(res, data, 'Reward updated');
    } catch (err) {
      return handleError(res, err);
    }
  },

  async deleteRewardAdmin(req: AuthRequest, res: Response) {
    try {
      const ok = await gamificationService.deleteRewardAdmin(String(req.params.id));
      if (!ok) return ApiResponse.notFound(res, 'Reward not found');
      return ApiResponse.success(res, { deleted: true });
    } catch (err) {
      return handleError(res, err);
    }
  },

  async getStatsAdmin(_req: AuthRequest, res: Response) {
    try {
      const data = await gamificationService.getStatsAdmin();
      return ApiResponse.success(res, data);
    } catch (err) {
      return handleError(res, err);
    }
  },

  async getSettingsAdmin(_req: AuthRequest, res: Response) {
    try {
      const data = await gamificationService.getSettingsAdmin();
      return ApiResponse.success(res, data);
    } catch (err) {
      return handleError(res, err);
    }
  },

  async updateSettingsAdmin(req: AuthRequest, res: Response) {
    try {
      const body = req.body?.settings ?? req.body ?? {};
      const data = await gamificationService.updateSettingsAdmin(body);
      return ApiResponse.success(res, data, 'Settings saved');
    } catch (err) {
      return handleError(res, err);
    }
  },

  async getSettingsInstructor(_req: AuthRequest, res: Response) {
    try {
      const data = await gamificationService.getSettingsInstructor();
      return ApiResponse.success(res, data);
    } catch (err) {
      return handleError(res, err);
    }
  },

  async updateSettingsInstructor(req: AuthRequest, res: Response) {
    try {
      const body = req.body?.settings ?? req.body ?? {};
      const data = await gamificationService.updateSettingsInstructor(body);
      return ApiResponse.success(res, data, 'Settings saved');
    } catch (err) {
      return handleError(res, err);
    }
  },

  async manualAwardBadgeAdmin(req: AuthRequest, res: Response) {
    try {
      const data = await gamificationService.manualAwardBadgeAdmin(
        String(req.params.userId),
        req.body.badgeId,
      );
      return ApiResponse.success(res, data, 'Badge awarded');
    } catch (err) {
      return handleError(res, err);
    }
  },

  async manualAwardPoints(req: AuthRequest, res: Response) {
    try {
      const userId = Array.isArray(req.params.userId)
        ? req.params.userId[0]
        : req.params.userId;
      const data = await gamificationService.manualAwardPoints(
        { id: req.user!.id, role: req.user!.role },
        userId,
        req.body.points,
        req.body.reason,
      );
      return ApiResponse.success(res, data, 'Points awarded');
    } catch (err) {
      return handleError(res, err);
    }
  },

  async getLeaderboardAdmin(req: AuthRequest, res: Response) {
    try {
      const data = await gamificationService.getLeaderboardAdmin(req.query as { period?: string; limit?: number });
      return ApiResponse.success(res, data);
    } catch (err) {
      return handleError(res, err);
    }
  },

  async getXpRules(req: AuthRequest, res: Response) {
    try {
      const data = await gamificationService.getXpRules();
      return ApiResponse.success(res, data);
    } catch (err) {
      return handleError(res, err);
    }
  },

  async claimAction(req: AuthRequest, res: Response) {
    try {
      const { action, referenceId } = req.body as { action: 'VIEW_RECAP_VIDEO' | 'SESSION_JOIN_ON_TIME'; referenceId: string };
      const data = await gamificationService.claimAction(req.user!.id, action, referenceId);
      return ApiResponse.success(res, data, 'XP awarded');
    } catch (err) {
      return handleError(res, err);
    }
  },
};
