/**
 * Re-seed platform (course) categories for one tenant or all tenants.
 * Usage:
 *   npx tsx scripts/seed-platform-categories.ts [subdomain]
 *   npx tsx scripts/seed-platform-categories.ts --all
 *
 * Default subdomain: physics-code
 *
 * Categories match prisma/seed.ts (dental/creative defaults); edit the array below if needed.
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const PLATFORM_CATEGORIES: Array<{
  name: string;
  nameEn: string;
  slug: string;
  position: number;
}> = [
  { name: 'Dental Presentations', nameEn: 'Dental Presentations', slug: 'dental-presentations', position: 0 },
  { name: 'AI Dental Content', nameEn: 'AI Dental Content', slug: 'ai-dental-content', position: 1 },
  { name: 'Motion Graphics', nameEn: 'Motion Graphics', slug: 'motion-graphics', position: 2 },
  { name: 'Social Media Content', nameEn: 'Social Media Content', slug: 'social-media-content', position: 3 },
  { name: 'Dental Branding', nameEn: 'Dental Branding', slug: 'dental-branding', position: 4 },
  { name: '3D Visualization', nameEn: '3D Visualization', slug: '3d-visualization', position: 5 },
];

async function seedForTenant(tenantId: string, label: string) {
  let created = 0;
  let updated = 0;
  for (const cat of PLATFORM_CATEGORIES) {
    const existing = await prisma.category.findFirst({
      where: { slug: cat.slug, tenantId, service: 'platform' },
    });
    if (existing) {
      await prisma.category.update({
        where: { id: existing.id },
        data: {
          name: cat.name,
          nameEn: cat.nameEn,
          position: cat.position,
          status: 'active',
        },
      });
      updated++;
    } else {
      await prisma.category.create({
        data: {
          name: cat.name,
          nameEn: cat.nameEn,
          slug: cat.slug,
          position: cat.position,
          service: 'platform',
          status: 'active',
          tenantId,
          price: 0,
          currency: 'USD',
        },
      });
      created++;
    }
  }
  console.log(`[${label}] platform categories: ${created} created, ${updated} updated`);
}

async function main() {
  const arg = process.argv[2];
  const all = arg === '--all';

  if (all) {
    const tenants = await prisma.tenant.findMany({
      where: { status: 'ACTIVE' },
      select: { id: true, subdomain: true, name: true },
    });
    if (tenants.length === 0) {
      console.error('No active tenants found.');
      process.exit(1);
    }
    for (const t of tenants) {
      await seedForTenant(t.id, t.subdomain || t.name);
    }
    console.log(`Done. ${tenants.length} tenant(s).`);
    return;
  }

  const subdomain = arg && arg !== '--all' ? arg : 'physics-code';
  const tenant = await prisma.tenant.findFirst({
    where: { subdomain },
  });
  if (!tenant) {
    const list = await prisma.tenant.findMany({
      select: { subdomain: true, name: true },
      take: 30,
    });
    console.error(`Tenant with subdomain "${subdomain}" not found.`);
    console.error('Available subdomains (sample):', list.map((x) => x.subdomain).join(', ') || '(none)');
    process.exit(1);
  }

  await seedForTenant(tenant.id, subdomain);
  console.log('Done.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
