# DNE SAT Academy Tenant Skin (dnesat.com look)

**Date:** 2026-07-13  
**Status:** Approved by user (Approach 1 — isolated tenant skin; Scope B — marketing + public pages)  
**Tenant:** `dne-sat-academy.e.anmka.com` (also `dnesat.com` / `www.dnesat.com` when custom domain is wired)  
**Reference:** https://dnesat.com/ (structure and visual language; not a verbatim scrape)

## Goals

Recreate the DNE SAT ACADEMY marketing site look and public-page flow for **this tenant only**, on the existing multi-tenant Next.js + Node LMS platform:

1. Homepage sections matching dnesat: hero (with Lottie), about, programs, stats, results, testimonials
2. Custom header / footer for this tenant
3. Custom Courses listing, Course detail chrome, Contact page
4. Auth modal + restyled `/login` and `/register` full pages
5. Same brand colors as dnesat.com EduBlink theme
6. Hardcoded marketing copy, testimonials, and contact numbers matching dnesat

## Non-goals

- Greenfield Next.js + Express + Prisma rewrite
- New auth/courses/dashboard APIs or schema
- Custom student/instructor/admin dashboards (keep platform default)
- Full Tutor LMS feature parity beyond what the platform already provides
- Changing any other tenant’s UI
- CMS/admin-editable marketing copy in this phase (hardcoded by design choice)

## Decisions (locked with user)

| Topic | Choice |
|--------|--------|
| Scope | B — marketing + public pages (home, courses, course detail, contact, auth) |
| Approach | 1 — isolated tenant skin (Speakora / MathApex pattern) |
| Colors | Match dnesat.com exactly |
| Auth UX | C — modal on marketing pages **and** restyled full `/login` / `/register` |
| Copy / contacts | A — hardcoded in tenant content file |
| Hero visual | Lottie from https://dnesat.com/wp-content/uploads/2025/11/Calculator.json |
| Contact route | Platform `/contact` (nav label “Contact Us”) |
| Dashboard | Unchanged platform UI |

## Brand tokens (from dnesat EduBlink)

| Token | Hex | Use |
|--------|-----|-----|
| Primary | `#3E4D9C` | Links, accents, program emphasis |
| Primary soft | `#77A8D7` | Secondary blues |
| Accent CTA | `#ff5b5c` | Primary buttons (Register), highlights |
| Gold | `#f8b81f` | Tertiary accents / awards badge |
| Dark / hero | `#231F40` | Header over hero, dark sections |
| Heading | `#181818` | Body headings |
| Body text | `#808080` | Supporting copy |
| Shade | `#F5F5F5` | Alternating section backgrounds |
| White | `#ffffff` | Content sections |

Fonts: clean sans (platform Poppins/Inter is fine). Structure ready for future Arabic/RTL; this skin is English-first.

## Architecture

### Tenant detection

Create `lib/is-dne-sat-tenant.ts` (and brand constants in `lib/dnesat.ts`):

- Host: `dne-sat-academy.e.anmka.com`, `dnesat.com`, `www.dnesat.com`, subdomain containing `dne-sat` / `dnesat`
- Config fallback: `business_name` / `site_name` containing “DNE SAT” / “dnesat”
- Super-admin record helper: subdomain / name checks (same pattern as Speakora)

### Wiring (minimal shared edits)

| File | Change |
|------|--------|
| `components/home/tenant-home-page.tsx` | Early branch → `DnesatHomePage` + shared/custom Navbar/Footer |
| `components/navbar/navbar.tsx` | Optional dnesat header branch or dedicated `DnesatNavbar` |
| `components/footer/footer.tsx` | Swap to `DnesatFooter` when detector true |
| `app/courses/page.tsx` | If dnesat → `DnesatCoursesPage` |
| `app/courses/[id]/page.tsx` | Dnesat chrome wrapper when detector true |
| `app/contact/page.tsx` | If dnesat → `DnesatContactPage` |
| `app/login/page.tsx` / `app/register/page.tsx` | If dnesat → restyled auth pages |
| `lib/apply-tenant-theme.ts` | Optional force palette on public routes only for this tenant |

Leave alone: `app/dashboard/**`, admin UIs, other tenants’ folders, apex marketing landing.

### New files

```
lib/is-dne-sat-tenant.ts
lib/dnesat.ts                          # colors, nav, copy, programs, testimonials, contacts
public/tenants/dnesat/Calculator.json  # Lottie asset
components/home/dnesat/
  dnesat-home-page.tsx
  dnesat-navbar.tsx                    # or reuse navbar with branch
  dnesat-footer.tsx
  dnesat-hero-section.tsx
  dnesat-marquee.tsx
  dnesat-about-section.tsx
  dnesat-programs-section.tsx
  dnesat-stats-section.tsx
  dnesat-results-section.tsx
  dnesat-testimonials-section.tsx
  dnesat-auth-modal.tsx
components/dnesat/                     # or under home/dnesat/
  dnesat-courses-page.tsx
  dnesat-course-detail-shell.tsx
  dnesat-contact-page.tsx
  dnesat-login-page.tsx
  dnesat-register-page.tsx
```

### Data flow

| Data | Source |
|------|--------|
| Marketing copy, testimonials, contacts, programs labels | `lib/dnesat.ts` (hardcoded) |
| Courses list / detail / enroll | Existing platform APIs (`X-Tenant-Host`) |
| Homepage stats counters | Existing stats endpoint if available; else show `0` |
| Auth register / login / me | Existing auth APIs |
| Contact form | Existing `/api/.../contact` (or platform equivalent) |

No new Prisma models. No new Express app.

## Homepage sections

Order and behavior:

1. **Hero** — “Welcome to” / “DNE SAT ACADEMY”; Lottie calculator (right); infinite marquee (pause on hover); “39+ Premium Awards”; Register (accent) + Login CTAs; open Auth modal.
2. **About** — Eyebrow “About”; H2; mission paragraph; 3 checklist items with check icons.
3. **Programs** — Dynamic map over `programs[]` (SAT / EST / ACT + any extra cards matching dnesat); each links to `/courses?category=…`; Login/Register CTA row below.
4. **Stats** — Students, Courses, Certificates, Minutes of viewing; count-up on scroll into view.
5. **Results** — Marquee variant + “RESULTS” / “DNE SAT ACADEMY” copy.
6. **Testimonials** — Three cards (Sarah Ahmed, Omar Salah, Nour Hany) from hardcoded array.

**Header:** sticky; transparent over hero → solid on scroll; logo left; Home / Courses / Contact Us; Login + Register; Dashboard if authenticated; Register as Instructor.

**Footer:** logo + “Your Path to Top Score”; Useful Links; Egypt WhatsApp/Business/email; Saudi & Gulf block; social icons; © dynamic year · Powered by Anmka.

### Hardcoded contacts (from dnesat)

- WhatsApp: `+201020699544`
- WhatsApp Business: `+201552929994`
- Email: `info@dnesat.com`
- Saudi/Gulf WhatsApp Business / Phone: `+966510169302`

### Marquee taglines

Prepare Smarter · Master SAT, EST & ACT Easily · Your Future Starts Here · Top Instructors · Boost Your Skills — separated by “🔥 DNE SAT ACADEMY 🔥” (or icon equivalent).

## Public pages

### Courses listing (`/courses`)

- Filter chips: All / SAT / EST / ACT (query `?category=`)
- Card: thumbnail, title, short description, View Course
- Fetch existing courses API; client-side or query-param category filter
- Dnesat navbar + footer

### Course detail (`/courses/[id]`)

- Restyle only: title, description, curriculum/modules if API returns them, instructor, price / Enroll CTA
- Same auth/enroll flows as platform
- Dnesat navbar + footer

### Contact (`/contact`)

- Form: name, email, phone, message → existing contact API
- Display Egypt + Saudi/Gulf contact blocks (hardcoded)
- Optional map/availability note if cheap; not required for v1

### Auth

- **Modal** (`DnesatAuthModal`): Sign in / Sign up tabs; Remember me; Lost password → existing forgot-password route; Instructor registration path with instructor role
- **Full pages** `/login` and `/register`: same visual language for direct navigation
- Both call existing JWT auth endpoints

## Animation & interaction

- Marquee: Framer Motion infinite `x` loop; duplicate content for seamless loop; pause on hover
- Stats: `useInView` + count-up from 0
- Header: background/shadow on scroll
- Buttons: `hover:scale-105` + darken
- Testimonials: subtle fade/slide-in on scroll
- Hero: Lottie via `lottie-react` or `dotlottie` (prefer whatever the repo already uses; else add `lottie-react`)

## Error handling

- Stats API failure → show zeros, do not break homepage
- Courses API failure → empty state with retry message
- Contact/auth API errors → inline form errors (existing patterns)
- Detector false → zero dnesat code in render path for other tenants

## Testing / verification

1. On `dne-sat-academy.e.anmka.com`: homepage matches section order and brand colors; Lottie plays
2. Courses / contact / login / register use dnesat chrome
3. Auth modal opens from header CTAs; full pages also work
4. On another tenant (e.g. speakora / default): no dnesat UI
5. Dashboard unchanged for dnesat tenant
6. Mobile: marquee, programs grid, testimonials readable; sticky header usable

## Implementation order

1. Detector + `lib/dnesat.ts` + Lottie asset + theme force on public routes
2. Navbar / Footer / Auth modal
3. Homepage sections
4. Courses listing + detail shell
5. Contact page
6. Login / Register full pages
7. Smoke-test tenant isolation

## Open ops note (not blocking code)

Ensure DB `Tenant` row exists with subdomain `dne-sat-academy` (and `customDomain` = `dnesat.com` when ready). No `.env` change required for the skin itself.
