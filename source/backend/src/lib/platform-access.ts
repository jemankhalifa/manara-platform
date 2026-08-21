import type { Request } from 'express';
import prisma from '../config/database';
import { BYPASS_TENANT } from '../config/database';
import { getTenantId } from '../config/tenant-context';
import { extractSubdomain } from '../middleware/tenant';

/** Resolve tenant id from Host / X-Tenant-Host (fallback when ALS context is missing). */
export async function resolveTenantIdFromHostHeader(
  hostHeader: string | undefined | null
): Promise<string | null> {
  const raw = String(hostHeader || '').trim();
  if (!raw) return null;

  const clean = raw.replace(/:\d+$/, '').trim().toLowerCase().replace(/\.+$/, '');
  const hostWithoutWww = clean.startsWith('www.') ? clean.slice(4) : clean;
  const hostWithWww = hostWithoutWww ? `www.${hostWithoutWww}` : clean;

  const customDomainTenant = await prisma.tenant.findFirst({
    where: {
      customDomain: { in: [clean, hostWithoutWww, hostWithWww] },
      domainStatus: 'active',
      status: 'ACTIVE',
    },
    select: { id: true },
  });
  if (customDomainTenant) return customDomainTenant.id;

  const subdomain = extractSubdomain(clean);
  if (subdomain && subdomain !== 'default') {
    const tenant = await prisma.tenant.findUnique({
      where: { subdomain },
      select: { id: true },
    });
    if (tenant) return tenant.id;
  }

  return null;
}

export async function resolveEffectiveTenantId(req: Request): Promise<string | null> {
  const hostHeader =
    (req.headers['x-tenant-host'] as string | undefined) ||
    (req.headers.host as string | undefined);
  const fromHost = await resolveTenantIdFromHostHeader(hostHeader);
  if (fromHost) return fromHost;
  return getTenantId();
}

type PlatformUser = { role: string; tenantId?: string | null };

/** True when user may access the current platform (tenant subdomain). */
export async function userAllowedOnPlatform(
  user: PlatformUser,
  req: Request
): Promise<boolean> {
  if (user.role === 'SUPER_ADMIN') return true;

  const effectiveTenantId = await resolveEffectiveTenantId(req);
  if (!effectiveTenantId) return true;
  if (!user.tenantId) return true;

  return user.tenantId === effectiveTenantId;
}

/** Find login user scoped to the current platform — avoids cross-tenant admin@… collisions. */
export async function findLoginUserByEmail(email: string) {
  const identifier = email.toLowerCase().trim();
  const currentTenantId = getTenantId();

  if (currentTenantId) {
    const tenantUser = await prisma.user.findFirst({
      where: { email: identifier, tenantId: currentTenantId },
    });
    if (tenantUser) return tenantUser;

    const globalAdmin = await prisma.user.findFirst({
      where: { email: identifier, role: 'ADMIN', tenantId: null, ...BYPASS_TENANT },
    });
    if (globalAdmin) return globalAdmin;

    const superAdmin = await prisma.user.findFirst({
      where: { email: identifier, role: 'SUPER_ADMIN', ...BYPASS_TENANT },
    });
    if (superAdmin) return superAdmin;

    return null;
  }

  let user = await prisma.user.findFirst({ where: { email: identifier } });
  if (!user) {
    user = await prisma.user.findFirst({
      where: { email: identifier, role: 'SUPER_ADMIN', ...BYPASS_TENANT },
    });
  }
  return user;
}
