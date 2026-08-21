# Manara — Content admin sections (mystery tabs)

## What the client may be seeing

Under **Admin → Content**, the SaaS UI can show:

1. **Home Banners / Landing Pages / Trainers / Blog** — standard CMS for all tenants.
2. **Recommendations / FAQ** — Goals Targets tenant only (filtered out for Manara).
3. **Courses Brochure PDF + AI Section + Brand Story (Dr. Sera)** — **EmbryoBloom Academy only**. These drive a clinical AI assistant marketing block and `/about/brand-story`, not a student-facing LMS tutor.

## Decision for Manara

- Do **not** expose or duplicate Dr. Sera / Brand Story for Manara.
- Code already gates those panels with `isEmbryobloomTenant`.
- If Manara admins still see leftover labels in translations, treat as copy noise — capability is not enabled for this tenant.

## Course assignment parity (already SaaS)

- Question Bank → `courseId` (+ optional lesson)
- Content Bank → `courseId` (+ optional lesson)
- Files → `courseId` (+ optional lesson)

No Manara-only fork required; use the existing admin screens.
