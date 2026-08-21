import dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.resolve(__dirname, '../.env') });

import prisma from '../src/config/database';
import { slugify } from '../src/utils/helpers';

async function main() {
  const courses = await prisma.course.findMany({
    select: {
      id: true,
      title: true,
      titleAr: true,
      slug: true,
      tenantId: true,
    }
  });

  console.log(`Checking ${courses.length} courses...`);

  for (const course of courses) {
    const isInvalid = !course.slug || course.slug === '' || /^-\d*$/.test(course.slug);
    if (isInvalid) {
      const titleToUse = course.title || course.titleAr || 'course';
      const baseSlug = slugify(titleToUse);
      let newSlug = baseSlug;
      let counter = 1;

      // Find unique slug within the same tenant
      while (true) {
        const collision = await prisma.course.findFirst({
          where: {
            slug: newSlug,
            tenantId: course.tenantId,
            NOT: {
              id: course.id
            }
          }
        });
        if (!collision) break;
        newSlug = `${baseSlug}-${counter++}`;
      }

      console.log(`Updating Course "${titleToUse}" (${course.id}): "${course.slug}" -> "${newSlug}"`);
      await prisma.course.update({
        where: { id: course.id },
        data: { slug: newSlug }
      });
    }
  }

  console.log('Finished updating course slugs!');
}

main()
  .catch(err => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => {
    prisma.$disconnect();
  });
