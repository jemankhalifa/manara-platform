# Spec: Tenant admin control for Home → Success Stories (EmbryoBloom)

## Goal

For the tenant `embryobloom-academy.e.anmka.com`, allow the **tenant admin** (via `/admin`) to control the Home page **Success Stories** marquee block rendered by the page builder (`pageKey="home"`, block type `successStories`).

Also update the Success Stories cards UI to:

- support **image-only story cards** (image replaces story text area)
- **keep the top-left label** (e.g. "Student")
- **remove** the decorative circle in the top-right corner
- **do not trim** the story text (preserve whitespace/newlines)

Non-goals:

- rework the entire homepage builder for all blocks (we target the Success Stories block first)
- implement a general media library (uploads can reuse existing upload endpoint patterns)

## Current architecture (as-is)

- Tenant homepage uses `components/home/tenant-home-page.tsx` and renders `MarketingPageBuilderSection pageKey="home"`.
- `MarketingPageBuilderSection` reads blocks from `themeCtx.config.pageBuilderConfig.pages.home.blocks`.
- `SuccessStoriesBlock` is `components/page-builder/blocks/success-stories-block.tsx`.

## Proposed solution (recommended)

### 1) Extend `successStories` block data schema

Add new fields under `block.data`:

- `title`: localized object `{ ar?: string; en?: string; ... }`
- `subtitle`: localized object `{ ar?: string; en?: string; ... }`
- `speedSeconds`: number
- `contentMode`: `"text"` | `"image"` (default `"text"`)
- `items`: array of story items

Each story item:

- `label`: string (top-left label, e.g. "Student" / "طالبة")
- `text`: string (optional; used when `contentMode="text"`)
- `imageUrl`: string (optional; used when `contentMode="image"`)

Validation rules:

- When `contentMode="text"`: item must have `text` (non-empty after minimal validation) and `label` can be optional (fallback to "Student").
- When `contentMode="image"`: item must have `imageUrl` and `label` can be optional (fallback to "Student").

Trimming rule:

- **Do not call `.trim()`** on `text`. Preserve exact content including leading/trailing whitespace and newlines.
- For `label`, we may normalize with minimal safety (e.g. convert to string) but should avoid trimming as well unless there is a strong reason.

### 2) Update frontend rendering (`SuccessStoriesBlock`)

Rendering changes:

- Keep top-left `label` text in the header row.
- Remove the current decorative element in the header (the top-right circle/square).
- Body area:
  - If `contentMode === "image"`: render an image (prefer `next/image`) using `imageUrl`, scaled to fit the card (object-contain or cover per final design).
  - If `contentMode === "text"`: render story text with `whitespace-pre-wrap` (already present) and **no trimming**.

Empty states:

- If no items are configured, keep a small placeholder set so the section isn’t blank.

### 3) Add tenant-admin controls in `/admin`

Add an admin UI to manage the home page Success Stories block for the current tenant.

Location options:

- **Option A (preferred)**: new route `app/admin/home/page.tsx` (or `app/admin/homepage/page.tsx`)
- Option B: add a new tab inside `app/admin/settings/page.tsx` (e.g. “Home Page”)

UI capabilities:

- Edit `title` and `subtitle` (AR + EN)
- Edit `speedSeconds`
- Choose `contentMode`: Text vs Image
- Manage items:
  - Add item
  - Remove item
  - Reorder items (simple up/down buttons is enough)
  - Per-item fields:
    - `label` (text input)
    - if Text mode: `text` textarea (saved as typed; preserve whitespace)
    - if Image mode: `imageUrl` via upload button + preview

Save behavior:

- Persist into tenant config storage so `/api/v1/tenant/config` returns updated `pageBuilderConfig`.
- Trigger tenant theme refresh event so the public site updates without needing a redeploy.

### 4) Backend persistence

Persist the updated `pageBuilderConfig` for the tenant through existing tenant config settings.

Implementation detail constraints:

- Must be tenant-scoped (uses current tenant resolved by middleware).
- Must be admin-auth protected (`ADMIN` role).

Possible backend approach:

- Add endpoints under `/api/admin/tenant-config/page-builder` (GET/PUT) to read/update `pageBuilderConfig`.
- Store in DB in whatever field currently backs `tenantConfigController.getConfig` for `pageBuilderConfig`.

### 5) Image upload

Reuse existing upload patterns used elsewhere in admin (e.g. avatar upload) for storing an image and receiving a stable URL/path.

Requirements:

- Accept `image/*`
- Return a URL/path that works in `next/image` given `next.config.mjs` remote patterns and the existing `/uploads` rewrite.

## Acceptance criteria

On `https://embryobloom-academy.e.anmka.com/`:

- Admin can edit Success Stories content from `/admin`.
- When `contentMode="image"`, each card shows:
  - top-left label (e.g. "Student")
  - **no** decorative circle in top-right
  - an image in the body (instead of story text)
- When `contentMode="text"`, each card shows:
  - top-left label
  - story text with preserved whitespace/newlines
  - **no trimming** behavior

## Rollout / safety

- Default behavior remains `contentMode="text"` if the field isn’t present in existing configs.
- The renderer must be defensive against malformed block data.

