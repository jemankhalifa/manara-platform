# Tenant Languages + Marketing Page Builder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let Super Admin (per-tenant) toggle enabled languages from the fixed list (`ar/en/fr/tr`) and visually build curated marketing pages (home/about/contact/community/instructors/courses/store) using structured blocks.

**Architecture:** Store settings in existing tenant JSON config: `generalSettings.enabled_languages/default_language` for languages and `siteContent.pageBuilderConfig` for Page Builder. Frontend reads config via existing tenant config flow and renders page-builder blocks when present, otherwise falls back to current hardcoded pages.

**Tech Stack:** Next.js (App Router), Express, Prisma, Zod, React.

---

## File map (what changes where)

**Backend**
- Modify: `backend/src/modules/super-admin/super-admin.validation.ts` (Zod: allow/validate language settings + page builder config)
- Modify: `backend/src/modules/super-admin/super-admin.service.ts` (merge/normalize language settings and `pageBuilderConfig` into `siteContent`)
- Modify: `backend/src/modules/settings/tenant-config.controller.ts` (return merged defaults and include `pageBuilderConfig`)

**Frontend**
- Modify: `lib/tenant-theme.ts` (types + defaults for language settings and page builder config)
- Modify: `lib/server/tenant-config.ts` (merge `pageBuilderConfig` into defaults)
- Modify: `components/providers/ThemeConfigProvider.tsx` (merge defaults; expose enabled languages)
- Modify: `lib/i18n.ts` (ensure locale fallback respects enabled languages + default language)
- Modify: `components/navbar/navbar.tsx` (language switcher: show enabled languages only)
- Create: `components/page-builder/blocks/*.tsx` (curated blocks renderer components)
- Create: `components/page-builder/page-builder-renderer.tsx` (render blocks safely)
- Modify: marketing pages:
  - `app/page.tsx`
  - `app/about/page.tsx`
  - `app/contact/page.tsx`
  - `app/community/page.tsx`
  - `app/instructors/page.tsx`
  - `app/courses/page.tsx`
  - `app/store/page.tsx`
- Modify: `app/super-admin/tenants/[id]/manage/page.tsx` (add “Languages” + “Page Builder” tabs)

---

## Task 1: Add tenant language settings (backend + config response)

**Files:**
- Modify: `backend/src/modules/super-admin/super-admin.validation.ts`
- Modify: `backend/src/modules/super-admin/super-admin.service.ts`
- Modify: `backend/src/modules/settings/tenant-config.controller.ts`

- [ ] **Step 1: Add Zod schema for language toggles**

Add a strict schema:

```ts
const tenantLanguageCodeSchema = z.enum(["ar", "en", "fr", "tr"]);
const enabledLanguagesSchema = z
  .record(tenantLanguageCodeSchema, z.boolean())
  .partial()
  .refine((m) => Object.values(m).filter(Boolean).length >= 1, {
    message: "At least one language must be enabled",
  });

const languageSettingsSchema = z.object({
  enabled_languages: enabledLanguagesSchema.optional(),
  default_language: tenantLanguageCodeSchema.optional(),
});
```

Wire into `updateTenantSchema` and `createTenantSchema` under `generalSettings` validation.

- [ ] **Step 2: Normalize language settings on update**

In `super-admin.service.ts` when merging `generalSettings`:
- merge with defaults `{ ar: true, en: true, fr: false, tr: false }`
- if `default_language` missing, compute from tenant.language or `"ar"`
- if chosen default is disabled, auto-pick first enabled in `[ar,en,fr,tr]`

- [ ] **Step 3: Ensure tenant config endpoint returns the new settings**

In `tenant-config.controller.ts`, include `generalSettings.enabled_languages/default_language` in output (already returns `generalSettings`, but ensure defaults are applied when missing).

- [ ] **Step 4: Backend build**

Run:
- `cd backend && npm run build`

Expected: `tsc` success.

---

## Task 2: Add Page Builder config to tenant config plumbing (backend + shared defaults)

**Files:**
- Modify: `backend/src/modules/super-admin/super-admin.validation.ts`
- Modify: `backend/src/modules/super-admin/super-admin.service.ts`
- Modify: `backend/src/modules/settings/tenant-config.controller.ts`
- Modify: `lib/tenant-theme.ts`
- Modify: `lib/server/tenant-config.ts`

- [ ] **Step 1: Add Zod schema for `pageBuilderConfig`**

Allow top-level input (recommended) `pageBuilderConfig?: any` in Super Admin update payload OR accept it inside `siteContent`.

Minimum safe validation (v1):
- `version === 1`
- pages keys limited to `home/about/contact/community/instructors/courses/store`
- blocks array max length 50
- each block must have `{ id, type, enabled }`

- [ ] **Step 2: Merge `pageBuilderConfig` into `siteContent`**

In `super-admin.service.ts` `updateTenant()`:
- read current `siteContent`
- if `input.pageBuilderConfig` provided:
  - set `mergedSiteContent.pageBuilderConfig = input.pageBuilderConfig`

- [ ] **Step 3: Expose `pageBuilderConfig` in tenant config responses**

In both:
- `tenant-config.controller.ts` (public config)
- `enrichTenant()` (Super Admin get tenant)

Return:
- `pageBuilderConfig` (top-level field) derived from `siteContent.pageBuilderConfig` or default `{ version:1, pages:{} }`

- [ ] **Step 4: Add defaults & types to frontend**

Update `lib/tenant-theme.ts`:
- add `generalSettings.enabled_languages/default_language` defaults
- add `pageBuilderConfig` default
- extend `TenantThemeConfig` type accordingly

Update `lib/server/tenant-config.ts`:
- merge `pageBuilderConfig` deeply (default + tenant override)

---

## Task 3: Frontend locale fallback + language switcher respects enabled languages

**Files:**
- Modify: `lib/i18n.ts`
- Modify: `components/navbar/navbar.tsx`
- Modify: `components/providers/ThemeConfigProvider.tsx`

- [ ] **Step 1: Ensure i18n picks a valid locale**

Implement a helper:
- `getEnabledLanguages(config)` → set of enabled codes
- if current locale not enabled → fallback to `generalSettings.default_language`

Apply in i18n init and in locale switcher handler.

- [ ] **Step 2: Update Navbar language UI**

Only render language options that are enabled.

- [ ] **Step 3: Frontend build**

Run:
- `npm run build`

Expected: Next build success.

---

## Task 4: Page Builder renderer (curated blocks)

**Files:**
- Create: `components/page-builder/page-builder-renderer.tsx`
- Create: `components/page-builder/blocks/hero-block.tsx`
- Create: `components/page-builder/blocks/richtext-block.tsx`
- Create (optional v1): `components/page-builder/blocks/cta-block.tsx`
- (Add more blocks incrementally)

- [ ] **Step 1: Create minimal block set**

Implement initial types used for v1 adoption:
- `hero`
- `richText`
- `cta`

Skip unknown blocks safely.

- [ ] **Step 2: Wire renderer into marketing pages**

For each marketing page:
- read `pageBuilderConfig.pages[pageKey]`
- if exists and has blocks:
  - render `PageBuilderRenderer`
  - else render existing page content

- [ ] **Step 3: Build**

Run:
- `npm run build`

---

## Task 5: Super Admin UI

**Files:**
- Modify: `app/super-admin/tenants/[id]/manage/page.tsx`

- [ ] **Step 1: Add “Languages” tab**

UI:
- 4 toggles: ar/en/fr/tr
- default language radio (only among enabled)
- inline guard: prevent disabling last enabled

Save via existing tenant update call using `generalSettings`.

- [ ] **Step 2: Add “Page Builder” tab**

UI:
- page selector (7 marketing pages)
- blocks list with reorder + enabled toggle + add block
- block editor fields for Hero/RichText/CTA

Save via tenant update call as `pageBuilderConfig`.

- [ ] **Step 3: Manual sanity test**

Pick a tenant:
- disable `fr/tr`
- set default to `en`
- create a RichText block on About page
- open `/about` and verify it renders from builder

---

## Task 6: Deployment refresh

- [ ] Restart relevant PM2 processes (frontend + backend) for the environment hosting these routes.
- [ ] Validate:
  - `GET /api/v1/tenant/config` returns `generalSettings.enabled_languages/default_language` and `pageBuilderConfig`
  - Tenant navbar language list matches enabled languages

