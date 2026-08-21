import { Request, Response, NextFunction } from 'express';
import prisma from '../config/database';
import { tenantStorage } from '../config/tenant-context';
import { ApiResponse } from '../utils/apiResponse';

let defaultTenantId: string | null = null;

async function getDefaultTenantId(): Promise<string | null> {
  if (defaultTenantId) return defaultTenantId;
  const tenant =
    (await prisma.tenant.findFirst({
      where: { subdomain: 'default', status: 'ACTIVE' },
      select: { id: true },
    })) ||
    (await prisma.tenant.findFirst({
      where: { subdomain: 'demo-academy', status: 'ACTIVE' },
      select: { id: true },
    }));
  if (tenant) defaultTenantId = tenant.id;
  return defaultTenantId;
}

/** True when host is an IP (IPv4/IPv6). Otherwise dotted IPv4 is mistaken for multi-label hostname and breaks tenant resolution. */
function hostLooksLikeIp(hostname: string): boolean {
  const h = hostname.trim();
  if (!h) return false;
  if (h.includes(':')) return true;
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(h);
}

export function extractSubdomain(hostname: string): string | null {
  const clean = hostname.replace(/:\d+$/, '');
  if (hostLooksLikeIp(clean)) return null;
  const baseDomain = (process.env.BASE_DOMAIN || 'e.anmka.com').replace(/:\d+$/, '');
  const baseParts = baseDomain.split('.').length;

  const parts = clean.split('.');
  if (parts.length > baseParts && parts[0] !== 'www') {
    return parts[0];
  }
  return null;
}

export const resolveTenant = async (req: Request, res: Response, next: NextFunction) => {
  const fullPath = req.originalUrl || req.path;
  if (fullPath.startsWith('/api/super-admin') || req.path.startsWith('/super-admin')) {
    return tenantStorage.run({ tenantId: null, isSuperAdmin: true }, () => next());
  }

  const tenantHost = (req.headers['x-tenant-host'] as string) || req.hostname;
  let subdomain = extractSubdomain(tenantHost);

  const cleanHost = tenantHost.replace(/:\d+$/, '');
  const normalizedHost = cleanHost.trim().toLowerCase().replace(/\.+$/, '');
  const hostWithoutWww = normalizedHost.startsWith('www.') ? normalizedHost.slice(4) : normalizedHost;
  const hostWithWww = hostWithoutWww ? `www.${hostWithoutWww}` : normalizedHost;
  const customDomainTenant = await prisma.tenant.findFirst({
    where: {
      customDomain: { in: [normalizedHost, hostWithoutWww, hostWithWww] },
      domainStatus: 'active',
      status: 'ACTIVE',
    },
    select: { id: true, status: true },
  });
  if (customDomainTenant) {
    return tenantStorage.run({ tenantId: customDomainTenant.id, isSuperAdmin: false }, () => next());
  }

  const SUBDOMAIN_ALIASES: Record<string, string> = { mathapex: 'mathapex-academy' };
    if (subdomain && SUBDOMAIN_ALIASES[subdomain]) {
        subdomain = SUBDOMAIN_ALIASES[subdomain];
    }
    if (subdomain && subdomain !== 'default') {
    try {
      const tenant = await prisma.tenant.findUnique({
        where: { subdomain },
        select: { id: true, status: true },
      });

      if (tenant) {
        const isConfigRequest =
          fullPath.endsWith('/tenant/config') ||
          req.path.endsWith('/tenant/config') ||
          fullPath.includes('/v1/tenant/config') ||
          req.path.includes('/v1/tenant/config');
        if (tenant.status !== 'ACTIVE' && !isConfigRequest) {
          return ApiResponse.forbidden(res, 'This platform is currently inactive');
        }

        return tenantStorage.run({ tenantId: tenant.id, isSuperAdmin: false, tenantStatus: tenant.status }, () => next());
      }

      if (process.env.TENANT_STRICT_SUBDOMAINS === 'true') {
        return ApiResponse.notFound(res, 'Platform not found');
      }

      console.warn(`Unknown tenant subdomain "${subdomain}" (host ${cleanHost}); falling back to default tenant`);
    } catch (error) {
      console.error('Tenant resolution error:', error);
      return ApiResponse.error(res, 'Failed to resolve platform');
    }
  }

  const fallbackTenantId = await getDefaultTenantId();
  return tenantStorage.run({ tenantId: fallbackTenantId, isSuperAdmin: false }, () => next());
};

export function resetDefaultTenantCache(): void {
  defaultTenantId = null;
}
