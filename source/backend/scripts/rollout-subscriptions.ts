/**
 * Rollout subscriptions feature:
 *  - Set subscriptions=false for every existing tenant.
 *  - Set subscriptions=true for the money-map tenant only.
 *  - Seed default global plans (3/6/12 months) for money-map if it has none.
 *
 * Idempotent: safe to run multiple times.
 *
 * Run: npx tsx scripts/rollout-subscriptions.ts
 */
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const MONEY_MAP_KEYS = ['money-map', 'moneymap', 'money_map'];
const MONEY_MAP_NAME_REGEX = /money[-_ ]?map/i;

function isMoneyMapTenant(t: { slug: string; subdomain: string; name: string; domain: string | null }): boolean {
  if (MONEY_MAP_KEYS.includes(t.slug?.toLowerCase())) return true;
  if (MONEY_MAP_KEYS.includes(t.subdomain?.toLowerCase())) return true;
  if (t.domain && MONEY_MAP_NAME_REGEX.test(t.domain)) return true;
  if (MONEY_MAP_NAME_REGEX.test(t.name)) return true;
  return false;
}

function safeParseFeatures(raw: string | null): Record<string, unknown> {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? (parsed as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

async function rolloutFeatureFlag() {
  const tenants = await prisma.tenant.findMany({
    select: { id: true, name: true, slug: true, subdomain: true, domain: true, features: true },
  });

  console.log(`\nFound ${tenants.length} tenant(s). Updating subscriptions flag...\n`);

  let moneyMapTenantId: string | null = null;

  for (const t of tenants) {
    const features = safeParseFeatures(t.features);
    const enable = isMoneyMapTenant(t);
    features.subscriptions = enable;

    await prisma.tenant.update({
      where: { id: t.id },
      data: { features: JSON.stringify(features) },
    });

    const tag = enable ? 'ON ' : 'OFF';
    console.log(`  [${tag}] ${t.subdomain.padEnd(28)} ${t.name}`);

    if (enable) {
      moneyMapTenantId = t.id;
    }
  }

  if (!moneyMapTenantId) {
    console.warn('\n⚠ No money-map tenant found. Skipping default plans seed.');
  }

  return moneyMapTenantId;
}

async function seedMoneyMapPlans(tenantId: string) {
  const existing = await prisma.globalPlan.count({ where: { tenantId } });
  if (existing > 0) {
    console.log(`\n✓ money-map already has ${existing} global plan(s). Skipping seed.`);
    return;
  }

  const plans = [
    { name: 'اشتراك 3 شهور', durationDays: 90, price: 299, isActive: true },
    { name: 'اشتراك 6 شهور', durationDays: 180, price: 549, isActive: true },
    { name: 'اشتراك سنوي', durationDays: 365, price: 999, isActive: true },
  ];

  await prisma.globalPlan.createMany({
    data: plans.map((p) => ({ ...p, tenantId })),
  });

  console.log(`\n✓ Seeded ${plans.length} default global plan(s) for money-map:`);
  for (const p of plans) {
    console.log(`    - ${p.name.padEnd(20)} (${p.durationDays} days) — ${p.price}`);
  }
}

async function main() {
  console.log('==================================================');
  console.log('  Subscriptions Feature Rollout');
  console.log('==================================================');

  const moneyMapTenantId = await rolloutFeatureFlag();

  if (moneyMapTenantId) {
    await seedMoneyMapPlans(moneyMapTenantId);
  }

  console.log('\n✅ Done.\n');
}

main()
  .catch((err) => {
    console.error('\n❌ Rollout failed:', err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
