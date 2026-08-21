# Tenant language toggles + marketing Page Builder (Design Spec)

Date: 2026-05-01  
Owner: Super Admin (tenant-level)  
Scope: Multi-tenant LMS (Next.js frontend + Express backend + Prisma)

## Goals

### 1) Tenant language toggles
- Super Admin can enable/disable languages per tenant from the fixed set: **`ar`, `en`, `fr`, `tr`**.
- Must enforce **at least 1 enabled language**.
- Must support a **default language** per tenant.
- Frontend language switcher and routing must respect enabled languages.

### 2) Marketing Page Builder (curated blocks)
- Super Admin can visually build and style marketing pages per tenant:
  - **home**, **about**, **contact**, **community**, **instructors**, **courses**, **store**
- Capabilities:
  - add/reorder/duplicate/delete blocks
  - toggle block visibility
  - edit block content + styling via structured fields (no raw HTML by default)
- Must be safe-by-default: unknown block types are skipped; invalid configs fall back to defaults.

## Non-goals
- Not for admin/dashboard/internal app routes.
- Not a free-form HTML/CSS editor (security + maintenance risk).
- Not a full CMS with media library workflows (we can reuse existing upload logo endpoint later).

## Storage & Data Model

### Where to store
Store both features inside tenant JSON config (consistent with existing `siteContent`, `theme`, `features`, `sectionConfig`, `pageConfig`, `communityConfig` patterns).

We will use `tenant.generalSettings` for language toggles, and `tenant.siteContent` (or a dedicated JSON field if later added) for page builder config.

### A) Languages config (per tenant)
Add keys under `generalSettings`:

```ts
type TenantLanguageCode = "ar" | "en" | "fr" | "tr";

type TenantLanguageSettings = {
  enabled_languages?: Partial<Record<TenantLanguageCode, boolean>>;
  default_language?: TenantLanguageCode;
};
```

#### Defaults
- `enabled_languages`: `{ ar: true, en: true, fr: false, tr: false }`
- `default_language`: if tenant.language exists and is one of the codes → use it, else `"ar"`

#### Validation rules
- Enabled language count must be >= 1
- `default_language` must be enabled; if user disables it:
  - auto-pick the first enabled language in order: `ar`, `en`, `fr`, `tr`

### B) Marketing Page Builder config
Add `pageBuilderConfig` as a single JSON object stored in tenant config.

Recommended placement:
- `siteContent.pageBuilderConfig` (consistent with storing `communityConfig` inside `siteContent` today)

```ts
type PageKey =
  | "home"
  | "about"
  | "contact"
  | "community"
  | "instructors"
  | "courses"
  | "store";

type PageBuilderConfig = {
  version: 1;
  pages: Partial<Record<PageKey, { blocks: PageBlock[] }>>;
};

type PageBlockBase = {
  id: string;              // uuid or nanoid
  enabled: boolean;        // visibility
  type: PageBlockType;     // curated block type
  style?: BlockStyle;      // shared style tokens
};

type BlockStyle = {
  containerMaxWidth?: string;  // e.g. "max-w-6xl"
  background?: string;         // hex or css var
  paddingY?: "sm" | "md" | "lg" | "xl";
  paddingX?: "sm" | "md" | "lg";
  radius?: "none" | "md" | "xl" | "2xl";
  accentColor?: string;        // hex
  textAlign?: "start" | "center";
};

type PageBlockType =
  | "hero"
  | "richText"
  | "stats"
  | "cta"
  | "faq"
  | "gallery"
  | "featureGrid"
  | "testimonials"
  | "contactCards";
```

#### Block content schemas (v1)

**Hero**
```ts
type HeroBlock = PageBlockBase & {
  type: "hero";
  data: {
    badge?: { ar?: string; en?: string; fr?: string; tr?: string };
    title: { ar: string; en: string; fr?: string; tr?: string };
    subtitle?: { ar?: string; en?: string; fr?: string; tr?: string };
    primaryCta?: { label: LocalizedString; href: string };
    secondaryCta?: { label: LocalizedString; href: string };
    imageUrl?: string;
  };
};
```

**RichText** (safe formatting)
```ts
type RichTextBlock = PageBlockBase & {
  type: "richText";
  data: {
    title?: LocalizedString;
    body: LocalizedRichText; // markdown-lite (bold/italic/lists/links), sanitized
  };
};
```

**Stats**
```ts
type StatsBlock = PageBlockBase & {
  type: "stats";
  data: {
    title?: LocalizedString;
    items: { label: LocalizedString; value: string }[];
  };
};
```

**CTA**
```ts
type CtaBlock = PageBlockBase & {
  type: "cta";
  data: {
    title: LocalizedString;
    subtitle?: LocalizedString;
    button: { label: LocalizedString; href: string };
    note?: LocalizedString;
  };
};
```

**FAQ**
```ts
type FaqBlock = PageBlockBase & {
  type: "faq";
  data: {
    title?: LocalizedString;
    items: { q: LocalizedString; a: LocalizedRichText }[];
  };
};
```

**Gallery**
```ts
type GalleryBlock = PageBlockBase & {
  type: "gallery";
  data: {
    title?: LocalizedString;
    images: { url: string; alt?: LocalizedString }[];
    columns?: 2 | 3 | 4;
  };
};
```

**FeatureGrid**
```ts
type FeatureGridBlock = PageBlockBase & {
  type: "featureGrid";
  data: {
    title?: LocalizedString;
    items: { title: LocalizedString; desc?: LocalizedString; icon?: string }[];
  };
};
```

**Testimonials**
```ts
type TestimonialsBlock = PageBlockBase & {
  type: "testimonials";
  data: {
    title?: LocalizedString;
    items: { name: string; role?: string; quote: LocalizedRichText; avatarUrl?: string }[];
  };
};
```

**ContactCards**
```ts
type ContactCardsBlock = PageBlockBase & {
  type: "contactCards";
  data: {
    title?: LocalizedString;
    cards: {
      title: LocalizedString;
      desc?: LocalizedString;
      type: "phone" | "email" | "whatsapp" | "link";
      value: string; // phone/email/url
      buttonLabel?: LocalizedString;
    }[];
  };
};
```

Shared localization types:
```ts
type LocalizedString = Partial<Record<TenantLanguageCode, string>>;
type LocalizedRichText = Partial<Record<TenantLanguageCode, string>>;
```

#### Backwards compatibility
- If `pageBuilderConfig` is missing:
  - Render current hardcoded pages (no behavior change).
- If block type is unknown:
  - Skip it silently (do not break page).
- If `pages[pageKey]` missing:
  - Render current hardcoded page.

## API & Backend Integration

### Tenant config endpoint
`GET /api/tenant/config` already returns `generalSettings` and `siteContent`.
- Ensure `generalSettings.enabled_languages` and `generalSettings.default_language` flow through unchanged.
- Ensure `pageBuilderConfig` is included (from `siteContent.pageBuilderConfig`).

### Super Admin tenant update
`PUT /api/super-admin/tenants/:id`
- Accept `generalSettings` updates with the new keys.
- Accept `pageBuilderConfig` as part of `siteContent` (or as its own top-level input that is merged into `siteContent.pageBuilderConfig`).

### Validation
Use Zod validation in super-admin validation:
- constrain language keys to the fixed list
- enforce “at least 1 enabled”
- enforce default language is enabled
- basic shape validation for pageBuilderConfig:
  - `version === 1`
  - page keys restricted to the 7 marketing pages
  - blocks array max size (e.g. 50)
  - per-block required fields

## Frontend Behavior

### Language toggle effects
- Language switcher:
  - only shows enabled languages
- SSR/CSR locale selection:
  - if requested locale disabled → fallback to default_language
- Persisting locale:
  - keep current behavior (likely stored in cookie/localStorage), but guard with enabled languages.

### Page rendering
For each marketing page:
- Determine `pageKey` for the route
- If `pageBuilderConfig.pages[pageKey]` exists:
  - render blocks in order, applying shared style
- Else render existing hardcoded page

### Visual editor UX (Super Admin)
Add a new tab in `app/super-admin/tenants/[id]/manage`:
- **“Languages”**:
  - toggles for ar/en/fr/tr
  - default language radio
  - inline validation/error message for “must keep at least one”
- **“Page Builder”**:
  - page selector (home/about/contact/community/instructors/courses/store)
  - blocks list with:
    - enable toggle
    - drag/reorder (or up/down buttons like current community builder)
    - duplicate/delete
  - block editor panel:
    - fields per block schema
    - shared style controls (padding/background/accent/radius/maxWidth)
  - Preview link opens actual page in new tab

## Migration / Seeding
- No forced migration required.
- Optional seed: for selected tenants, create initial `pageBuilderConfig` mirroring current layout:
  - start with 1–3 blocks per page (Hero + RichText + CTA)
  - keep old pages active until tenant explicitly enables builder for that page.

## Security & Safety
- RichText uses sanitized markdown-lite renderer (no raw HTML).
- Validate URLs for href fields.
- Enforce max lengths on text fields to avoid huge JSON.

## Success Criteria
- Super Admin can:
  - disable French/ Turkish, keep Arabic/English
  - set default language
  - add a new block to About page and style it
  - reorder blocks on Community page
- Tenants render correct languages and correct content without platform branding bleed.

