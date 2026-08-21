import prisma from '../config/database';

export const SESSION_SECURITY_KEY = 'single_device_session_enabled';

export interface PlatformSessionSecurity {
  single_device_session_enabled: boolean;
}

export const DEFAULT_SESSION_SECURITY: PlatformSessionSecurity = {
  single_device_session_enabled: false,
};

function parseJsonRecord(raw: string | null | undefined): Record<string, unknown> {
  if (!raw?.trim()) return {};
  try {
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

export function sessionSecurityFromTenantRecord(tenant: {
  generalSettings?: string | null;
}): PlatformSessionSecurity {
  const gs = parseJsonRecord(tenant.generalSettings);
  return {
    single_device_session_enabled: gs[SESSION_SECURITY_KEY] === true,
  };
}

export async function getTenantSessionSecurity(tenantId: string): Promise<PlatformSessionSecurity> {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { generalSettings: true },
  });
  if (!tenant) return { ...DEFAULT_SESSION_SECURITY };
  return sessionSecurityFromTenantRecord(tenant);
}

export async function updateTenantSessionSecurity(
  tenantId: string,
  input: Partial<PlatformSessionSecurity>
): Promise<PlatformSessionSecurity> {
  const next = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT id FROM Tenant WHERE id = ${tenantId} FOR UPDATE`;
    const tenant = await tx.tenant.findUnique({
      where: { id: tenantId },
      select: { generalSettings: true },
    });
    if (!tenant) throw new Error('Tenant not found');

    const current = sessionSecurityFromTenantRecord(tenant);
    const merged: PlatformSessionSecurity = { ...current, ...input };

    const gs = parseJsonRecord(tenant.generalSettings);
    const mergedGs = {
      ...gs,
      [SESSION_SECURITY_KEY]: merged.single_device_session_enabled,
    };

    await tx.tenant.update({
      where: { id: tenantId },
      data: { generalSettings: JSON.stringify(mergedGs) },
    });

    return merged;
  });

  clearSessionSecurityCache(tenantId);
  return next;
}

const cache = new Map<string, { value: boolean; expires: number }>();
const CACHE_TTL_MS = 60_000;

export async function isSingleDeviceSessionEnabled(tenantId: string | null | undefined): Promise<boolean> {
  if (!tenantId) return false;
  const cached = cache.get(tenantId);
  if (cached && cached.expires > Date.now()) return cached.value;

  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { generalSettings: true },
  });
  const enabled = sessionSecurityFromTenantRecord(tenant ?? {}).single_device_session_enabled;
  cache.set(tenantId, { value: enabled, expires: Date.now() + CACHE_TTL_MS });
  return enabled;
}

/** Students on a tenant with the feature enabled. */
export async function shouldEnforceSingleDeviceForUser(user: {
  role: string;
  tenantId: string | null | undefined;
}): Promise<boolean> {
  if (user.role !== 'STUDENT') return false;
  return isSingleDeviceSessionEnabled(user.tenantId);
}

export function clearSessionSecurityCache(tenantId?: string): void {
  if (tenantId) cache.delete(tenantId);
  else cache.clear();
}
