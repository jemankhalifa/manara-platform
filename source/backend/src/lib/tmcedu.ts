/**
 * TMC Edu tenant helpers — backend only. Never affects other tenants.
 */
import prisma from '../config/database';
import { getTenantId } from '../config/tenant-context';

export const TMCEDU_SUBDOMAIN = 'tmcedu-com';

export function isTmceduTenantRecord(tenant: {
  subdomain?: string | null;
  name?: string | null;
  customDomain?: string | null;
} | null | undefined): boolean {
  if (!tenant) return false;
  const blob = `${tenant.subdomain || ''} ${tenant.name || ''} ${tenant.customDomain || ''}`
    .toLowerCase()
    .replace(/[\s_.]/g, '-');
  return blob.includes('tmcedu-com') || blob.includes('tmceducom');
}

export async function getCurrentTmceduTenant() {
  const tenantId = getTenantId();
  if (!tenantId) return null;
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { id: true, subdomain: true, name: true, customDomain: true },
  });
  if (!tenant || !isTmceduTenantRecord(tenant)) return null;
  return tenant;
}
