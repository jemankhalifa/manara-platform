# MathApex Phase 1 Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restore a deterministic backend build, establish MathApex-only capability guards and schema foundations, and make existing student dashboard API calls valid before behavior phases begin.

**Architecture:** Recover the missing backend modules as transitional JavaScript source so the backend can be rebuilt from `backend/src`, while all new foundation code is TypeScript. Add a pure tenant-capability policy used by a Prisma-backed guard, introduce additive Prisma models for attempts/activity/point auditing, and consolidate frontend calls in `lib/api.ts`. The capability remains disabled until later phases pass verification.

**Tech Stack:** Next.js 16, React 19, Express, TypeScript 5.7, Prisma 6, MySQL, Node test runner through `tsx`.

**Repository note:** The workspace is not a Git repository. Replace commit steps with explicit verification checkpoints; do not initialize Git without user authorization.

---

## File structure

**Create**

- `backend/package.json` — reconstruct backend scripts and package metadata from the existing lockfile.
- `backend/src/modules/admin/*.js` — transitional recovered source copied from the current compiled runtime.
- `backend/src/modules/enrollments/*.js` — transitional recovered source copied from the current compiled runtime.
- `backend/src/lib/mathapex-student-experience.ts` — pure capability policy and Prisma-backed tenant guard.
- `backend/src/lib/mathapex-student-experience.test.ts` — capability and tenant-isolation unit tests.
- `backend/prisma/migrations/20260715162000_mathapex_student_experience_foundation/migration.sql` — additive attempt, activity, and point-audit schema.
- `scripts/mathapex-api-contract.test.ts` — static contract test for dashboard API methods and paths.

**Modify**

- `backend/tsconfig.json` — permit recovered JavaScript source while keeping new TypeScript strict.
- `backend/prisma/schema.prisma` — add attempt/activity models and point audit fields.
- `backend/src/lib/mathapex.ts` — expose a strict tenant identity predicate through the new capability guard.
- `lib/tenant-theme.ts` — add the disabled-by-default `mathapex_student_experience_v1` feature.
- `lib/api.ts` — add canonical recorded-session, assignment-reminder, gamification, and points methods.
- `package.json` — add repeatable foundation verification scripts.

---

### Task 1: Reconstruct the backend package manifest

**Files:**

- Create: `backend/package.json`
- Modify: `package.json`

- [ ] **Step 1: Capture the failing baseline**

Run:

```bash
npm --prefix backend run build
```

Expected: FAIL because `backend/package.json` is missing.

- [ ] **Step 2: Recreate `backend/package.json` from `package-lock.json`**

Use the exact dependency ranges already recorded in `backend/package-lock.json`. Include these scripts:

```json
{
  "name": "demolms-backend",
  "version": "1.0.0",
  "private": true,
  "scripts": {
    "dev": "tsx watch src/index.ts",
    "dev:network": "tsx watch src/index.ts",
    "build": "tsc",
    "typecheck": "tsc --noEmit",
    "start": "node dist/index.js",
    "test": "tsx --test \"src/**/*.test.ts\"",
    "prisma:generate": "prisma generate",
    "prisma:validate": "prisma validate"
  }
}
```

Copy `dependencies` and `devDependencies` exactly from the lockfile root package entry; do not update versions.

- [ ] **Step 3: Add root verification scripts**

Add:

```json
{
  "scripts": {
    "test:backend": "npm --prefix backend test",
    "typecheck:backend": "npm --prefix backend run typecheck",
    "test:mathapex-contracts": "npm --prefix backend exec -- tsx --test scripts/mathapex-api-contract.test.ts"
  }
}
```

Preserve all existing root scripts.

- [ ] **Step 4: Verify package-lock parity**

Run:

```bash
npm --prefix backend install --package-lock-only --ignore-scripts
```

Expected: success with no dependency upgrades and no replacement of the existing lockfile graph.

- [ ] **Step 5: Checkpoint**

Run:

```bash
npm --prefix backend run typecheck
```

Expected: now reaches TypeScript and FAILS specifically on missing `src/modules/admin/*` and `src/modules/enrollments/*`.

---

### Task 2: Restore buildable source for missing runtime modules

**Files:**

- Create: `backend/src/modules/admin/admin.controller.js`
- Create: `backend/src/modules/admin/admin.routes.js`
- Create: `backend/src/modules/admin/admin.service.js`
- Create: `backend/src/modules/admin/admin.validation.js`
- Create: `backend/src/modules/enrollments/enrollments.controller.js`
- Create: `backend/src/modules/enrollments/enrollments.routes.js`
- Create: `backend/src/modules/enrollments/enrollments.service.js`
- Create: `backend/src/modules/enrollments/enrollments.validation.js`
- Modify: `backend/tsconfig.json`

- [ ] **Step 1: Enable transitional JavaScript source**

Add to `compilerOptions`:

```json
{
  "allowJs": true,
  "checkJs": false
}
```

Keep `strict`, declaration output, source maps, `rootDir`, and `outDir`.

- [ ] **Step 2: Recover the exact deployed module code**

Copy only the eight runtime `.js` files listed above from `backend/dist/modules/...` into matching `backend/src/modules/...` paths. Do not copy `.map` or `.d.ts` files. Do not edit behavior during recovery.

Run:

```bash
mkdir -p backend/src/modules/admin backend/src/modules/enrollments
cp backend/dist/modules/admin/admin.controller.js backend/src/modules/admin/admin.controller.js
cp backend/dist/modules/admin/admin.routes.js backend/src/modules/admin/admin.routes.js
cp backend/dist/modules/admin/admin.service.js backend/src/modules/admin/admin.service.js
cp backend/dist/modules/admin/admin.validation.js backend/src/modules/admin/admin.validation.js
cp backend/dist/modules/enrollments/enrollments.controller.js backend/src/modules/enrollments/enrollments.controller.js
cp backend/dist/modules/enrollments/enrollments.routes.js backend/src/modules/enrollments/enrollments.routes.js
cp backend/dist/modules/enrollments/enrollments.service.js backend/src/modules/enrollments/enrollments.service.js
cp backend/dist/modules/enrollments/enrollments.validation.js backend/src/modules/enrollments/enrollments.validation.js
```

- [ ] **Step 3: Remove generated source-map trailers**

Delete only trailing `//# sourceMappingURL=...` lines from recovered source files so builds do not point at stale maps. Do not reformat generated code.

- [ ] **Step 4: Verify runtime route parity**

Confirm recovered enrollment routes still contain:

```text
GET /live-sessions
GET /recorded-sessions
GET /schedule
```

Confirm recovered admin routes still contain the current `/points/leaderboard` and existing admin route registrations.

- [ ] **Step 5: Run backend typecheck and build**

Run:

```bash
npm --prefix backend run typecheck
npm --prefix backend run build
```

Expected: both PASS. If unrelated existing TypeScript errors appear, record them separately and fix only errors caused by recovered module resolution or package restoration.

- [ ] **Step 6: Checkpoint**

Run:

```bash
node -e "require('./backend/dist/modules/enrollments/enrollments.routes.js'); require('./backend/dist/modules/admin/admin.routes.js'); console.log('route modules load')"
```

Expected: `route modules load`.

---

### Task 3: Add the MathApex student-experience capability policy

**Files:**

- Create: `backend/src/lib/mathapex-student-experience.ts`
- Create: `backend/src/lib/mathapex-student-experience.test.ts`
- Modify: `backend/src/lib/mathapex.ts`
- Modify: `lib/tenant-theme.ts`

- [ ] **Step 1: Write failing policy tests**

Cover:

```ts
test("enables only an identified MathApex tenant with the capability true")
test("rejects MathApex when the capability is missing or false")
test("rejects a non-MathApex tenant even when it sets the capability true")
test("rejects malformed feature JSON")
```

Use plain objects; the policy function must not require a database.

- [ ] **Step 2: Run tests and verify failure**

Run:

```bash
npm --prefix backend test -- mathapex-student-experience
```

Expected: FAIL because `mathapex-student-experience.ts` does not exist.

- [ ] **Step 3: Implement the pure policy**

Create:

```ts
import prisma from "../config/database";
import { getTenantId } from "../config/tenant-context";
import { isMathapexTenantRecord } from "./mathapex";

export const MATHAPEX_STUDENT_EXPERIENCE_FEATURE =
  "mathapex_student_experience_v1" as const;

type TenantCapabilityRecord = {
  id?: string;
  subdomain?: string | null;
  name?: string | null;
  customDomain?: string | null;
  features?: string | null;
};

export function hasMathapexStudentExperience(
  tenant: TenantCapabilityRecord | null | undefined,
): boolean {
  if (!tenant || !isMathapexTenantRecord(tenant)) return false;
  try {
    const features = tenant.features ? JSON.parse(tenant.features) : {};
    return features?.[MATHAPEX_STUDENT_EXPERIENCE_FEATURE] === true;
  } catch {
    return false;
  }
}

export async function requireMathapexStudentExperience() {
  const tenantId = getTenantId();
  if (!tenantId) throw new Error("MATHAPEX_STUDENT_EXPERIENCE_REQUIRED");
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: {
      id: true,
      subdomain: true,
      name: true,
      customDomain: true,
      features: true,
    },
  });
  if (!hasMathapexStudentExperience(tenant)) {
    throw new Error("MATHAPEX_STUDENT_EXPERIENCE_REQUIRED");
  }
  return tenant;
}
```

- [ ] **Step 4: Add the frontend feature type**

Add `mathapex_student_experience_v1` to `TenantFeatureKey` and `TenantEnabledFeatures`, with:

```ts
mathapex_student_experience_v1: false,
```

in `DEFAULT_TENANT_FEATURES`.

- [ ] **Step 5: Run focused tests**

Run:

```bash
npm --prefix backend test -- mathapex-student-experience
```

Expected: all four policy tests PASS.

- [ ] **Step 6: Verify capability remains off**

Confirm no seed, migration, or default enables the feature. Phase 1 must not alter the live MathApex tenant feature JSON.

---

### Task 4: Add additive assessment, activity, and points schema

**Files:**

- Modify: `backend/prisma/schema.prisma`
- Create: `backend/prisma/migrations/20260715162000_mathapex_student_experience_foundation/migration.sql`

- [ ] **Step 1: Add schema validation fixture expectations**

Document the expected Prisma models in the task notes before editing:

```text
AssessmentAttempt
StudentActivityEvent
UserGamificationProfile.lifetimePoints
GamificationActivityLog.actorId
GamificationActivityLog.actorRole
GamificationActivityLog.reason
GamificationActivityLog.idempotencyKey
```

- [ ] **Step 2: Validate the pre-change schema**

Run:

```bash
npm --prefix backend run prisma:validate
```

Expected: PASS.

- [ ] **Step 3: Add `AssessmentAttempt`**

Use strings for assessment/event types to match existing schema conventions and avoid a global enum migration. Include:

```prisma
model AssessmentAttempt {
  id              String   @id @default(uuid())
  tenantId        String
  tenant          Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  studentId       String
  student         User     @relation(fields: [studentId], references: [id], onDelete: Cascade)
  assessmentType  String
  assessmentId    String
  courseId        String?
  attemptNumber   Int
  titleSnapshot   String
  startedAt       DateTime?
  submittedAt     DateTime @default(now())
  scorePercent    Float
  earnedScore     Float
  totalScore      Float
  correctCount    Int
  wrongCount      Int
  unansweredCount Int      @default(0)
  answersJson     String?  @db.LongText
  isBest          Boolean  @default(false)
  createdAt       DateTime @default(now())
  updatedAt       DateTime @updatedAt

  @@unique([studentId, assessmentType, assessmentId, attemptNumber])
  @@index([tenantId, studentId, submittedAt])
  @@index([assessmentType, assessmentId])
}
```

Add matching `assessmentAttempts` relations to `Tenant` and `User`.

- [ ] **Step 4: Add `StudentActivityEvent`**

Include:

```prisma
model StudentActivityEvent {
  id            String   @id @default(uuid())
  tenantId      String
  tenant        Tenant   @relation(fields: [tenantId], references: [id], onDelete: Cascade)
  studentId     String
  student       User     @relation(fields: [studentId], references: [id], onDelete: Cascade)
  eventType     String
  sourceType    String
  sourceId      String
  sourceKey     String
  numericValue  Float?
  metadata      String?  @db.Text
  occurredAt    DateTime
  createdAt     DateTime @default(now())

  @@unique([tenantId, sourceKey])
  @@index([tenantId, studentId, occurredAt])
  @@index([eventType, occurredAt])
}
```

Add matching `studentActivityEvents` relations to `Tenant` and `User`.

- [ ] **Step 5: Extend gamification point audit fields**

Add:

```prisma
lifetimePoints Int @default(0)
```

to `UserGamificationProfile`.

Add nullable `actorId`, `actorRole`, `reason`, and unique nullable `idempotencyKey` to `GamificationActivityLog`. Add an index on `(tenantId, referenceType, referenceId)`.

- [ ] **Step 6: Generate the additive SQL migration**

Run:

```bash
cd backend
npx prisma migrate diff \
  --from-url "$DATABASE_URL" \
  --to-schema-datamodel prisma/schema.prisma \
  --script > "prisma/migrations/20260715162000_mathapex_student_experience_foundation/migration.sql"
```

Inspect the SQL. It must only create new tables/indexes and add nullable/defaulted columns. It must not drop or rewrite existing tables.

- [ ] **Step 7: Validate and generate**

Run:

```bash
npm --prefix backend run prisma:validate
npm --prefix backend run prisma:generate
npm --prefix backend run typecheck
```

Expected: all PASS.

- [ ] **Step 8: Do not apply production migration yet**

Phase 1 creates and verifies migration SQL. Applying it to production happens at the controlled rollout checkpoint after backup and review.

---

### Task 5: Restore canonical frontend API parity

**Files:**

- Create: `scripts/mathapex-api-contract.test.ts`
- Modify: `lib/api.ts`

- [ ] **Step 1: Write the failing static contract test**

Read `lib/api.ts` and assert that it contains canonical methods and paths for:

```text
getRecordedSessions -> /enrollments/recorded-sessions
getStudentAssignmentReminders -> /assignments/student/reminders
getGamificationProfile -> /gamification/profile
getGamificationBadges -> /gamification/badges
getGamificationLeaderboard -> /gamification/leaderboard
getGamificationChallenges -> /gamification/challenges
claimGamificationChallenge -> /gamification/challenges/:id/claim
getGamificationRewards -> /gamification/rewards
redeemGamificationReward -> /gamification/rewards/:id/redeem
getGamificationXpRules -> /gamification/xp-rules
claimGamificationAction -> /gamification/claim-action
getAdminPointsLeaderboard -> /admin/points/leaderboard
```

The test also scans `app/dashboard` and `app/admin/points/page.tsx` so every listed `api.<method>` call resolves to a method in `lib/api.ts`.

- [ ] **Step 2: Run the contract test and verify failure**

Run:

```bash
npm run test:mathapex-contracts
```

Expected: FAIL listing the missing methods.

- [ ] **Step 3: Add typed methods to `lib/api.ts`**

Implement query strings with `URLSearchParams`, following the existing `getMyOrders` pattern. Use:

```ts
async getRecordedSessions() {
  return this.request("/enrollments/recorded-sessions");
}

async getStudentAssignmentReminders() {
  return this.request("/assignments/student/reminders");
}

async claimGamificationAction(actionType: string, referenceId?: string) {
  return this.request("/gamification/claim-action", {
    method: "POST",
    body: { actionType, referenceId },
  });
}
```

Add the remaining profile, badge, leaderboard, challenge, reward, XP-rule, redeem, and admin leaderboard methods using the exact backend routes listed in Step 1.

- [ ] **Step 4: Do not remove `lib/api-client.ts` yet**

Phase 1 establishes `lib/api.ts` as canonical for touched pages. Deleting the older client requires a whole-repository import audit and is deferred unless the audit proves it unused.

- [ ] **Step 5: Run contract and frontend checks**

Run:

```bash
npm run test:mathapex-contracts
npx tsc --noEmit
```

Expected: contract PASS and no new frontend type errors.

---

### Task 6: Foundation verification checkpoint

**Files:** No new files.

- [ ] **Step 1: Run all foundation tests**

```bash
npm --prefix backend test
npm run test:mathapex-contracts
```

Expected: PASS.

- [ ] **Step 2: Validate schema and builds**

```bash
npm --prefix backend run prisma:validate
npm --prefix backend run typecheck
npm --prefix backend run build
npx tsc --noEmit
npm run build
```

Expected: PASS, or only explicitly documented pre-existing frontend diagnostics. Any introduced diagnostics must be fixed before proceeding.

- [ ] **Step 3: Verify no capability activation**

Confirm:

```text
DEFAULT_TENANT_FEATURES.mathapex_student_experience_v1 === false
No production DB update was executed
No other tenant defaults changed
```

- [ ] **Step 4: Record recovery limitation**

Document in the Phase 1 handoff that admin and enrollment modules are recovered JavaScript source. All new MathApex modules are TypeScript; touched recovered functions should be migrated incrementally in later phases rather than modified only in `dist`.

- [ ] **Step 5: Stop before production mutation**

Do not restart PM2, apply the migration, update the live tenant feature JSON, run backfills, or enable UI behavior as part of Phase 1 without a separate deployment authorization.

