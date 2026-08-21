import prisma from '../config/database';
import { getTenantId } from '../config/tenant-context';
import { env } from '../config/env';
import { isTeamsIntegrationAllowedForTenant } from '../lib/teams-integration-feature';

const GRAPH_BASE = 'https://graph.microsoft.com/v1.0';
const TEAMS_SCOPES = 'offline_access User.Read OnlineMeetings.ReadWrite';
const MASKED = '********';

const APP_KEYS = [
  'teams_enabled',
  'teams_client_id',
  'teams_client_secret',
  'teams_azure_tenant_id',
] as const;

const TOKEN_KEYS = [
  'teams_access_token',
  'teams_refresh_token',
  'teams_token_expires_at',
  'teams_connected_email',
] as const;

const ALL_KEYS = [...APP_KEYS, ...TOKEN_KEYS] as const;

type TeamsSettingsMap = Record<string, string>;

async function loadSettingsMap(): Promise<TeamsSettingsMap> {
  const settings = await prisma.platformSetting.findMany({
    where: { key: { in: [...ALL_KEYS] } },
  });
  const map: TeamsSettingsMap = {};
  for (const s of settings) map[s.key] = s.value;
  return map;
}

async function upsertSetting(key: string, value: string): Promise<void> {
  const tenantId = getTenantId() ?? null;
  const existing = await prisma.platformSetting.findFirst({
    where: { key, tenantId },
  });
  if (existing) {
    await prisma.platformSetting.update({
      where: { id: existing.id },
      data: { value, group: 'teams' },
    });
  } else {
    await prisma.platformSetting.create({
      data: { key, value, group: 'teams', tenantId },
    });
  }
}

function azureTenantId(map: TeamsSettingsMap): string {
  const id = map.teams_azure_tenant_id?.trim();
  return id || 'organizations';
}

export interface TeamsPublicStatus {
  allowed: boolean;
  enabled: boolean;
  hasAppCredentials: boolean;
  connected: boolean;
  connectedEmail: string | null;
  clientId: string;
  clientSecretMasked: boolean;
  azureTenantId: string;
  redirectUriHint: string | null;
}

export async function getTeamsPublicStatus(redirectUriHint?: string | null): Promise<TeamsPublicStatus> {
  const allowed = await isTeamsIntegrationAllowedForTenant();
  const map = await loadSettingsMap();
  const hasSecret = !!map.teams_client_secret?.trim();
  return {
    allowed,
    enabled: map.teams_enabled === 'true',
    hasAppCredentials: !!(map.teams_client_id?.trim() && hasSecret),
    connected: !!map.teams_refresh_token?.trim(),
    connectedEmail: map.teams_connected_email?.trim() || null,
    clientId: map.teams_client_id?.trim() || '',
    clientSecretMasked: hasSecret,
    azureTenantId: map.teams_azure_tenant_id?.trim() || '',
    redirectUriHint: redirectUriHint ?? null,
  };
}

/** Settings payload for admin GET (secrets masked, tokens omitted). */
export async function getTeamsSettingsForAdmin(): Promise<Record<string, string>> {
  const map = await loadSettingsMap();
  const status = await getTeamsPublicStatus();
  return {
    teams_enabled: map.teams_enabled === 'true' ? 'true' : 'false',
    teams_client_id: map.teams_client_id ?? '',
    teams_client_secret: map.teams_client_secret?.trim() ? MASKED : '',
    teams_azure_tenant_id: map.teams_azure_tenant_id ?? '',
    teams_connected: status.connected ? 'true' : 'false',
    teams_connected_email: status.connectedEmail ?? '',
  };
}

export function getMicrosoftAuthorizeUrl(params: {
  clientId: string;
  azureTenantId: string;
  redirectUri: string;
  state: string;
}): string {
  const tenant = params.azureTenantId || 'organizations';
  const q = new URLSearchParams({
    client_id: params.clientId,
    response_type: 'code',
    redirect_uri: params.redirectUri,
    response_mode: 'query',
    scope: TEAMS_SCOPES,
    state: params.state,
  });
  return `https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/authorize?${q}`;
}

export async function buildConnectUrl(redirectUri: string, state: string): Promise<string> {
  const map = await loadSettingsMap();
  const clientId = map.teams_client_id?.trim();
  if (!clientId) {
    throw new Error('Save Microsoft Teams Client ID before connecting.');
  }
  if (!map.teams_client_secret?.trim()) {
    throw new Error('Save Microsoft Teams Client Secret before connecting.');
  }
  return getMicrosoftAuthorizeUrl({
    clientId,
    azureTenantId: azureTenantId(map),
    redirectUri,
    state,
  });
}

async function persistTokens(input: {
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
  email?: string | null;
}): Promise<void> {
  await upsertSetting('teams_access_token', input.accessToken);
  if (input.refreshToken) {
    await upsertSetting('teams_refresh_token', input.refreshToken);
  }
  if (typeof input.expiresIn === 'number' && Number.isFinite(input.expiresIn)) {
    const expiresAt = new Date(Date.now() + Math.max(0, input.expiresIn - 60) * 1000).toISOString();
    await upsertSetting('teams_token_expires_at', expiresAt);
  }
  if (input.email != null) {
    await upsertSetting('teams_connected_email', input.email);
  }
}

export async function exchangeAuthorizationCode(code: string, redirectUri: string): Promise<void> {
  const map = await loadSettingsMap();
  const clientId = map.teams_client_id?.trim();
  const clientSecret = map.teams_client_secret?.trim();
  if (!clientId || !clientSecret) {
    throw new Error('Microsoft Teams app credentials are not configured.');
  }

  const tenant = azureTenantId(map);
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: 'authorization_code',
    code,
    redirect_uri: redirectUri,
    scope: TEAMS_SCOPES,
  });

  const res = await fetch(`https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error('[Teams] Token exchange error:', res.status, err);
    throw new Error('Failed to connect Microsoft account. Check Azure app credentials and redirect URI.');
  }

  const json = (await res.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
  };
  if (!json.access_token) {
    throw new Error('Microsoft did not return an access token.');
  }

  let email: string | null = null;
  try {
    const meRes = await fetch(`${GRAPH_BASE}/me?$select=mail,userPrincipalName,displayName`, {
      headers: { Authorization: `Bearer ${json.access_token}` },
    });
    if (meRes.ok) {
      const me = (await meRes.json()) as { mail?: string; userPrincipalName?: string };
      email = me.mail || me.userPrincipalName || null;
    }
  } catch {
    /* ignore profile fetch errors */
  }

  await persistTokens({
    accessToken: json.access_token,
    refreshToken: json.refresh_token,
    expiresIn: json.expires_in,
    email,
  });
}

async function clearTokens(): Promise<void> {
  for (const key of TOKEN_KEYS) {
    await upsertSetting(key, '');
  }
}

export async function disconnectTeams(): Promise<void> {
  await clearTokens();
}

async function refreshAccessToken(map: TeamsSettingsMap): Promise<string | null> {
  const clientId = map.teams_client_id?.trim();
  const clientSecret = map.teams_client_secret?.trim();
  const refreshToken = map.teams_refresh_token?.trim();
  if (!clientId || !clientSecret || !refreshToken) return null;

  const tenant = azureTenantId(map);
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
    scope: TEAMS_SCOPES,
  });

  const res = await fetch(`https://login.microsoftonline.com/${encodeURIComponent(tenant)}/oauth2/v2.0/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error('[Teams] Refresh token error:', res.status, err);
    await clearTokens();
    return null;
  }

  const json = (await res.json()) as {
    access_token?: string;
    refresh_token?: string;
    expires_in?: number;
  };
  if (!json.access_token) {
    await clearTokens();
    return null;
  }

  await persistTokens({
    accessToken: json.access_token,
    refreshToken: json.refresh_token,
    expiresIn: json.expires_in,
  });
  return json.access_token;
}

async function getAccessToken(): Promise<string | null> {
  const map = await loadSettingsMap();
  const access = map.teams_access_token?.trim();
  const expiresAt = map.teams_token_expires_at?.trim();
  if (access && expiresAt) {
    const exp = Date.parse(expiresAt);
    if (!Number.isNaN(exp) && exp > Date.now() + 30_000) {
      return access;
    }
  }
  return refreshAccessToken(map);
}

export async function isTeamsConfigured(): Promise<boolean> {
  const allowed = await isTeamsIntegrationAllowedForTenant();
  if (!allowed) return false;
  const map = await loadSettingsMap();
  if (map.teams_enabled !== 'true') return false;
  if (!map.teams_client_id?.trim() || !map.teams_client_secret?.trim()) return false;
  return !!map.teams_refresh_token?.trim();
}

export interface CreateTeamsMeetingInput {
  topic: string;
  startTime: Date;
  durationMinutes?: number;
}

export interface CreateTeamsMeetingResult {
  joinUrl: string;
  meetingId: string;
}

export async function createTeamsMeeting(
  input: CreateTeamsMeetingInput
): Promise<CreateTeamsMeetingResult | null> {
  if (!(await isTeamsConfigured())) {
    console.error('[Teams] Not configured for this tenant');
    return null;
  }

  const token = await getAccessToken();
  if (!token) {
    console.error('[Teams] No access token — reconnect Microsoft');
    return null;
  }

  const duration = input.durationMinutes ?? 60;
  const start = input.startTime;
  const end = new Date(start.getTime() + duration * 60_000);

  const body = {
    startDateTime: start.toISOString(),
    endDateTime: end.toISOString(),
    subject: input.topic,
  };

  const res = await fetch(`${GRAPH_BASE}/me/onlineMeetings`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.text();
    console.error('[Teams] Create meeting error:', res.status, err);
    return null;
  }

  const json = (await res.json()) as {
    id?: string;
    joinWebUrl?: string;
    joinUrl?: string;
  };
  const joinUrl = json.joinWebUrl || json.joinUrl;
  if (!joinUrl) return null;

  return { joinUrl, meetingId: String(json.id ?? '') };
}

export function getFrontendSettingsRedirect(origin: string, result: 'connected' | 'error', message?: string): string {
  const base = (origin || env.frontendUrl || 'https://e.anmka.com').replace(/\/$/, '');
  const q = new URLSearchParams({ tab: 'teams', teams: result });
  if (message) q.set('teams_msg', message.slice(0, 200));
  return `${base}/admin/settings?${q.toString()}`;
}
