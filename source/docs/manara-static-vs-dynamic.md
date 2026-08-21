# Manara Institute — Static vs Dynamic Content Map

Internal reference for tenant `manara-institute` (`4e1e98c2-b038-439f-a2fd-12a8ba0f75dd`).
Prefer Super Admin / Tenant Admin SaaS settings over code for content control.

## Fully dynamic (editable in Admin / Super Admin without deploy)

| Area | Where to edit | Notes |
|------|---------------|--------|
| Logo, favicon, navbar/footer logos | Super Admin → Manage tenant / Brand assets; or Admin Settings → Branding | URLs in `Tenant.logo` + `siteContent.navbar_logo_url*` / `favicon_url*` |
| Theme colors / fonts | Super Admin → Theme; Admin appearance | `Tenant.theme` |
| Hero title/subtitle/badge/CTAs/images | Site Content / Visual editor | `siteContent.hero_*` |
| About / Contact page copy | Site Content fields `about_*`, `contact_*` | |
| Multi-country addresses | Admin Settings → Branding → contact addresses | `contact_addresses_json` (siteContent + branding setting) |
| Social links (FB, IG, LinkedIn, YouTube, …) | Admin Settings → Branding social fields | Syncs to `Tenant.socialMedia` |
| Nav visibility (Store, Instructors, …) | Features + Page Config | `Tenant.features`, `Tenant.pageConfig` |
| CMS pages (e.g. For Organizations) | Admin → Content → Landing Pages | `Content` type `PAGE`, `showInNavbar` |
| Courses, prices, currency per course | Admin → Courses | Course `currency` (platform default from Settings → General → Currency) |
| Store products | Admin → Store | Feature `store` + `store_enabled` |
| Instructors list / applications | Admin instructors + public `/instructors` form | Manara application form is tenant-gated UI over SaaS applications API |
| Certificates + public verify | Admin certificates; public `/verify-certificate` | SaaS verify API |
| Payments (Stripe / PayPal toggles + keys) | Admin Settings → Payments | Already enabled for Manara |
| SCORM / interactive lessons | Feature flags `scorm`, `interactive_lessons` | Author in course builder lesson types |
| Question / Content / Files → course | Admin Question Bank, Content Bank, Files | `courseId` assignment fields |

## Mostly static (code / shared shell — limited tenant CMS)

| Area | Control level |
|------|----------------|
| Navbar/footer structure & link order | Shared components; visibility gated by features/pageConfig/CMS nav |
| Homepage section order | Section config + shared Medex/Manara home orchestrator |
| Manara-specific i18n scrubbing (remove dental/Medex leftovers) | `lib/manara-i18n-overrides.ts` |
| Certificate verify homepage block | Manara-gated component; copy partly from i18n/siteContent |
| About page layout chrome | Shared About page; Manara uses brand primary instead of Medex red |
| “AI Section + Brand Story / Dr. Sera” under Content | **EmbryoBloom-only** — not for Manara; hidden unless embryobloom tenant |

## Feature flags currently on for Manara

`courses`, `store`, `instructors`, `exams`, `certificates`, `assignments`, `live_sessions`, `messages`, `blog`, `recommendations`, `scorm`, `interactive_lessons`

## Open client inputs (do not invent)

- Exact LinkedIn / YouTube profile URLs (Admin → Settings → Branding)
- Final Egypt / Sudan (or other) street addresses for `contact_addresses_json`
- Final “For Organizations” pitch copy if CMS scaffold needs rewriting
