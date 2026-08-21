import assert from "node:assert/strict"

import {
  isGoalsTargetsTenant,
  parseRecommendationPayload,
  RECOMMENDATION_IMPORT_CSV_HEADERS,
  RECOMMENDATION_IMPORT_CSV_TEMPLATE,
  slugifyContentTitle,
} from "../lib/goals-targets"

assert.equal(isGoalsTargetsTenant("goals-targets.e.anmka.com"), true)
assert.equal(isGoalsTargetsTenant("example.com", "Goals Targets"), true)
assert.equal(isGoalsTargetsTenant("money-map.e.anmka.com", "Money Map"), false)

assert.equal(slugifyContentTitle("GT Market Outlook 2026"), "gt-market-outlook-2026")
assert.equal(slugifyContentTitle(""), "goals-targets-post")

const parsed = parseRecommendationPayload(JSON.stringify({
  symbol: "PHDC",
  market: "EGX",
  direction: "buy",
  entry: "5.00",
  targets: ["6.90", "13.90"],
  stopLoss: "4.75",
  status: "active",
  notesAr: "شراء بحذر",
}))

assert.equal(parsed.symbol, "PHDC")
assert.equal(parsed.targets.length, 2)
assert.equal(parsed.targets[1], "13.90")
assert.equal(parsed.notesAr, "شراء بحذر")

const fallback = parseRecommendationPayload("free text body")
assert.equal(fallback.notes, "free text body")
assert.equal(fallback.status, "published")

assert.ok(RECOMMENDATION_IMPORT_CSV_TEMPLATE.includes("symbol,market,direction"))
assert.ok(RECOMMENDATION_IMPORT_CSV_TEMPLATE.includes("XAUUSD"))
assert.equal(RECOMMENDATION_IMPORT_CSV_HEADERS.includes("notesAr"), true)

console.log("goals-targets-content helpers ok")
