/**
 * Duplicates global/orphan certificate templates for every tenant and rewires FKs.
 * Run after migration: npx tsx scripts/backfill-certificate-template-tenants.ts
 */
import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'crypto';

const prisma = new PrismaClient();

async function main() {
  const tenants = await prisma.tenant.findMany({ select: { id: true, slug: true } });
  if (tenants.length === 0) {
    console.log('No tenants found.');
    return;
  }

  const templates = await prisma.certificateTemplate.findMany({
    where: { tenantId: null },
  });

  if (templates.length === 0) {
    console.log('No orphan templates to backfill.');
    return;
  }

  console.log(`Backfilling ${templates.length} template(s) across ${tenants.length} tenant(s)...`);

  for (const template of templates) {
    const [courseTenants, examTenants, certTenants] = await Promise.all([
      prisma.course.findMany({
        where: { certificateTemplateId: template.id, tenantId: { not: null } },
        select: { tenantId: true },
        distinct: ['tenantId'],
      }),
      prisma.comprehensiveExam.findMany({
        where: { certificateTemplateId: template.id },
        select: { course: { select: { tenantId: true } } },
      }),
      prisma.certificate.findMany({
        where: { templateId: template.id, tenantId: { not: null } },
        select: { tenantId: true },
        distinct: ['tenantId'],
      }),
    ]);

    const referencedTenantIds = new Set<string>();
    for (const row of courseTenants) {
      if (row.tenantId) referencedTenantIds.add(row.tenantId);
    }
    for (const row of examTenants) {
      if (row.course?.tenantId) referencedTenantIds.add(row.course.tenantId);
    }
    for (const row of certTenants) {
      if (row.tenantId) referencedTenantIds.add(row.tenantId);
    }

    const targetTenants =
      referencedTenantIds.size > 0
        ? tenants.filter((t) => referencedTenantIds.has(t.id))
        : tenants;

    let firstCopyId: string | null = null;

    for (const tenant of targetTenants) {
      const copyId = randomUUID();
      if (!firstCopyId) firstCopyId = copyId;

      await prisma.certificateTemplate.create({
        data: {
          id: copyId,
          name: template.name,
          nameAr: template.nameAr,
          imageUrl: template.imageUrl,
          thumbnail: template.thumbnail,
          layout: template.layout,
          overlayFields: template.overlayFields,
          isDefault: template.isDefault,
          tenantId: tenant.id,
          createdAt: template.createdAt,
          updatedAt: template.updatedAt,
        },
      });

      await prisma.course.updateMany({
        where: { certificateTemplateId: template.id, tenantId: tenant.id },
        data: { certificateTemplateId: copyId },
      });

      const exams = await prisma.comprehensiveExam.findMany({
        where: { certificateTemplateId: template.id, course: { tenantId: tenant.id } },
        select: { id: true },
      });
      if (exams.length > 0) {
        await prisma.comprehensiveExam.updateMany({
          where: { id: { in: exams.map((e) => e.id) } },
          data: { certificateTemplateId: copyId },
        });
      }

      await prisma.certificate.updateMany({
        where: { templateId: template.id, tenantId: tenant.id },
        data: { templateId: copyId },
      });

      console.log(`  ${template.name} -> tenant ${tenant.slug} (${copyId})`);
    }

    await prisma.certificateTemplate.delete({ where: { id: template.id } });
    console.log(`Removed shared template ${template.id}`);
  }

  console.log('Done.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
