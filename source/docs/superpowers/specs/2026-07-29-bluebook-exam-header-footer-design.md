# Bluebook Exam Player — Header & Footer Chrome

**Date:** 2026-07-29  
**Status:** Approved and implemented (2026-07-29)  
**Scope:** `components/exams/bluebook-exam-player.tsx` during active question taking  
**Companion:** `canvases/exam-header-footer-layout.canvas.tsx`

## Goal

Reduce vertical chrome so more of the viewport is available for the question. Match the client’s requested single-row header and inline footer navigation.

## Problems (current)

1. Header reads as staggered bands (title / timer / tools) instead of one aligned row.
2. Module context is weak — buried in `(M1)` title suffix or a long section breadcrumb.
3. “Question X of Y” sits above the footer with empty space between Prev and Next.

## Approach (chosen)

**Layout-only pass in the existing Bluebook player** — no new components, no scoring/timer logic changes.

Rejected alternatives:

- **Rebuild chrome as new shared Shell component** — overkill for two region tweaks.
- **Match College Board pixel-for-pixel** — client asked for the Target layout we drew, not a third-party clone.

## Header (single row)

Use a 3-column grid: `1fr | auto | 1fr`, `items-center`, compact vertical padding (`py-1.5` / `py-2`).

| Zone | Content | Typography |
|------|---------|------------|
| Left | Exam `title` (truncate). When multi-module active: second line **only** `Module N` / `الوحدة N` (semibold, secondary). | Title: `text-sm`/`sm:text-base` bold/semibold. Module: `text-[11px]`/`text-xs` semibold `#64748B`. |
| Center | Timer `mm:ss` (mono bold) + Hide/Show under it when time limit active. | Keep existing timer behavior. |
| Right | Tools + Exit, `items-center`, no vertical offset. | Unchanged tool menu / exit handlers. |

### Module label rules

- **Show** when `activeModuleKey` + `modulePlan` are set (in-module taking).
- Format: `Module ${moduleNumber}` / `الوحدة ${moduleNumber}` only — **not** the full `Section … — Module …` breadcrumb.
- Non-module exams: title only (no second line).

## Footer (single row)

Same 3-column grid pattern inside the existing footer bar:

| Zone | Content |
|------|---------|
| Left | Previous (outline) — unchanged behavior |
| Center | Navy pill `Question X of Y` / `السؤال X من Y` with chevron — opens existing question map |
| Right | Next or Finish / Finish module — unchanged behavior |

### Movement

- Remove the floating question pill + progress bar block currently above the footer inside `<main>`.
- Keep question-map popup anchored to the footer (`absolute` near the pill).

## Out of scope

- Option card styling, Mark for Review, Desmos, Reference modal
- Intro / module-picker / results screens
- Timer countdown or finish rules
- RTL behavioral changes beyond existing `dir` / icon mirroring

## Acceptance

1. On desktop and mobile widths used today, header shows title (+ Module when applicable), timer, and tools on **one** horizontal band with shared vertical centering.
2. Module label is clearly readable as “Module 1” / “Module 2” (or Arabic equivalent) during multi-module takes.
3. Footer is one row: Previous · Question X of Y · Next/Finish.
4. Question map still opens from the centered pill; jump/flag visuals unchanged.
