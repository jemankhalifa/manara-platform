import prisma from '../config/database';
import { getTenantId } from '../config/tenant-context';

export const PURCHASE_POLICY_GROUP = 'purchase';

export const PURCHASE_POLICY_KEYS = {
  course: 'course_purchase_enabled',
  categoryBundle: 'category_bundle_purchase_enabled',
  subscriptions: 'subscriptions_purchase_enabled',
  chapter: 'chapter_purchase_enabled',
  lesson: 'lesson_purchase_enabled',
} as const;

export type PurchaseMode = keyof typeof PURCHASE_POLICY_KEYS;

export interface PlatformPurchasePolicy {
  course_purchase_enabled: boolean;
  category_bundle_purchase_enabled: boolean;
  subscriptions_purchase_enabled: boolean;
  chapter_purchase_enabled: boolean;
  lesson_purchase_enabled: boolean;
}

export const DEFAULT_PURCHASE_POLICY: PlatformPurchasePolicy = {
  course_purchase_enabled: true,
  category_bundle_purchase_enabled: true,
  subscriptions_purchase_enabled: false,
  chapter_purchase_enabled: false,
  lesson_purchase_enabled: false,
};

const MODE_MESSAGES: Record<PurchaseMode, string> = {
  course: 'Full course purchase is disabled for this platform',
  categoryBundle: 'Category bundle purchase is disabled for this platform',
  subscriptions: 'Subscriptions are disabled for this platform',
  chapter: 'Chapter (section) purchase is disabled for this platform',
  lesson: 'Individual lesson purchase is disabled for this platform',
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

function parseFeatures(raw: string | null | undefined): Record<string, boolean> {
  const obj = parseJsonRecord(raw);
  const out: Record<string, boolean> = {};
  for (const [k, v] of Object.entries(obj)) {
    if (typeof v === 'boolean') out[k] = v;
  }
  return out;
}

/** Build effective policy from tenant JSON (defaults when keys are absent). */
export function policyFromTenantRecord(tenant: {
  generalSettings?: string | null;
  features?: string | null;
}): PlatformPurchasePolicy {
  const gs = parseJsonRecord(tenant.generalSettings);
  const features = parseFeatures(tenant.features);

  const courseOff = gs.course_purchase_enabled === false;
  const categoryOff = gs.category_purchase_enabled === false;

  return {
    course_purchase_enabled: !courseOff,
    category_bundle_purchase_enabled: !categoryOff,
    subscriptions_purchase_enabled: features.subscriptions === true,
    chapter_purchase_enabled: gs.chapter_purchase_enabled === true,
    lesson_purchase_enabled: gs.lesson_purchase_enabled === true,
  };
}

/** generalSettings fields exposed to the storefront (explicit booleans). */
export function purchasePolicyToGeneralSettings(
  policy: PlatformPurchasePolicy
): Record<string, boolean> {
  return {
    course_purchase_enabled: policy.course_purchase_enabled,
    category_purchase_enabled: policy.category_bundle_purchase_enabled,
    chapter_purchase_enabled: policy.chapter_purchase_enabled,
    lesson_purchase_enabled: policy.lesson_purchase_enabled,
  };
}

export async function getTenantPurchasePolicy(tenantId: string): Promise<PlatformPurchasePolicy> {
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { generalSettings: true, features: true },
  });
  if (!tenant) {
    return { ...DEFAULT_PURCHASE_POLICY };
  }
  return policyFromTenantRecord(tenant);
}

export async function updateTenantPurchasePolicy(
  tenantId: string,
  input: Partial<PlatformPurchasePolicy>
): Promise<PlatformPurchasePolicy> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT id FROM Tenant WHERE id = ${tenantId} FOR UPDATE`;
    const tenant = await tx.tenant.findUnique({
      where: { id: tenantId },
      select: { generalSettings: true, features: true },
    });
    if (!tenant) throw new Error('Tenant not found');

    const current = policyFromTenantRecord(tenant);
    const next: PlatformPurchasePolicy = { ...current, ...input };

    const gs = parseJsonRecord(tenant.generalSettings);
    const features = parseFeatures(tenant.features);

    const mergedGs = {
      ...gs,
      course_purchase_enabled: next.course_purchase_enabled,
      category_purchase_enabled: next.category_bundle_purchase_enabled,
      chapter_purchase_enabled: next.chapter_purchase_enabled,
      lesson_purchase_enabled: next.lesson_purchase_enabled,
    };

    const mergedFeatures = {
      ...features,
      subscriptions: next.subscriptions_purchase_enabled,
    };

    await tx.tenant.update({
      where: { id: tenantId },
      data: {
        generalSettings: JSON.stringify(mergedGs),
        features: JSON.stringify(mergedFeatures),
      },
    });

    return next;
  });
}

async function resolveTenantIdForAssertion(explicitTenantId?: string | null): Promise<string> {
  const fromContext = explicitTenantId ?? getTenantId();
  if (fromContext) return fromContext;
  throw new Error('Tenant context required for purchase checks');
}

export async function assertPurchaseModeEnabled(
  mode: PurchaseMode,
  tenantId?: string | null
): Promise<void> {
  const id = await resolveTenantIdForAssertion(tenantId);
  const policy = await getTenantPurchasePolicy(id);
  if (!isModeEnabledInPolicy(policy, mode)) {
    throw new Error(MODE_MESSAGES[mode]);
  }
}

export function isModeEnabledInPolicy(
  policy: PlatformPurchasePolicy,
  mode: PurchaseMode
): boolean {
  switch (mode) {
    case 'course':
      return policy.course_purchase_enabled === true;
    case 'categoryBundle':
      return policy.category_bundle_purchase_enabled === true;
    case 'subscriptions':
      return policy.subscriptions_purchase_enabled === true;
    case 'chapter':
      return policy.chapter_purchase_enabled === true;
    case 'lesson':
      return policy.lesson_purchase_enabled === true;
    default:
      return false;
  }
}

/** @deprecated Use getTenantPurchasePolicy — kept for callers migrating off global policy. */
export async function getPlatformPurchasePolicy(): Promise<PlatformPurchasePolicy> {
  const tenantId = getTenantId();
  if (tenantId) return getTenantPurchasePolicy(tenantId);
  return { ...DEFAULT_PURCHASE_POLICY };
}

export function clearPlatformPurchasePolicyCache(): void {
  /* no-op: per-tenant policy is read from Tenant row */
}
