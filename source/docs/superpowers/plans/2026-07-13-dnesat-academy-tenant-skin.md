# DNE SAT Academy Tenant Skin Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give `dne-sat-academy` (and `dnesat.com`) a dnesat.com-matching marketing + public-page skin without changing other tenants or the LMS backend.

**Architecture:** Host/config detector + isolated components under `components/home/dnesat/` and `components/dnesat/`, early-branched from existing Speakora/MathApex wiring points. Hardcoded brand/copy in `lib/dnesat.ts`. Existing auth/courses/contact APIs.

**Tech Stack:** Next.js App Router, Tailwind, Framer Motion, lottie-react (add if missing), lucide-react, existing JWT auth APIs.

**Spec:** `docs/superpowers/specs/2026-07-13-dnesat-academy-tenant-skin-design.md`

---

## File map

| Path | Role |
|------|------|
| `lib/is-dne-sat-tenant.ts` | Host + config detector |
| `lib/dnesat.ts` | Colors, nav, copy, programs, testimonials, contacts |
| `public/tenants/dnesat/Calculator.json` | Hero Lottie |
| `components/home/dnesat/*` | Home sections, navbar, footer, auth modal |
| `components/dnesat/*` | Courses, contact, login, register pages |
| Wire: `tenant-home-page`, `footer`, `courses/page`, `courses/[id]`, `contact`, `login`, `register`, optionally `apply-tenant-theme` | |

---

### Task 1: Detector, brand kit, Lottie asset

**Files:**
- Create: `lib/is-dne-sat-tenant.ts`
- Create: `lib/dnesat.ts`
- Create: `public/tenants/dnesat/Calculator.json` (copy from dnesat URL)
- Modify: `package.json` if `lottie-react` / `framer-motion` missing

- [x] **Step 1:** Add detector mirroring Speakora (`isDneSatTenantHost`, `isDneSatTenantConfig`, `isDneSatTenant`, `isDneSatTenantRecord`)
- [x] **Step 2:** Add `lib/dnesat.ts` with colors, nav links, marquee lines, about/results copy, programs[], testimonials[], contacts
- [x] **Step 3:** Download Calculator.json into `public/tenants/dnesat/`
- [x] **Step 4:** Ensure `framer-motion` and `lottie-react` are installed

---

### Task 2: Navbar, Footer, Auth modal

**Files:**
- Create: `components/home/dnesat/dnesat-navbar.tsx`
- Create: `components/home/dnesat/dnesat-footer.tsx`
- Create: `components/home/dnesat/dnesat-auth-modal.tsx`
- Modify: `components/footer/footer.tsx`

- [ ] **Step 1:** Build sticky dnesat navbar (scroll solid, Login/Register → modal, Dashboard if authed)
- [ ] **Step 2:** Build footer with useful links + Egypt + Saudi contacts
- [ ] **Step 3:** Auth modal with sign-in/sign-up tabs using existing auth API client
- [ ] **Step 4:** Footer swap when `isDneSatTenant`

---

### Task 3: Homepage sections

**Files:**
- Create: `components/home/dnesat/dnesat-*.tsx` sections + `dnesat-home-page.tsx`
- Modify: `components/home/tenant-home-page.tsx`

- [ ] **Step 1:** Marquee, hero (Lottie), about, programs, stats, results, testimonials
- [ ] **Step 2:** Compose `DnesatHomePage`
- [ ] **Step 3:** Early branch in `TenantHomePage`

---

### Task 4: Courses listing + detail

**Files:**
- Create: `components/dnesat/dnesat-courses-page.tsx`
- Modify: `app/courses/page.tsx`, `app/courses/[id]/page.tsx` (chrome only)

- [ ] **Step 1:** Filterable courses grid (All/SAT/EST/ACT)
- [ ] **Step 2:** Wire courses page branch
- [ ] **Step 3:** Apply dnesat navbar/footer wrapper on course detail when detector true

---

### Task 5: Contact + Auth full pages

**Files:**
- Create: `components/dnesat/dnesat-contact-page.tsx`, `dnesat-login-page.tsx`, `dnesat-register-page.tsx`
- Modify: `app/contact/page.tsx`, `app/login/page.tsx`, `app/register/page.tsx`

- [ ] **Step 1:** Contact form + contact blocks
- [ ] **Step 2:** Restyled login/register pages
- [ ] **Step 3:** Wire page branches

---

### Task 6: Theme force + smoke verify

**Files:**
- Modify: `lib/apply-tenant-theme.ts` (public routes only)

- [ ] **Step 1:** Force dnesat palette on public routes for this tenant
- [ ] **Step 2:** Verify detector false elsewhere; lint touched files
