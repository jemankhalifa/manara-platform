# Bluebook-style Student Exam UI

**Date:** 2026-07-08  
**Status:** Approved by user (approach B — shared player for all student exams)  
**Scope:** Every student-facing exam/quiz (lesson quiz + MathApex public tests)

## Goals

Redraw the student exam experience to match Bluebook-style screenshots:

1. Top-right tools: **Highlight**, **Reference**, **Calculator**
2. Admin/teacher can upload a **Reference** PDF or image when creating an exam
3. Bottom-left **X of Y** opens a question-map popup
4. **Flag / Mark for Review** marks hard questions; they appear **red** in the popup
5. Student can jump to any question (not only sequential Previous/Next)
6. Highlight lets the student mark portions of the **question text**

## Non-goals (this phase)

- Full eliminate/strike-through tool for options (can follow later)
- Separate annotation persistence across devices/sessions (in-memory / sessionStorage is enough for v1)
- Changing scoring / grading rules

## Architecture

### Shared student player

Create one reusable component, e.g. `components/exams/bluebook-exam-player.tsx`, used by:

| Surface | Entry |
|---|---|
| Lesson quiz | `/learning/[courseId]/quiz/[lessonId]` and quiz tab inside learning page |
| MathApex public tests | `/tests/[id]` |

Existing thinner UIs (`LessonQuiz`, MathApex interactive player) become adapters that feed questions + settings into the shared player, or get replaced by it once recovered/restored.

### Settings / Reference storage

Extend quiz settings JSON already stored in lesson `content` / `attachedQuiz` (and MathApex test settings if present):

```ts
type ExamPlayerSettings = {
  passingScore?: number
  requiredToContinue?: boolean
  timeLimit?: number
  timeLimitEnabled?: boolean
  /** PDF or image URL uploaded by admin/teacher */
  referenceUrl?: string | null
  /** Optional MIME/helper: "pdf" | "image" */
  referenceType?: "pdf" | "image" | null
}
```

Admin/instructor quiz builder + MathApex test editor get a **Reference upload** field (PDF or image) that writes `referenceUrl` (+ inferred type).

Student player:

- If `referenceUrl` exists → Reference icon enabled → opens modal (iframe for PDF, `<img>` for image)
- If missing → icon disabled / toast “لا يوجد مرجع لهذا الاختبار”

### Top toolbar

| Control | Behavior |
|---|---|
| Highlight | Toggle highlight mode; when on, selecting text inside the question body wraps/applies a yellow mark |
| Calculator | Opens existing Desmos calculator panel/modal |
| Reference | Opens reference modal when `referenceUrl` is set |

Layout mirrors screenshots: tools top-right (or start side in RTL), timer center if enabled.

### Question map (bottom-left “X of Y”)

Popup grid of all questions:

| State | Visual |
|---|---|
| Current | Thick border / filled focus |
| Answered | Checkmark |
| Flagged for review | **Red** background / red badge |
| Answered + flagged | Checkmark **and** red treatment |
| Unanswered | Neutral |

Click any cell → jump to that question index and close popup.

### Flag

Per-question toggle (“Mark for Review” / علم). Flagged IDs kept in component state (optionally `sessionStorage` keyed by exam id). Does **not** affect grading — review aid only.

### Highlight (question text)

- Applies only to question **text** (not option images/controls)
- Student selects a range → highlight wraps selection (or paints spans)
- Cleared when leaving the question or via clear-on-toggle-off if simpler; per-question map of ranges is preferred if low-cost
- No server persistence in v1

## Admin/Teacher UX

In quiz builder settings (course content) and MathApex test create/edit:

- Upload Reference (accept `application/pdf,image/*`)
- Preview + remove
- Persist URL into settings JSON with the rest of quiz settings

## Recovery prerequisite

Several quiz-related source files are currently missing from `public_html` while built `.next` artifacts still exist. Implementation plan must:

1. Restore sources from the latest usable backup / agent transcript / reconstructed from `.next` where needed  
2. Then implement the shared player and wiring

Known missing (non-exhaustive):

- `components/learning/lesson-quiz.tsx`
- `components/mathapex/mathapex-interactive-test-player.tsx`
- `components/admin/courses/quiz-builder.tsx`
- `app/learning/[id]/page.tsx`
- `app/learning/[id]/quiz/[lessonId]/page.tsx`
- `app/tests/[id]/page.tsx`

## Success criteria

- Student opens any lesson quiz or public test and sees Bluebook-style chrome
- Highlight works on question text
- Calculator opens
- Reference opens uploaded PDF/image when admin set one
- “X of Y” popup shows answers with ✓ and flagged items in red
- Clicking any number jumps there
- Flag persists for the session

## Out of scope follow-ups

- Option eliminate (strike) tool
- Server-side sync of flags/highlights
- Exact pixel-perfect Bluebook branding clone beyond layout/behavior parity
