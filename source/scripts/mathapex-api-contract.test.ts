import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(process.cwd());
const apiSource = readFileSync(resolve(root, "lib/api.ts"), "utf8");

const requiredContracts: Record<string, string> = {
  getRecordedSessions: "/enrollments/recorded-sessions",
  getStudentAssignmentReminders: "/assignments/student/reminders",
  getWeeklyActivity: "/users/dashboard/weekly-activity",
  getAssessmentResults: "/users/assessment-results",
  getPurchaseHistory: "/users/purchases",
  getGamificationProfile: "/gamification/profile",
  getGamificationBadges: "/gamification/badges",
  getGamificationLeaderboard: "/gamification/leaderboard",
  getGamificationChallenges: "/gamification/challenges",
  claimGamificationChallenge: "/gamification/challenges/",
  getGamificationRewards: "/gamification/rewards",
  redeemGamificationReward: "/gamification/rewards/",
  getGamificationXpRules: "/gamification/xp-rules",
  claimGamificationAction: "/gamification/claim-action",
  getAdminPointsLeaderboard: "/admin/points/leaderboard",
  awardStudentPoints: "/admin/gamification/users/",
};

for (const [method, route] of Object.entries(requiredContracts)) {
  test(`${method} uses ${route}`, () => {
    const methodStart = apiSource.indexOf(`async ${method}(`);
    assert.notEqual(methodStart, -1, `Missing ApiClient method: ${method}`);

    const nextMethod = apiSource.indexOf("\n  async ", methodStart + 1);
    const methodBody = apiSource.slice(
      methodStart,
      nextMethod === -1 ? apiSource.length : nextMethod,
    );
    assert.match(methodBody, new RegExp(route.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")));
  });
}

test("dashboard and points pages call only defined canonical API methods", () => {
  const pagePaths = [
    "app/dashboard/page.tsx",
    "app/dashboard/live-sessions/page.tsx",
    "app/dashboard/recorded-sessions/page.tsx",
    "app/dashboard/exam-results/page.tsx",
    "app/dashboard/purchases/page.tsx",
    "app/dashboard/gamification/page.tsx",
    "app/admin/points/page.tsx",
  ];

  const methodCalls = new Set<string>();
  for (const pagePath of pagePaths) {
    const source = readFileSync(resolve(root, pagePath), "utf8");
    for (const match of source.matchAll(/\bapi\.([A-Za-z0-9_]+)\s*\(/g)) {
      methodCalls.add(match[1]);
    }
  }

  for (const method of methodCalls) {
    assert.match(
      apiSource,
      new RegExp(`\\basync\\s+${method}\\s*\\(`),
      `Page calls missing canonical ApiClient method: ${method}`,
    );
  }
});
