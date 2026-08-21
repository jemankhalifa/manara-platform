# MathApex student experience and points automation

**Date:** 2026-07-15  
**Status:** Approved design; awaiting written-spec review  
**Tenant:** `mathapex-academy.e.anmka.com` only  
**Surfaces:** Student dashboard, recorded sessions, purchases, billing, assessment results, gamification, student profile, admin points, teacher points

## Goal

Deliver real student activity, assessment, commerce, and gamification features for MathApex while preserving strict tenant isolation. Replace placeholder dashboard values with authoritative data, provide auditable assessment and point histories, and prevent student changes to protected identity fields.

## Scope

1. A Sunday-to-Saturday student activity chart covering exams taken, daily average grades, live-session attendance, absences, and completed assignments.
2. Removal of the student sidebar Upgrade Plan card.
3. Recorded Sessions containing all published video lessons and available live-session replays from active enrolled courses.
4. Enrollment and purchase history with Paid, Free, or Assigned status and immutable payment details.
5. One Assessment Results destination with exactly two top-level views: Quizzes and Exams.
6. Immutable per-attempt quiz and exam history with scores and correct/wrong breakdowns.
7. Lifetime points, available points, tenant-wide rank, leaderboard, achievements, challenges, and rewards.
8. Automatic best-attempt exam-to-points conversion with a tenant-configurable ratio defaulting to one point per correct answer.
9. Positive manual point awards from admins and authorized teachers, requiring a student-visible reason.
10. Student-side and API-side locks on name and email.
11. Billing totals and transaction history based on successful payment records.

## Non-goals

- Enabling these requirements for any other tenant.
- Including homework or assignments in the Exams results view.
- Awarding teachers access to students outside their own courses or classes.
- Treating a clicked meeting link as proof of attendance.
- Displaying only current spendable points as the ranking metric.
- Replacing the existing MathApex brand or redesigning the whole student dashboard.
- Allowing manual point deductions. Automated point corrections remain system-owned.

## Architecture

Use shared, focused backend services and frontend components guarded by MathApex tenant capabilities. Tenant isolation is enforced in the API; hiding UI elements is only presentation.

The request flow is:

1. Resolve the host to a tenant.
2. Authenticate the user and validate the role.
3. Require the MathApex tenant and the relevant enabled capability.
4. Scope every read and write to the resolved tenant and authenticated user.
5. Return tenant-safe data contracts to the dashboard.

The implementation is divided into four releasable phases:

1. Foundation: restore frontend API/backend source parity, add capability gates, migrations, shared authorization, and test infrastructure.
2. Student activity and commerce: weekly trends, sidebar cleanup, recorded sessions, purchases, and billing.
3. Assessments and points: results split, attempt history, points automation, historical backfill, and manual awards.
4. Gamification and permissions: lifetime and available points, rank, leaderboard, all gamification views, and profile locks.

Each phase must produce working, testable software and keep its capability disabled until its migration and validation checks pass.

## Tenant isolation

Add a tenant capability such as `mathapex_student_experience_v1` to `Tenant.features` and enable it only for the MathApex tenant. Existing granular flags such as `recorded_sessions`, `exams`, and `gamification` remain usable for navigation and sub-feature controls.

Every new backend route must:

- Resolve and require the MathApex tenant.
- Verify the authenticated user belongs to that tenant.
- Include `tenantId` in queries for tenant-owned records.
- Verify referenced course, assessment, enrollment, student, and gamification records belong to the same tenant.
- Reject cross-tenant IDs instead of silently returning data.

Frontend MathApex helpers and feature flags control visibility, but they do not replace server authorization.

## Data model

### Assessment attempts

Add an immutable `AssessmentAttempt` record that groups a complete submission instead of treating individual question answers as an entire attempt.

Required fields:

- `id`
- `tenantId`
- `studentId`
- `assessmentType`: `QUIZ`, `EXAM`, or `COMPREHENSIVE_EXAM`
- `assessmentId`
- `courseId` when applicable
- `attemptNumber`
- `titleSnapshot`
- `startedAt`
- `submittedAt`
- `scorePercent`
- `earnedScore`
- `totalScore`
- `correctCount`
- `wrongCount`
- `unansweredCount`
- `answersJson`
- `isBest`
- timestamps

Use a unique constraint on `(studentId, assessmentType, assessmentId, attemptNumber)` and indexes for `(tenantId, studentId, submittedAt)` and `(assessmentType, assessmentId)`.

Existing `QuizAttempt`, `ExamResult`, and `ComprehensiveExamResult` records remain during migration. New submissions write the immutable attempt first and update legacy summary rows only where current application flows still require them.

### Gamification profile and ledger

Keep XP and points as separate concepts:

- `totalXp`: level progression under existing gamification rules.
- `lifetimePoints`: all points ever earned, used for ranking.
- `availablePoints`: spendable balance after reward redemption.

Add `lifetimePoints` to `UserGamificationProfile`. Point awards increment both `lifetimePoints` and `availablePoints`. Reward redemption decrements only `availablePoints`.

Extend `GamificationActivityLog` usage as the points ledger. Every points entry must include:

- `pointsDelta`
- action type
- source/reference type and ID
- tenant and student
- actor ID and actor role for manual awards
- student-visible reason for manual awards
- idempotency key
- structured metadata containing previous best, new best, ratio, and correct-answer counts for exam awards
- timestamp

The idempotency key is unique for each award event. Exam awards use a stable key derived from the student, assessment type, assessment ID, and effective best attempt. Manual requests use a server-issued request ID.

### Activity events

Derive weekly activity from authoritative records where possible:

- Exam completion from immutable assessment attempts.
- Grade percentage from graded immutable attempts.
- Assignment completion from successful submissions.
- Attendance and absence from finalized attendance records.

If existing tables cannot represent a required event reliably, add a tenant-scoped `StudentActivityEvent` with event type, source type and ID, occurred time, numeric value, and metadata. A unique source key prevents duplicate events.

### Attendance

Provider attendance is the primary source when available. Store imported attendance with provider/session identifiers and synchronization state. Teachers may correct imported attendance through an audited update.

A failed or incomplete provider synchronization remains `PENDING`; it must not create an absence. Absence is recorded only when the session has closed and provider data or a teacher has explicitly finalized the student as absent.

### Commerce

Orders and approved payment requests are authoritative for paid status. Enrollment source determines non-paid statuses:

- Successful order or approved payment request: `PAID`
- Zero-price enrollment: `FREE`
- Admin/teacher assignment: `ASSIGNED`

Paid history displays the immutable order-item or payment-request title, exact amount paid, currency, payment status, payment date, and order/invoice reference. It must not recalculate past purchases from the course's current price.

## Weekly Activity

Replace the hardcoded dashboard chart with a real multi-line Sunday-to-Saturday chart.

Series:

- Exams taken: count per day.
- Grades achieved: daily average percentage on a secondary 0–100 axis.
- Live attendance: count per day.
- Absences: count per day.
- Completed assignments: count per day.

Use the tenant timezone to determine week boundaries. Empty days return zero. Tooltips show raw counts and grade percentages. The API returns explicit day keys so RTL/LTR presentation cannot change date semantics.

Proposed endpoint:

`GET /users/dashboard/weekly-activity?weekStart=YYYY-MM-DD`

The response contains seven ordered days, each series value, timezone, and date range. The endpoint accepts only the current authenticated student.

## Student sidebar

- Remove the Upgrade Plan card completely for MathApex students.
- Keep Recorded Sessions active when its tenant feature is enabled.
- Rename the results navigation item to `Assessment Results` in English and the corresponding clear Arabic label.
- Keep Gamification visible when the MathApex capability and gamification feature are enabled.

The Upgrade Plan removal is tenant-scoped; no other tenant's sidebar changes under this specification.

## Recorded Sessions

Recorded Sessions lists:

- Every published `VIDEO` lesson from active enrolled courses.
- Past live sessions with an available replay URL.

The server verifies active enrollment and course tenant ownership on every list and playback access request. Results include course, chapter/lesson, thumbnail, duration, type, schedule date when applicable, and a safe learning route. Unpublished videos, unenrolled courses, and raw unauthorized URLs are excluded.

## Purchases and billing

### My Purchases

Show all enrollment history, not only marketplace orders. Each row shows:

- Course title
- Enrollment date
- Source status: Paid, Free, or Assigned
- Payment status when paid
- Exact paid line amount and currency
- Order or payment reference
- Link to details when a payment record exists

### Billing History

`Total Spent` sums successful paid course transactions only. `Total Orders` counts successful paid orders/payment records consistently and excludes rejected or pending payments. The transaction list shows each purchased course line separately so multi-course orders do not hide course names or prices.

Invoice actions are enabled only when an invoice/order detail exists; placeholder buttons are removed or disabled with a clear explanation.

## Assessment Results

The sidebar opens one page with exactly two top-level icon tabs.

### Quizzes

Show minor tests and lesson quizzes. Each assessment card includes:

- Quiz name
- Attempts used and allowed
- Best score and total score
- Correct, wrong, and unanswered counts
- Expandable attempt history

### Exams

Show regular formal exams plus comprehensive/final exams. Assignments are excluded and remain on the Assignments page. Each exam card includes:

- Exam name and course
- Attempts used and allowed
- Best grade and total grade
- Correct, wrong, and unanswered counts
- Expandable attempt history

### Attempt history

Every attempt row shows submission date, attempt number, score, total score, correct/wrong/unanswered counts, and whether it is the best attempt. Attempts are immutable after grading except through a separately audited regrade process.

Proposed endpoint:

`GET /users/assessment-results?type=quiz|exam`

Pagination is required. The response groups immutable attempts by assessment and calculates summary values server-side.

## Automatic points engine

The tenant setting defines `pointsPerCorrectAnswer`, defaulting to `1`.

On a submitted graded attempt:

1. Persist the immutable attempt.
2. Calculate exact correct-answer count server-side.
3. Load the previous best correct-answer count for that student and assessment.
4. If the new count is not higher, post no points.
5. If higher, calculate:

   `delta = (newBestCorrect - previousBestCorrect) * pointsPerCorrectAnswer`

6. In one transaction, mark the effective best attempt, update lifetime and available points, and append the idempotent ledger entry.

This produces the requested replacement behavior without deleting audit history. The student's exam-derived total always equals the highest correct-answer result, while the ledger records only the positive difference.

No admin or teacher action is required.

### Historical backfill

Backfill each student's historical best result once. Exact correct counts are reconstructed from stored answers and answer keys when available. Legacy summaries with an exact stored `correctCount` use that value.

If exact correct answers cannot be reconstructed safely, do not fabricate points from a percentage. Record a `BACKFILL_SKIPPED_INSUFFICIENT_DATA` audit item for review. Backfill reruns are idempotent and cannot double-credit students.

## Manual point awards

Add separate role-protected endpoints:

- Admin: award a positive integer to any active MathApex student.
- Teacher/instructor: award a positive integer only to a student enrolled in one of that educator's courses or classes.

Every request requires a trimmed, non-empty reason. The server records amount, reason, actor ID, actor role, student, tenant, and timestamp. The student sees the award in recent points activity with the amount, reason, and awarding role. Internal IDs and private staff data are not exposed.

## Gamification and leaderboard

Activate and populate:

- Overview
- Achievements
- Leaderboard
- Challenges
- Rewards

Overview shows level/XP, lifetime points, available points, current rank, streaks, and recent point activity.

Rank includes all active MathApex students and orders by:

1. `lifetimePoints` descending
2. time the final tied total was first achieved ascending
3. user ID ascending as a stable final tie-break

Leaderboard rows show first name and avatar for other students. The authenticated student's row may show their full identity and is visually highlighted. Pagination and current-user rank are returned by the server.

Rewards spend available points only. Achievements and challenges continue to use tenant-owned definitions and must not read definitions from another tenant.

## Profile permissions

For MathApex students:

- Name is read-only.
- Email is read-only.
- Phone, city, bio, avatar, and password remain editable subject to existing validation.

The UI renders name and email as disabled/read-only fields with explanatory text. The update request omits them.

The student profile API rejects attempts to submit `name` or `email` for a MathApex student, even if the request is crafted manually. Admin and authorized educator management endpoints remain separate and are not restricted by this student rule.

## API client and backend source parity

Before feature work, reconcile source and runtime drift:

- Restore or recreate missing TypeScript source for enrollment and admin routes currently represented only in compiled output.
- Add all dashboard-used methods to the canonical `lib/api.ts`.
- Remove or consolidate conflicting methods in `lib/api-client.ts`.
- Ensure backend TypeScript compilation succeeds from source.
- Do not implement new behavior only in `backend/dist`.

This foundation is a release blocker because recorded sessions, gamification, reminders, and points pages currently call missing or inconsistent client methods.

## Error handling

- Cross-tenant or unauthorized references: reject without leaking record existence.
- Duplicate assessment submission: return the original committed result; do not duplicate points.
- Partial grading failure: roll back attempt finalization and points together.
- Points update contention: use a transaction and unique idempotency key; retry safe database conflicts.
- Attendance provider timeout: retain pending synchronization and permit retry.
- Missing replay/video access: show an unavailable state, not a raw broken URL.
- Missing payment snapshot: label the record for support review and never substitute the current course price.
- Empty dashboard sections: show truthful empty states, never placeholder metrics.
- Feature disabled: hide navigation and return a clear feature-unavailable API response.

## Migration and rollout

1. Add schema fields and tables using additive migrations.
2. Restore backend source parity and compile from source.
3. Backfill lifetime points from valid existing point ledger entries.
4. Backfill immutable assessment attempts where reliable source data exists.
5. Run the historical best-result points backfill idempotently.
6. Compare profile totals against ledger sums and emit a discrepancy report.
7. Deploy with new MathApex capabilities disabled.
8. Verify authorization, totals, activity dates, payment snapshots, and sample attempt histories.
9. Enable capabilities only for the MathApex tenant.
10. Confirm other tenants receive unchanged navigation, APIs, and behavior.

Rollback disables the tenant capability first. Additive data remains for audit and a corrected deployment; rollback must not delete point or payment history.

## Testing

Introduce a repeatable automated test setup because the repository currently has no configured application test runner.

### Backend unit tests

- Points delta for first, lower, equal, and higher attempts.
- Configurable points ratio.
- Idempotent duplicate submission and backfill.
- Lifetime versus available balance behavior.
- Rank tie-break ordering.
- Weekly timezone and Sunday-to-Saturday boundaries.
- Payment status and totals.
- Attendance pending/finalized behavior.

### Backend integration tests

- MathApex student can read only their activity, results, recordings, purchases, and profile.
- Another tenant cannot access the new endpoints or MathApex IDs.
- Teacher can award only an assigned student and must provide a reason.
- Admin can award an active MathApex student.
- Student cannot update name or email through a crafted request.
- Assessment finalization and points ledger commit atomically.

### Frontend component tests

- Sidebar labels, active links, and removed Upgrade Plan card.
- Multi-line chart handles seven zero or populated days.
- Results render exactly Quizzes and Exams tabs.
- Attempt expansion and right/wrong values.
- Paid, Free, and Assigned enrollment rows.
- Lifetime points, available points, rank, leaderboard privacy, and manual award reason.
- Read-only name and email.

### End-to-end tests

- Complete and retake an exam; verify only the best-score difference is credited.
- Browse all video lessons from an enrolled course through Recorded Sessions.
- Complete a paid enrollment and verify purchases and billing line details.
- Correct provider attendance as a teacher and verify the student's weekly chart.
- Verify a non-MathApex tenant remains unchanged.

## Acceptance criteria

The work is accepted when:

- All listed values come from persisted, tenant-scoped data rather than hardcoded placeholders.
- The weekly chart covers all five required metrics from Sunday through Saturday.
- Recorded Sessions contains authorized course videos and replays.
- Purchases and billing show source/payment state, exact course title, and paid amount.
- Assessment Results has exactly two top-level tabs; new attempts have complete per-attempt breakdowns, while unreconstructable legacy data is explicitly audited rather than fabricated.
- Exam points update automatically and idempotently according to best correct-answer count.
- Admin and authorized teacher manual awards require and expose a reason.
- Lifetime points, available points, rank, leaderboard, achievements, challenges, and rewards are functional.
- MathApex students cannot modify name or email through UI or API.
- Automated tenant-isolation tests prove other tenants are unaffected.
