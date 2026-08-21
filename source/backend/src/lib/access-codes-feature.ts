import prisma from '../config/database';
import { getTenantId } from '../config/tenant-context';

const DEFAULT_FEATURES: Record<string, boolean> = {
  access_codes: false,
};

function parseFeatures(raw: string | null | undefined): Record<string, boolean> {
  if (!raw) return { ...DEFAULT_FEATURES };
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return { ...DEFAULT_FEATURES, ...(parsed as Record<string, boolean>) };
  } catch {
    return { ...DEFAULT_FEATURES };
  }
}

export async function isAccessCodesEnabledForTenant(tenantId?: string | null): Promise<boolean> {
  const id = tenantId ?? getTenantId();
  if (!id) return false;
  const tenant = await prisma.tenant.findUnique({
    where: { id },
    select: { features: true },
  });
  const features = parseFeatures(tenant?.features ?? null);
  return features.access_codes === true;
}

export async function isRegistrationEnabledForTenant(tenantId?: string | null): Promise<boolean> {
  const id = tenantId ?? getTenantId();
  if (!id) return true;
  const accessCodesOn = await isAccessCodesEnabledForTenant(id);
  if (!accessCodesOn) return true;
  const setting = await prisma.platformSetting.findFirst({
    where: { key: 'registration_enabled', tenantId: id },
    select: { value: true },
  });
  if (!setting) return true;
  return setting.value === 'true';
}
