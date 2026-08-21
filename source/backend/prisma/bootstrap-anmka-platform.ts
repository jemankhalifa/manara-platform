/**
 * One-off: rebrand mother platform (tenantId null) + ensure SUPER_ADMIN user.
 * Run from backend: npx tsx prisma/bootstrap-anmka-platform.ts
 */
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const LOGO_PATH = '/anmka-logo.jpg';

const SUPER_EMAIL = 'superadmin@anmka.com';
/** Change after first login in production. */
const SUPER_PASSWORD_PLAIN = 'AnmkaSuper2026!';

async function upsertSetting(key: string, value: string, group: string) {
  const existing = await prisma.platformSetting.findFirst({
    where: { key, tenantId: null },
  });
  if (existing) {
    await prisma.platformSetting.update({
      where: { id: existing.id },
      data: { value },
    });
  } else {
    await prisma.platformSetting.create({ data: { key, value, group } });
  }
}

async function main() {
  console.log('Applying Anmka mother platform settings...');

  const settings: { key: string; value: string; group: string }[] = [
    { key: 'platform_name', value: 'أنمكا', group: 'general' },
    { key: 'site_url', value: 'https://e.anmka.com', group: 'general' },
    { key: 'support_email', value: 'support@anmka.com', group: 'general' },
    { key: 'platformName', value: 'أنمكا', group: 'branding' },
    { key: 'logo', value: LOGO_PATH, group: 'branding' },
    { key: 'contactEmail', value: 'info@anmka.com', group: 'branding' },
  ];

  for (const s of settings) {
    await upsertSetting(s.key, s.value, s.group);
  }

  const hash = await bcrypt.hash(SUPER_PASSWORD_PLAIN, 12);
  const existing = await prisma.user.findFirst({
    where: { email: SUPER_EMAIL, tenantId: null },
  });

  if (existing) {
    await prisma.user.update({
      where: { id: existing.id },
      data: {
        password: hash,
        name: 'Super Admin',
        role: 'SUPER_ADMIN',
        status: 'ACTIVE',
        emailVerified: true,
      },
    });
    console.log(`Updated existing user ${SUPER_EMAIL} -> SUPER_ADMIN`);
  } else {
    await prisma.user.create({
      data: {
        email: SUPER_EMAIL,
        password: hash,
        name: 'Super Admin',
        role: 'SUPER_ADMIN',
        status: 'ACTIVE',
        emailVerified: true,
      },
    });
    console.log(`Created ${SUPER_EMAIL}`);
  }

  const templates = await prisma.certificateTemplate.findMany({
    where: { isDefault: true },
  });
  for (const t of templates) {
    await prisma.certificateTemplate.update({
      where: { id: t.id },
      data: { name: 'شهادة أنمكا' },
    });
  }

  console.log('Done.');
  console.log(`Super admin login: ${SUPER_EMAIL} / ${SUPER_PASSWORD_PLAIN}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
