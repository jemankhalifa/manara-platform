/**
 * MathApex Academy tenant helpers — backend only.
 */
import prisma from '../config/database';
import { getTenantId } from '../config/tenant-context';

export const MATHAPEX_SUBDOMAIN = 'mathapex-academy';

/** Tenants that use past-exam tests besides MathApex branding. */
export const PAST_TESTS_SUBDOMAINS = ['mathapex-academy', 'zakaria-sakr'];

export function isPastTestsTenantRecord(tenant: {
  subdomain?: string | null;
  name?: string | null;
  customDomain?: string | null;
} | null | undefined): boolean {
  if (!tenant) return false;
  if (isMathapexTenantRecord(tenant)) return true;
  const blob = `${tenant.subdomain || ''} ${tenant.name || ''} ${tenant.customDomain || ''}`
    .toLowerCase()
    .replace(/[\s_.]/g, '-');
  return PAST_TESTS_SUBDOMAINS.some((sub) => blob.includes(sub));
}

export function isMathapexTenantRecord(tenant: {
  subdomain?: string | null;
  name?: string | null;
  customDomain?: string | null;
} | null | undefined): boolean {
  if (!tenant) return false;
  const blob = `${tenant.subdomain || ''} ${tenant.name || ''} ${tenant.customDomain || ''}`
    .toLowerCase()
    .replace(/[\s_.]/g, '-');
  return (
    blob.includes('mathapex-academy') ||
    blob.includes('mathapexacademy') ||
    blob.includes('mathapex') ||
    blob.includes('math-apex')
  );
}

export async function getCurrentMathapexTenant() {
  const tenantId = getTenantId();
  if (!tenantId) return null;
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { id: true, subdomain: true, name: true, customDomain: true },
  });
  if (!tenant || !isMathapexTenantRecord(tenant)) return null;
  return tenant;
}

export async function getCurrentPastTestsTenant() {
  const tenantId = getTenantId();
  if (!tenantId) return null;
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { id: true, subdomain: true, name: true, customDomain: true },
  });
  if (!tenant || !isPastTestsTenantRecord(tenant)) return null;
  return tenant;
}

export async function requirePastTestsTenant() {
  const tenant = await getCurrentPastTestsTenant();
  if (!tenant) {
    throw new Error('PAST_TESTS_TENANT_REQUIRED');
  }
  return tenant;
}

export async function requireMathapexTenant() {
  const tenant = await getCurrentMathapexTenant();
  if (!tenant) {
    throw new Error('MATHAPEX_TENANT_REQUIRED');
  }
  return tenant;
}
