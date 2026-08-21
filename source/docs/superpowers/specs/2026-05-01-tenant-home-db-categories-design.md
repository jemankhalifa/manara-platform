## Goal

For tenant subdomains (e.g. `physics-code.e.anmka.com`), show a **Categories** section on the tenant home page that:

- Automatically loads **real platform categories** from the database (Admin → Categories).
- When a student clicks a category, they are redirected to a **subcategories page**.
- The subcategories page shows:
  - the **list of subcategories**, and
  - the **courses inside the selected category**.

This should be tenant-safe: categories/courses must be scoped to the current tenant context.

## Current behavior (problem)

- Home uses `sectionConfig.categories` to decide whether to render a category section.
- The rendered component (`HomeCategoryGrid`) currently reads `siteContent.categories_grid_json` (manual “learning tracks”), not DB categories.
- Result: even when `sectionConfig.categories` is enabled, the tenant may see no meaningful categories section if `categories_grid_json` is empty.

## Proposed solution (approved)

### A) Backend: new public categories API

Add a **public** endpoint under `/api/categories` (no auth required) that returns tenant-scoped categories in a simple shape for the UI.

Endpoints:

- `GET /api/categories/root`
  - Returns root categories (where `parentId` is null), ordered by `position asc, createdAt desc`.
- `GET /api/categories/:slug`
  - Returns:
    - the selected category by `slug`
    - its direct children (subcategories)
    - courses for the selected category (and optionally for children via a query param if desired later)

Tenant scoping:

- Uses existing tenant middleware and Prisma tenant-scoping middleware (AsyncLocalStorage + tenantId injection).
- No cross-tenant leakage by design.

Error handling:

- If category slug not found: return 404.

### B) Frontend: home section reads DB categories

- Replace the tenant home “categories” rendering with a DB-backed component (e.g. `HomeDbCategoriesGrid`).
- The component fetches `GET /api/categories/root` and renders cards.
- Clicking a card navigates to `/categories/[slug]`.

### C) Frontend: dedicated pages

Add new public pages:

- `app/categories/page.tsx`
  - Lists root categories (same as home section, but full page).
- `app/categories/[slug]/page.tsx`
  - Shows:
    - title/breadcrumb for the selected category
    - grid/list of subcategories
    - list/grid of courses inside the selected category

## UX notes

- Home section should render even with zero categories, but show a friendly empty state (e.g. “لا توجد تصنيفات بعد”).
- Subcategories page should show an empty state if:
  - the category has no subcategories, and/or
  - there are no courses in the category.

## Non-goals (for this change)

- No admin UI changes (Admin → Categories already exists).
- No changes to how categories are created or positioned.
- No changes to authentication.

## Test plan

- On `physics-code.e.anmka.com`:
  - Enable `sectionConfig.categories` and confirm home shows root categories from DB.
  - Click a root category → navigates to `/categories/<slug>`.
  - Page shows children subcategories and lists courses belonging to the selected category.
- On base marketing host (`e.anmka.com`):
  - Marketing landing remains unchanged (tenant home page only applies to subdomains).

