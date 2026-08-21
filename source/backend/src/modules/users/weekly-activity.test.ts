import assert from "node:assert/strict";
import test from "node:test";
import { buildWeeklyActivity } from "./weekly-activity";

test("builds Sunday-to-Saturday activity and daily grade averages", () => {
  const result = buildWeeklyActivity(
    new Date("2026-07-12T00:00:00.000Z"),
    [
      { eventType: "QUIZ_TAKEN", occurredAt: new Date("2026-07-12T08:00:00.000Z"), numericValue: null },
      { eventType: "GRADE_ACHIEVED", occurredAt: new Date("2026-07-12T08:00:00.000Z"), numericValue: 80 },
      { eventType: "GRADE_ACHIEVED", occurredAt: new Date("2026-07-12T12:00:00.000Z"), numericValue: 60 },
      { eventType: "LIVE_SESSION_ABSENT", occurredAt: new Date("2026-07-18T09:00:00.000Z"), numericValue: null },
    ],
  );

  assert.deepEqual(result.days.map((day) => day.label), ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]);
  assert.equal(result.days[0].quizzesTaken, 1);
  assert.equal(result.days[0].averageGradePercent, 70);
  assert.equal(result.days[6].liveSessionAbsences, 1);
});

test("ignores events outside the selected week", () => {
  const result = buildWeeklyActivity(
    new Date("2026-07-12T00:00:00.000Z"),
    [{ eventType: "EXAM_TAKEN", occurredAt: new Date("2026-07-19T00:00:00.000Z"), numericValue: null }],
  );

  assert.equal(result.totals.examsTaken, 0);
});
