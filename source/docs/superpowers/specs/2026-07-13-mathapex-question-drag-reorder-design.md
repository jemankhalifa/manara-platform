# MathApex question drag-and-drop reorder

**Date:** 2026-07-13  
**Status:** Approved for implementation planning  
**Surfaces:** Test questions page, Import-from-bank modal, Question Bank page (admin + teacher/instructor)

## Goal

Let admins and teachers drag questions to control display order in:

1. A MathApex test’s question list
2. The question bank (per folder/category)
3. The “Import from bank” modal on the test questions page

Order saves immediately on drop. Importing from the bank appends questions in that bank folder’s saved order.

## Non-goals

- Reordering across different bank folders in one drag
- Syncing bank order into tests that already imported copies (imported rows are independent `MathApexTestQuestion` records)
- Changing lesson-quiz reorder (already implemented via framer-motion `Reorder`)

## Approach

Reuse the existing course quiz pattern: framer-motion `Reorder` + drag handle, optimistic UI, bulk reorder API.

## Data model

### Test questions (existing)

`MathApexTestQuestion.order` (`Int`, default `0`, indexed with `mathApexTestId`) already exists. Lists and public test delivery already use `orderBy: { order: 'asc' }`.

### Question bank (new)

Add to `QuestionBankItem`:

- `order Int @default(0)`
- `@@index([category, order])`

**Create:** new items get `max(order) + 1` within the same category bucket (`null` / uncategorized = one bucket).

**Backfill:** on migrate (or one-shot service backfill), assign `order` by current `createdAt` ascending within each category so existing UI does not shuffle randomly after deploy.

**List:** `listQuestionBank` sorts by `{ category: 'asc', order: 'asc' }` (or category then order; uncategorized last is acceptable if it matches current folder UI).

## API

Admin and instructor mirrors for both endpoints.

### Reorder test questions

`PUT /admin/tests/:id/questions/reorder`  
`PUT /instructor/tests/:id/questions/reorder`

Body:

```json
{ "questionIds": ["uuid-1", "uuid-2", "..."] }
```

Behavior:

- Validate the test belongs to the MathApex past-tests tenant context (same as other test endpoints).
- Validate every id belongs to that test and the array is a permutation of all (or of the subset being reordered — **explicit choice:** full list of current test question ids in desired order).
- Set `order = index` for each id in a transaction.
- Return success (optional: updated test with questions).

### Reorder question bank

`PUT /admin/question-bank/reorder`  
`PUT /instructor/question-bank/reorder`

Body:

```json
{ "category": "SAT", "itemIds": ["uuid-1", "uuid-2", "..."] }
```

- `category` may be `null` / omitted for the uncategorized folder (same sentinel as UI `__uncategorized__` mapped server-side to `category: null`).
- Validate every id is in that category bucket.
- Set `order = index` within that bucket only.
- Do not change items in other categories.

### Import from bank

When copying bank items into a test (`_copyQuestionBankItemsToMathApexTest`):

1. Load selected bank items.
2. Sort by `(category, order)` ascending (stable tie-break by id if needed).
3. Append after current test `max(order) + 1`, preserving that sorted sequence.

Reordering inside the import modal persists to the bank (same reorder API), then Import uses the updated bank order.

## Client

### Shared UI

Small reusable pattern (extract or mirror quiz-builder):

- `Reorder.Group` / `Reorder.Item`
- Grip handle with `useDragControls` (`dragListener={false}`) so edit / delete / checkbox clicks are not captured
- Live renumber labels (`Q1`, `Q2`, …)
- Enable only when the visible list has 2+ items
- RTL: handle on logical start

Used by:

- `MathapexTestQuestionsPageContent` (test list + bank import modal)
- `QuestionBankPageContent` (inside an open folder)

### Persistence UX

- Optimistic local reorder on drop
- Immediately call the matching reorder API
- On failure: restore previous order + error toast
- While a reorder request is in flight for that list, apply the latest dropped order (debounce or replace in-flight with latest payload) — prefer “ignore overlapping drops until response” for simplicity unless UX feels sticky

### Auth

Same admin / instructor (teacher dashboard) routes and roles as existing question CRUD.

## Error / edge cases

| Case | Behavior |
|------|----------|
| API failure | Rollback UI order, toast |
| Empty / single-item list | No drag UI |
| Delete question | Leave order gaps; display still sorts by `order` |
| Partial / invalid id list on API | 400, no partial write |
| Cross-folder drag | Not supported |

## Testing (manual)

1. Admin: reorder test questions → reload → order persists; student/public test shows same order.
2. Teacher: same on teacher-dashboard tests questions page.
3. Bank page: reorder within SAT → reload folder → order persists; EST1 unchanged.
4. Import modal: reorder bank items → Import → new test questions appear in that order after existing ones.
5. Failure simulation (optional): force API error → UI rolls back.

## Out of scope follow-ups

- Auto-compacting `order` after deletes
- Keyboard-only reorder
- Dragging between folders
