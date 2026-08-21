import prisma from '../config/database';
import { getTenantId } from '../config/tenant-context';

export async function isTeamsIntegrationAllowedForTenant(
  tenantId?: string | null
): Promise<boolean> {
  const id = tenantId ?? getTenantId();
  if (!id) return false;
  const tenant = await prisma.tenant.findUnique({
    where: { id },
    select: { features: true },
  });
  if (!tenant?.features) return false;
  try {
    const parsed = JSON.parse(tenant.features) as Record<string, unknown>;
    return parsed.teams_integration === true;
  } catch {
    return false;
  }
}
