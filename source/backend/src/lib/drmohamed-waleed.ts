/**
 * Dr Mohamed Waleed tenant helpers — backend only. Never affects other tenants.
 * Mirrors the tmcedu.ts pattern.
 */
import prisma from '../config/database';
import { getTenantId } from '../config/tenant-context';

export function isDrMohamedWaleedTenantRecord(tenant: {
  subdomain?: string | null;
  name?: string | null;
  customDomain?: string | null;
} | null | undefined): boolean {
  if (!tenant) return false;
  const blob = `${tenant.subdomain || ''} ${tenant.name || ''} ${tenant.customDomain || ''}`
    .toLowerCase()
    .replace(/[\s_.]/g, '-');
  return blob.includes('drmohamed-waleed');
}

export async function getCurrentDrMohamedWaleedTenant() {
  const tenantId = getTenantId();
  if (!tenantId) return null;
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { id: true, subdomain: true, name: true, customDomain: true },
  });
  if (!tenant || !isDrMohamedWaleedTenantRecord(tenant)) return null;
  return tenant;
}

/** Normalize a submitted parent phone value; returns null when empty/invalid. */
export function normalizeParentPhoneInput(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  return trimmed.slice(0, 20);
}
