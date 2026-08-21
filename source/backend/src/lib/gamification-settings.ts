import prisma from '../config/database';
import { getTenantId } from '../config/tenant-context';
import {
  DEFAULT_XP_ACTION_VALUES,
  XP_ACTION_SETTING_KEY,
  type XpActionKey,
} from './xp-action-rules';

export const DEFAULT_GAMIFICATION_SETTINGS: Record<string, string> = {
  leaderboard_enabled: 'true',
  challenges_enabled: 'true',
  rewards_enabled: 'true',
  xp_lesson_complete: '10',
  xp_course_complete: '100',
  xp_exam_pass: '50',
  xp_daily_login: '5',
  xp_certificate: '75',
  ...DEFAULT_XP_ACTION_VALUES,
};

export type GamificationSettings = {
  leaderboard_enabled: boolean;
  challenges_enabled: boolean;
  rewards_enabled: boolean;
  xp_lesson_complete: number;
  xp_course_complete: number;
  xp_exam_pass: number;
  xp_daily_login: number;
  xp_certificate: number;
};

function parseBool(val: string | undefined, fallback: boolean): boolean {
  if (val === undefined) return fallback;
  return val === 'true';
}

function parseIntSetting(val: string | undefined, fallback: number): number {
  const n = Number(val);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
}

export async function getGamificationSettings(tenantId?: string | null): Promise<GamificationSettings> {
  const tid = tenantId ?? getTenantId();
  if (!tid) {
    return {
      leaderboard_enabled: true,
      challenges_enabled: true,
      rewards_enabled: true,
      xp_lesson_complete: 10,
      xp_course_complete: 100,
      xp_exam_pass: 50,
      xp_daily_login: 5,
      xp_certificate: 75,
    };
  }

  const rows = await prisma.platformSetting.findMany({
    where: {
      group: 'gamification',
      OR: [{ tenantId: tid }, { tenantId: null }],
    },
    orderBy: { tenantId: 'desc' },
  });

  const map: Record<string, string> = { ...DEFAULT_GAMIFICATION_SETTINGS };
  for (const row of rows) {
    if (map[row.key] === undefined || row.tenantId === tid) {
      map[row.key] = row.value;
    }
  }

  return {
    leaderboard_enabled: parseBool(map.leaderboard_enabled, true),
    challenges_enabled: parseBool(map.challenges_enabled, true),
    rewards_enabled: parseBool(map.rewards_enabled, true),
    xp_lesson_complete: parseIntSetting(map.xp_lesson_complete, 10),
    xp_course_complete: parseIntSetting(map.xp_course_complete, 100),
    xp_exam_pass: parseIntSetting(map.xp_exam_pass, 50),
    xp_daily_login: parseIntSetting(map.xp_daily_login, 5),
    xp_certificate: parseIntSetting(map.xp_certificate, 75),
  };
}

export function computeLevel(totalXp: number): number {
  return Math.floor(Math.sqrt(Math.max(0, totalXp) / 100)) + 1;
}

export async function getGamificationSettingsMap(
  tenantId?: string | null,
): Promise<Record<string, string>> {
  const tid = tenantId ?? getTenantId();
  if (!tid) return { ...DEFAULT_GAMIFICATION_SETTINGS };

  const rows = await prisma.platformSetting.findMany({
    where: {
      group: 'gamification',
      OR: [{ tenantId: tid }, { tenantId: null }],
    },
    orderBy: { tenantId: 'desc' },
  });

  const map: Record<string, string> = { ...DEFAULT_GAMIFICATION_SETTINGS };
  for (const row of rows) {
    if (map[row.key] === undefined || row.tenantId === tid) {
      map[row.key] = row.value;
    }
  }
  return map;
}

export async function getXpAmountForAction(
  actionKey: XpActionKey,
  tenantId?: string | null,
): Promise<number> {
  const settingKey = XP_ACTION_SETTING_KEY[actionKey];
  const fallback = parseIntSetting(DEFAULT_XP_ACTION_VALUES[settingKey], 0);
  const map = await getGamificationSettingsMap(tenantId);
  return parseIntSetting(map[settingKey], fallback);
}
