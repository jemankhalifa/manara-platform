import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

const DEFAULT_TENANT_ID = 'default-tenant-id';

async function main() {
  console.log('Seeding default tenant...');

  const existing = await prisma.tenant.findFirst({
    where: { subdomain: 'default' },
  });

  if (existing) {
    console.log('Default tenant already exists:', existing.id);

    const unassignedUsers = await prisma.user.count({ where: { tenantId: null } });
    if (unassignedUsers > 0) {
      console.log(`Assigning ${unassignedUsers} users to default tenant...`);
      await prisma.user.updateMany({
        where: { tenantId: null },
        data: { tenantId: existing.id },
      });
    }

    const unassignedCourses = await prisma.course.count({ where: { tenantId: null } });
    if (unassignedCourses > 0) {
      console.log(`Assigning ${unassignedCourses} courses to default tenant...`);
      await prisma.course.updateMany({
        where: { tenantId: null },
        data: { tenantId: existing.id },
      });
    }

    const unassignedCategories = await prisma.category.count({ where: { tenantId: null } });
    if (unassignedCategories > 0) {
      await prisma.category.updateMany({
        where: { tenantId: null },
        data: { tenantId: existing.id },
      });
    }

    const unassignedSettings = await prisma.platformSetting.count({ where: { tenantId: null } });
    if (unassignedSettings > 0) {
      await prisma.platformSetting.updateMany({
        where: { tenantId: null },
        data: { tenantId: existing.id },
      });
    }

    const unassignedContent = await prisma.content.count({ where: { tenantId: null } });
    if (unassignedContent > 0) {
      await prisma.content.updateMany({
        where: { tenantId: null },
        data: { tenantId: existing.id },
      });
    }

    console.log('Migration complete.');
    return;
  }

  const tenant = await prisma.tenant.create({
    data: {
      id: DEFAULT_TENANT_ID,
      name: 'Medex',
      slug: 'default',
      subdomain: 'default',
      logo: '/medex-logo.png',
      status: 'ACTIVE',
      plan: 'enterprise',
      maxUsers: 10000,
      theme: JSON.stringify({
        primary_color: '#EB2D3C',
        secondary_color: '#1a1a2e',
      }),
      features: JSON.stringify({
        courses: true,
        store: true,
        community: true,
        instructors: true,
        exams: true,
        certificates: true,
        assignments: true,
        live_sessions: true,
        messages: true,
      }),
    },
  });
  console.log('Created default tenant:', tenant.id);

  await prisma.user.updateMany({
    where: { tenantId: null },
    data: { tenantId: tenant.id },
  });
  await prisma.course.updateMany({
    where: { tenantId: null },
    data: { tenantId: tenant.id },
  });
  await prisma.category.updateMany({
    where: { tenantId: null },
    data: { tenantId: tenant.id },
  });
  await prisma.platformSetting.updateMany({
    where: { tenantId: null },
    data: { tenantId: tenant.id },
  });
  await prisma.content.updateMany({
    where: { tenantId: null },
    data: { tenantId: tenant.id },
  });

  console.log('All existing data assigned to default tenant.');

  const superAdminExists = await prisma.user.findFirst({
    where: { role: 'SUPER_ADMIN' },
  });

  if (!superAdminExists) {
    const hashedPassword = await bcrypt.hash('superadmin123', 10);
    await prisma.user.create({
      data: {
        email: 'superadmin@medex.com',
        password: hashedPassword,
        name: 'Super Admin',
        role: 'SUPER_ADMIN',
        status: 'ACTIVE',
        tenantId: null,
      },
    });
    console.log('Created super admin user: superadmin@medex.com / superadmin123');
  }

  console.log('Seed complete!');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
