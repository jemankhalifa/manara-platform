import type { SeedContext } from '../context';
import { downloadSeedImage } from '../lib/images';

export async function seedTenant(ctx: SeedContext): Promise<void> {
  const { prisma, config } = ctx;
  const subdomain = config.tenantSubdomain;
  const slug = config.tenantSlug;

  let logo: string | null = null;
  if (!config.skipImages) {
    logo = await downloadSeedImage(config.uploadDir, subdomain, {
      width: 400,
      height: 400,
      seed: `${subdomain}-logo`,
    });
  }

  const tenant = await prisma.tenant.create({
    data: {
      name: config.tenantName,
      slug,
      subdomain,
      domain: `${subdomain}.e.anmka.com`,
      logo,
      status: 'ACTIVE',
      plan: 'pro',
      maxUsers: 500,
      contactEmail: `contact@${subdomain}.seed.local`,
      contactPhone: '+201000000000',
      description: 'Fully seeded demo academy for development and QA.',
      language: 'ar',
      address: '123 Demo Street, Cairo, Egypt',
      whatsapp: '+201000000001',
      theme: JSON.stringify({ primaryColor: '#2563eb', secondaryColor: '#0f172a' }),
      features: JSON.stringify({
        courses: true,
        marketplace: true,
        community: true,
        gamification: true,
        events: true,
      }),
    },
  });

  ctx.tenant = tenant;
  ctx.tenantId = tenant.id;

  const settings = [
    { key: 'platform_name', value: config.tenantName, group: 'general' },
    { key: 'currency', value: 'EGP', group: 'general' },
    { key: 'timezone', value: 'Africa/Cairo', group: 'general' },
    { key: 'course_purchase_enabled', value: 'true', group: 'purchase' },
    { key: 'primary_color', value: '#2563eb', group: 'appearance' },
    { key: 'logo', value: logo || '/uploads/placeholder-logo.png', group: 'branding' },
  ];

  for (const s of settings) {
    await prisma.platformSetting.create({
      data: { ...s, tenantId: tenant.id },
    });
  }

  console.log(`  ✓ Tenant: ${tenant.name} (${tenant.subdomain})`);
}
