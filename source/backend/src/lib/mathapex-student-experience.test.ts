import assert from "node:assert/strict";
import test from "node:test";
import { hasMathapexStudentExperience } from "./mathapex-student-experience";

const enabledFeatures = JSON.stringify({
  mathapex_student_experience_v1: true,
});

test("enables only an identified MathApex tenant with the capability true", () => {
  assert.equal(
    hasMathapexStudentExperience({
      id: "mathapex",
      subdomain: "mathapex-academy",
      name: "MathApex Academy",
      features: enabledFeatures,
    }),
    true,
  );
});

test("rejects MathApex when the capability is missing or false", () => {
  assert.equal(
    hasMathapexStudentExperience({
      subdomain: "mathapex-academy",
      features: JSON.stringify({}),
    }),
    false,
  );
  assert.equal(
    hasMathapexStudentExperience({
      subdomain: "mathapex-academy",
      features: JSON.stringify({ mathapex_student_experience_v1: false }),
    }),
    false,
  );
});

test("rejects a non-MathApex tenant even when it sets the capability true", () => {
  assert.equal(
    hasMathapexStudentExperience({
      subdomain: "another-academy",
      name: "Another Academy",
      features: enabledFeatures,
    }),
    false,
  );
});

test("rejects malformed feature JSON", () => {
  assert.equal(
    hasMathapexStudentExperience({
      subdomain: "mathapex-academy",
      features: "{not-json",
    }),
    false,
  );
});
