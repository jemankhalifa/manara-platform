import assert from "node:assert/strict";
import test from "node:test";
import { deriveQuizAttemptCounts } from "./quiz-attempt-counts";

test("derives right and wrong counts from score percent and question total", () => {
  assert.deepEqual(deriveQuizAttemptCounts(80, 10), {
    correctCount: 8,
    wrongCount: 2,
    unansweredCount: 0,
    earnedScore: 8,
    totalScore: 10,
    scorePercent: 80,
  });
});

test("handles empty quizzes safely", () => {
  assert.deepEqual(deriveQuizAttemptCounts(100, 0), {
    correctCount: 0,
    wrongCount: 0,
    unansweredCount: 0,
    earnedScore: 0,
    totalScore: 0,
    scorePercent: 100,
  });
});
