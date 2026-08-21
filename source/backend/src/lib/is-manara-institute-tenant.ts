import prisma from '../config/database';
import { getTenantId } from '../config/tenant-context';

const MANARA_TENANT_ID = '4e1e98c2-b038-439f-a2fd-12a8ba0f75dd';

export function isManaraInstituteTenantRecord(tenant: {
  id?: string;
  subdomain?: string | null;
  name?: string | null;
} | null | undefined): boolean {
  if (!tenant) return false;
  if (tenant.id === MANARA_TENANT_ID) return true;
  const sub = (tenant.subdomain || '').toLowerCase();
  const name = (tenant.name || '').toLowerCase();
  const blob = `${sub} ${name}`.replace(/[\s_-]/g, '');
  return (
    sub.includes('manara-institute') ||
    sub === 'manarainstitute' ||
    name.includes('manara institute') ||
    name.includes('manara-institute') ||
    blob.includes('manarainstitute')
  );
}

export async function isCurrentTenantManaraInstitute(): Promise<boolean> {
  const tenantId = getTenantId();
  if (!tenantId) return false;
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { id: true, subdomain: true, name: true },
  });
  return isManaraInstituteTenantRecord(tenant);
}

export const MANARA_INTERACTIVE_LESSON_TYPES = [
  'INTERACTIVE_FLOW',
  'FLASHCARDS',
  'INTERACTIVE_IMAGE',
] as const;

export function isManaraInteractiveLessonType(type: string): boolean {
  return (MANARA_INTERACTIVE_LESSON_TYPES as readonly string[]).includes(type);
}
