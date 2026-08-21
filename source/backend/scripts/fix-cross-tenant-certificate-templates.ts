/**
 * Ensures each tenant only uses certificate templates it owns.
 * Duplicates templates referenced by foreign tenants and rewires FKs.
 */
import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'crypto';

const prisma = new PrismaClient();

async function main() {
  const crossTenantCourses = await prisma.course.findMany({
    where: {
      certificateTemplateId: { not: null },
      tenantId: { not: null },
    },
    select: {
      id: true,
      tenantId: true,
      certificateTemplateId: true,
      certificateTemplate: { select: { tenantId: true, name: true, nameAr: true, imageUrl: true, thumbnail: true, layout: true, overlayFields: true, isDefault: true } },
    },
  });

  const fixes: Array<{ courseId: string; tenantId: string; templateId: string; newTemplateId: string }> = [];

  for (const course of crossTenantCourses) {
    const templateId = course.certificateTemplateId!;
    const template = course.certificateTemplate;
    if (!template || template.tenantId === course.tenantId) continue;

    let owned = await prisma.certificateTemplate.findFirst({
      where: {
        tenantId: course.tenantId,
        name: template.name,
        imageUrl: template.imageUrl,
      },
      select: { id: true },
    });

    if (!owned) {
      const newId = randomUUID();
      await prisma.certificateTemplate.create({
        data: {
          id: newId,
          name: template.name,
          nameAr: template.nameAr,
          imageUrl: template.imageUrl,
          thumbnail: template.thumbnail,
          layout: template.layout,
          overlayFields: template.overlayFields,
          isDefault: template.isDefault,
          tenantId: course.tenantId,
        },
      });
      owned = { id: newId };
      console.log(`Created template copy for tenant ${course.tenantId}: ${template.name} (${newId})`);
    }

    fixes.push({
      courseId: course.id,
      tenantId: course.tenantId!,
      templateId,
      newTemplateId: owned.id,
    });
  }

  for (const fix of fixes) {
    await prisma.course.update({
      where: { id: fix.courseId },
      data: { certificateTemplateId: fix.newTemplateId },
    });
    console.log(`Course ${fix.courseId} -> template ${fix.newTemplateId}`);
  }

  const crossTenantExams = await prisma.comprehensiveExam.findMany({
    where: { certificateTemplateId: { not: null } },
    select: {
      id: true,
      certificateTemplateId: true,
      certificateTemplate: { select: { tenantId: true, name: true, nameAr: true, imageUrl: true, thumbnail: true, layout: true, overlayFields: true, isDefault: true } },
      course: { select: { tenantId: true } },
    },
  });

  for (const exam of crossTenantExams) {
    const tenantId = exam.course?.tenantId;
    const template = exam.certificateTemplate;
    if (!tenantId || !template || template.tenantId === tenantId) continue;

    let owned = await prisma.certificateTemplate.findFirst({
      where: { tenantId, name: template.name, imageUrl: template.imageUrl },
      select: { id: true },
    });

    if (!owned) {
      const newId = randomUUID();
      await prisma.certificateTemplate.create({
        data: {
          id: newId,
          name: template.name,
          nameAr: template.nameAr,
          imageUrl: template.imageUrl,
          thumbnail: template.thumbnail,
          layout: template.layout,
          overlayFields: template.overlayFields,
          isDefault: template.isDefault,
          tenantId,
        },
      });
      owned = { id: newId };
    }

    await prisma.comprehensiveExam.update({
      where: { id: exam.id },
      data: { certificateTemplateId: owned.id },
    });
    console.log(`Exam ${exam.id} -> template ${owned.id}`);
  }

  console.log(`Done. Fixed ${fixes.length} course(s).`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
