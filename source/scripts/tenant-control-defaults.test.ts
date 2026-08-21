import assert from "node:assert/strict"

import { applyGoalsTargetsControlDefaults } from "../lib/tenant-theme"

const controls = applyGoalsTargetsControlDefaults(
  {
    courses: false,
    blog: false,
    recommendations: true,
    store: true,
  },
  {
    courses: false,
    blog: true,
  }
)

assert.equal(controls.features.courses, false)
assert.equal(controls.features.blog, false)
assert.equal(controls.features.recommendations, true)
assert.equal(controls.features.subscriptions, true)
assert.equal(controls.features.messages, true)
assert.equal(controls.features.store, true)
assert.equal(controls.features.community, false)
assert.equal(controls.features.instructors, false)

assert.equal(controls.pages.courses, false)
assert.equal(controls.pages.blog, true)
assert.equal(controls.pages.recommendations, true)
assert.equal(controls.pages.plans, true)
assert.equal(controls.pages.about, false)
assert.equal(controls.pages.contact, false)
assert.equal(controls.pages.store, false)

console.log("tenant control defaults ok")
