# EmbryoBloom Success Stories Admin Control Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let tenant admins manage Home → Success Stories cards (text or image-only) from the admin dashboard, and update the public tenant homepage accordingly.

**Architecture:** Store the Success Stories configuration inside the tenant’s `tenant.siteContent.pageBuilderConfig.pages.home.blocks[]` (block type `successStories`). Expose tenant-admin endpoints under `/api/admin/homepage/success-stories` to read/update this config. Frontend admin UI calls these endpoints and uses existing `/api/admin/files` to upload images.

**Tech Stack:** Next.js App Router (frontend), Express + Prisma (backend), existing tenant middleware (`X-Tenant-Host`) and admin auth (`ADMIN`).

---

### Task 1: Backend API for Success Stories config (tenant-scoped)

**Files:**
- Modify: `backend/src/modules/admin/admin.routes.ts`
- Modify: `backend/src/modules/admin/admin.controller.ts`
- Modify: `backend/src/modules/admin/admin.service.ts`

- [ ] **Step 1: Add service helpers to read/write tenant pageBuilderConfig**

In `admin.service.ts`, add functions:

```ts
getTenantSuccessStoriesConfig(): Promise<any>
updateTenantSuccessStoriesConfig(input: any): Promise<any>
```

Implementation sketch:

```ts
const tenantId = getTenantId();
const tenant = await prisma.tenant.findUnique({ where: { id: tenantId }, select: { siteContent: true }});
const siteContent = parseJson(tenant.siteContent, {});
const pageBuilderConfig = siteContent.pageBuilderConfig ?? { version: 1, pages: {} };
// read/write pageBuilderConfig.pages.home.blocks; find successStories block; create if missing
// write back tenant.siteContent = JSON.stringify({ ...siteContent, pageBuilderConfig })
```

- [ ] **Step 2: Add controller methods**

In `admin.controller.ts`, add:

```ts
getHomeSuccessStories(req, res)
updateHomeSuccessStories(req, res)
```

- [ ] **Step 3: Add routes**

In `admin.routes.ts`, add:

```ts
router.get('/homepage/success-stories', ...adminAuth, adminController.getHomeSuccessStories);
router.put('/homepage/success-stories', ...adminAuth, adminController.updateHomeSuccessStories);
```

- [ ] **Step 4: Smoke check**

Run backend typecheck/build (or dev server compile) to ensure no TS errors.

---

### Task 2: Frontend — render Success Stories (image-only mode + no trim + remove circle)

**Files:**
- Modify: `components/page-builder/blocks/success-stories-block.tsx`

- [ ] **Step 1: Update parsing**

Stop trimming story text; support:

```ts
contentMode: "text" | "image"
items: [{ label?: string; text?: string; imageUrl?: string }]
```

- [ ] **Step 2: Update card UI**

- Keep top-left label
- Remove decorative element on top-right
- If `contentMode === "image"`, render image body; else render text body with `whitespace-pre-wrap`.

- [ ] **Step 3: Quick manual verification**

Run: `npm run build`
Expected: build succeeds.

---

### Task 3: Frontend — Admin UI to edit Success Stories + upload images

**Files:**
- Modify: `lib/api.ts`
- Modify: `app/admin/settings/page.tsx` (add a new tab “Home Page”)

- [ ] **Step 1: Add API client methods**

In `lib/api.ts` add:

```ts
getAdminSuccessStories()
updateAdminSuccessStories(data)
```

calling:

```ts
/admin/homepage/success-stories  (GET/PUT)
```

- [ ] **Step 2: Add “Home Page” tab UI**

In `app/admin/settings/page.tsx`:

- Add tab `{ key: "home", ... }`
- Create a form for Success Stories:
  - `contentMode` toggle (Text / Image)
  - title/subtitle (AR/EN)
  - speedSeconds
  - items list:
    - label input
    - textarea (text mode) — preserve as typed
    - image uploader (image mode) using `api.uploadAdminFile(formData)` returning a URL/path stored into item.imageUrl
  - save button calls `updateAdminSuccessStories`
  - on success, dispatch `TENANT_THEME_REFRESH_EVENT` so the public site updates.

- [ ] **Step 3: Manual verification**

- Login as tenant admin.
- Update success stories.
- Confirm `https://embryobloom-academy.e.anmka.com/` updates after refresh.

