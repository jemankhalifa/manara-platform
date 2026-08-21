import prisma from '../config/database';

const BRANDING_CONTACT_KEYS = ['contactPhone', 'contactEmail'] as const;

export async function getTenantBrandingContactFields(
  tenantId: string,
): Promise<{ contactPhone: string | null; contactEmail: string | null }> {
  const rows = await prisma.platformSetting.findMany({
    where: {
      group: 'branding',
      key: { in: [...BRANDING_CONTACT_KEYS] },
      OR: [{ tenantId: null }, { tenantId }],
    },
    select: { tenantId: true, key: true, value: true },
  });

  const merged: Record<string, string> = {};
  for (const row of rows) {
    if (row.tenantId === null) merged[row.key] = row.value;
  }
  for (const row of rows) {
    if (row.tenantId === tenantId) merged[row.key] = row.value;
  }

  const phone = String(merged.contactPhone ?? '').trim();
  const email = String(merged.contactEmail ?? '').trim();
  return {
    contactPhone: phone || null,
    contactEmail: email || null,
  };
}

/** Tenant-scoped branding contact fields only — no global platform fallback. */
export async function getTenantOwnedBrandingContactFields(
  tenantId: string,
): Promise<{ contactPhone: string | null; contactEmail: string | null }> {
  const rows = await prisma.platformSetting.findMany({
    where: {
      tenantId,
      group: 'branding',
      key: { in: [...BRANDING_CONTACT_KEYS] },
    },
    select: { key: true, value: true },
  });

  const merged: Record<string, string> = {};
  for (const row of rows) merged[row.key] = row.value;

  const phone = String(merged.contactPhone ?? '').trim();
  const email = String(merged.contactEmail ?? '').trim();
  return {
    contactPhone: phone || null,
    contactEmail: email || null,
  };
}

export function resolveTenantContactField(
  tenantColumn: string | null | undefined,
  ownedBranding: string | null | undefined,
): string | null {
  const column = String(tenantColumn ?? '').trim();
  if (column) return column;
  const branding = String(ownedBranding ?? '').trim();
  return branding || null;
}

export async function upsertTenantBrandingContactPhone(
  tenantId: string,
  contactPhone: string | null,
): Promise<void> {
  const value = String(contactPhone ?? '').trim();
  if (!value) {
    await prisma.platformSetting.deleteMany({
      where: { tenantId, group: 'branding', key: 'contactPhone' },
    });
    return;
  }

  const existing = await prisma.platformSetting.findFirst({
    where: { tenantId, group: 'branding', key: 'contactPhone' },
  });
  if (existing) {
    await prisma.platformSetting.update({
      where: { id: existing.id },
      data: { value },
    });
    return;
  }

  await prisma.platformSetting.create({
    data: { tenantId, group: 'branding', key: 'contactPhone', value },
  });
}

export async function upsertTenantBrandingContactEmail(
  tenantId: string,
  contactEmail: string | null,
): Promise<void> {
  const value = String(contactEmail ?? '').trim();
  if (!value) {
    await prisma.platformSetting.deleteMany({
      where: { tenantId, group: 'branding', key: 'contactEmail' },
    });
    return;
  }

  const existing = await prisma.platformSetting.findFirst({
    where: { tenantId, group: 'branding', key: 'contactEmail' },
  });
  if (existing) {
    await prisma.platformSetting.update({
      where: { id: existing.id },
      data: { value },
    });
    return;
  }

  await prisma.platformSetting.create({
    data: { tenantId, group: 'branding', key: 'contactEmail', value },
  });
}
