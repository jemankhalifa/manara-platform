# Assignment Lesson Type — Design

**Date:** 2026-07-13  
**Status:** Approved

## Goal

Allow admin and teacher/instructor to add **Assignment** as a course lesson type: create a new course assignment from the content editor, or link an existing assignment from the **same course**.

## Approach

Pointer pattern: lesson `type = ASSIGNMENT`, `content = { "courseAssignmentId": "<uuid>" }`. Reuse existing `CourseAssignment` model and student submit APIs. No Prisma migration.

## Content editor

- New lesson type **Assignment** (admin, teacher, instructor).
- Editor modes:
  1. **Create new** — embed `CourseAssignmentForm` (Exam / PDF, dates, points, bank/file). Course fixed.
  2. **Link existing** — dropdown of same-course assignments not already linked to another lesson.
- On save: create/update assignment via existing APIs, then sync lesson with pointer JSON.
- Lesson title synced with assignment title.

## Backend

- Add `ASSIGNMENT` to `validTypes` and Zod lesson enum.
- Persist `content` pointer; no video/pdf URLs for this type.
- Validate assignment belongs to same course when possible.

## Student learning

- Assignment lessons render a submit card (PDF upload or exam taker).
- Successful submit can mark the lesson complete.

## Out of scope (v1)

- Cross-course linking
- Assigned-only picker inside lesson editor
- `lessonId` FK on `CourseAssignment`
