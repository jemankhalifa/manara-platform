import assert from "node:assert/strict";
import test from "node:test";
import {
  calculateBestAttemptPoints,
  getExamPointsPerCorrectAnswer,
} from "./assessment-points";

test("awards only the improvement over the previous best attempt", () => {
  assert.deepEqual(calculateBestAttemptPoints(5, 8, 2), {
    bestCorrectCount: 8,
    bestPoints: 16,
    pointsDelta: 6,
    improved: true,
  });
});

test("does not remove or duplicate points for a lower retake", () => {
  assert.deepEqual(calculateBestAttemptPoints(8, 5, 2), {
    bestCorrectCount: 8,
    bestPoints: 16,
    pointsDelta: 0,
    improved: false,
  });
});

test("uses one point per correct answer when tenant config is absent or invalid", () => {
  assert.equal(getExamPointsPerCorrectAnswer(null), 1);
  assert.equal(getExamPointsPerCorrectAnswer("{bad"), 1);
  assert.equal(getExamPointsPerCorrectAnswer(JSON.stringify({ exam_points_per_correct_answer: 3 })), 3);
});
