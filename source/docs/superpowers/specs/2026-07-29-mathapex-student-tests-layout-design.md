# MathApex Student Tests Layout (SATNerd-style)

**Tenant:** MathApex Academy only (`mathapex-academy.e.anmka.com`)  
**Page:** `/dashboard/comprehensive-exams`  
**Reference:** https://www.thesatnerd.com/tests.html  
**Approved:** Approach A — hero + stats + month/course filters + module cards

## Goal
Restyle the student Tests page to match TheSATNerd past-tests browsing UX while keeping existing take/retake behavior and results.

## Scope
- MathApex host / feature flag only
- Other tenants keep current course-accordion UI

## Layout
1. Hero: “Practice on Real Tests” + short subtitle
2. Stats row: tests available, months covered, year range
3. Month chips: Show All + month/year from `examMonth`/`examYear`
4. Course chips: secondary filter from enrolled/test course titles
5. Card grid:
   - Cover (if any) + title + month label
   - Two module affordances (Module 1 / Module 2) — link into test landing (multi-module flow)
   - Result badge when attempted
   - Primary CTA: Take Test / Retake when allowed

## Data
- Prefer `examMonth`/`examYear` from MathApex tests
- Fallback for comprehensive/quiz: derived from `createdAt` or “Unscheduled” bucket

## Out of scope
- Public `/tests` page redesign
- Changing scoring/attempt backend rules
