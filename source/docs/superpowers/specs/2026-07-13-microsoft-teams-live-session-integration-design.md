# Microsoft Teams Live Session Integration — Design

**Date:** 2026-07-13  
**Status:** Approved

## Goal

Add **Microsoft Teams** as a live-session meeting provider with Zoom parity: when a tenant admin schedules a `LIVE_SESSION` lesson with provider `teams`, the platform auto-creates a Teams online meeting and stores the join URL.

The feature is **disabled by default for all tenants**. Super admin gates access; tenant admin enables it and configures per-tenant Azure app credentials plus delegated Microsoft OAuth.

## Approach

Mirror the existing Zoom pattern (`PlatformSetting` credentials + service + course-content sync hook), with an extra OAuth connect step for delegated Graph API access.

## Feature gating (two layers)

### Layer 1 — Super admin (`Tenant.features`)

| Key | Default | Meaning |
|-----|---------|---------|
| `teams_integration` | `false` | Tenant may see Teams settings and use Teams as a live provider |

Update defaults in:

- `backend/src/modules/settings/tenant-config.controller.ts` (`DEFAULT_FEATURES`)
- `backend/src/modules/super-admin/super-admin.service.ts`
- `lib/tenant-theme.ts` (`TenantFeatureKey`, `DEFAULT_TENANT_FEATURES`)
- Super-admin tenant create / manage / edit UIs
- `docs/super-admin-tenant-management-api.md`

Existing tenants without the key inherit `false` via merge with defaults.

`live_sessions` remains the module gate for the student live-sessions UI. Teams provider additionally requires `teams_integration`.

### Layer 2 — Tenant admin (`PlatformSetting` group `teams`)

| Key | Purpose |
|-----|---------|
| `teams_enabled` | Tenant admin on/off after super admin allows the feature |
| `teams_client_id` | Azure AD app client ID (per tenant) |
| `teams_client_secret` | Azure AD app client secret (mask on read) |
| `teams_azure_tenant_id` | Azure directory ID; fallback `organizations` |
| `teams_access_token` | Delegated Graph access token (never expose to frontend) |
| `teams_refresh_token` | Refresh token (never expose to frontend) |
| `teams_token_expires_at` | ISO expiry |
| `teams_connected_email` | Display-only connected account |

**Usable when:** `teams_integration === true` AND `teams_enabled === true` AND OAuth connected (refresh token present) AND client id/secret set.

## Credentials & OAuth flow

### Azure app (tenant-owned)

Each tenant registers its own Azure AD app with:

- Redirect URI: `{API_BASE}/api/admin/integrations/teams/callback` (or equivalent under existing admin auth)
- Delegated permissions: `OnlineMeetings.ReadWrite`, `User.Read`, `offline_access`
- Admin consent as required by their Microsoft tenant

### Connect Microsoft

1. Tenant admin saves client ID, secret, optional Azure tenant ID.
2. Clicks **Connect Microsoft** → backend builds authorize URL → redirect to Microsoft.
3. Callback exchanges `code` for tokens; stores tokens + connected email in `PlatformSetting`.
4. **Disconnect** clears tokens and connected email (keeps client id/secret).

OAuth state must be tenant-scoped and CSRF-safe (signed/short-lived state including `tenantId` + admin user id).

### Settings API

Reuse `GET/PUT /api/admin/settings/teams`:

- On **GET**: return non-secret fields; mask `teams_client_secret` like `ai_api_key`; **omit** access/refresh tokens; expose `teams_connected: boolean` and `teams_connected_email`.
- On **PUT**: allow updating enable flag and Azure app fields; do not allow clients to write raw tokens via this endpoint.

Additional routes:

- `GET /api/admin/integrations/teams/connect` — returns authorize URL or redirects
- `GET /api/admin/integrations/teams/callback` — OAuth callback
- `POST /api/admin/integrations/teams/disconnect` — clear tokens
- Optional: `GET /api/admin/integrations/teams/status` → `{ allowed, enabled, configured, connected }`

All routes require tenant admin auth and `teams_integration` feature.

## Backend service

New `backend/src/services/teams.service.ts` (parallel to `zoom.service.ts`):

- `getTeamsAppSettings()` — client id/secret/azure tenant
- `isTeamsConfigured()` — app settings + refresh token present + `teams_enabled`
- `getAccessToken()` — refresh if expired; persist new tokens
- `createTeamsMeeting({ topic, startTime, durationMinutes })` — Graph `POST /me/onlineMeetings`
- Returns `{ joinUrl, meetingId }`

On token refresh failure, clear tokens and return null / throw a clear “reconnect Microsoft” error.

### Course content sync

In admin course content sync (same place as Zoom):

```
if LIVE_SESSION && meetingProvider === 'teams' && scheduledAt && !meetingUrl:
  require teams_integration + isTeamsConfigured()
  createTeamsMeeting(...)
  set meetingUrl = joinUrl
```

If Teams is selected but not usable, fail the save with a clear error (do not silently leave empty URL).

Default provider remains `"zoom"` when unspecified.

## Frontend

### Admin Settings (`app/admin/settings/page.tsx`)

- New tab **Microsoft Teams**, wrapped in `FeatureGate feature="teams_integration"`.
- Toggle Enable Teams.
- Fields: Client ID, Client Secret, Azure Tenant ID.
- Connect / Disconnect Microsoft buttons + connected email status.
- Help text: redirect URI and required Graph permissions.

### Course content editor (`app/admin/courses/[id]/content/page.tsx`)

- Add **Teams** provider button beside Zoom when `teams_integration` is enabled.
- Prefer disabling Teams selection when status says not connected (or show inline hint).

### Payload (`lib/course-content-payload.ts`)

- Allow `meetingProvider: "teams"`; do not change default away from Zoom.

### Super admin

- Add `teams_integration` toggle (label EN/AR) on tenant create, edit, and manage pages; default unchecked / `false`.

### Student experience

- No change: `/dashboard/live-sessions` already joins any `meetingUrl`.

## Data model

No Prisma migration. Reuse:

- `Lesson.meetingProvider` (`"teams"`)
- `Lesson.meetingUrl`
- `Lesson.scheduledAt`
- `PlatformSetting` for credentials/tokens
- `Tenant.features` JSON for `teams_integration`

## Security

- Never return access/refresh tokens to the browser.
- Mask client secret on read.
- OAuth callback validates state and admin session/tenant.
- Feature checks on every Teams settings and connect endpoint.
- Store tokens only in tenant-scoped `PlatformSetting`.

## Out of scope (v1)

- Meeting update/cancel when lesson is rescheduled or deleted
- Course player live-join UI (students use dashboard live-sessions)
- Google Meet
- Platform-wide Azure app
- Enforcing `maxLiveSessions` package limits
- Restoring admin module TypeScript source (edit existing compiled paths / available TS as needed)

## Acceptance criteria

1. New tenants and existing tenants have `teams_integration` effectively `false` until super admin enables it.
2. With feature off, Teams settings tab and Teams provider button are hidden; Teams APIs return forbidden.
3. With feature on, tenant admin can save Azure credentials, connect Microsoft, enable Teams, and disconnect.
4. Saving a live lesson with provider Teams + schedule auto-creates a meeting and persists `meetingUrl`.
5. Students can join via existing live-sessions page.
6. Zoom behavior unchanged.
