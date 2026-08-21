# DNE SAT Academy — Arabic Homepage Reviews

**Date:** 2026-07-21  
**Status:** Approved  
**Tenant:** `dne-sat-academy` (`id: 0ce963c4-9fa6-4ace-badf-0b66a415fac3`, subdomain `default`)

## Goal

Add **6 Arabic text reviews** for DNE SAT Academy so `/admin/reviews` and featured/homepage review surfaces show tenant-relevant social proof.

## Constraints

- Tenant has **0 courses** today → use **admin-created** reviews (`isAdminCreated: true`, `userId`/`courseId` null, `tenantId` set).
- Status: `APPROVED`, `showOnHomepage: true`, `reviewType: TEXT`.
- Content themes match existing brand copy: SAT / EST / ACT, clear lessons, study plans, practice tests, confidence, score gains.
- Comments may be Arabic-only (or EN + `\n---\n` + AR if bilingual display is desired). **Approved choice: Arabic-primary comments** with optional short English prefix for bilingual parsers; prefer Arabic body as the visible text.
- Ratings: mostly 5★, one 4★ for credibility.

## Approach (approved)

Seed via a one-off Prisma script (`backend/scripts/seed-dnesat-arabic-reviews.ts`), mirroring admin-created review fields used by `createAdminReview`. Idempotent: skip if 6+ homepage admin reviews already exist for this tenant, or upsert by stable `authorName` + tenant.

## Out of scope

- Enabling `DNESAT_TENANT_SKIN_ENABLED`
- Creating courses
- Changing admin UI / API client gaps
