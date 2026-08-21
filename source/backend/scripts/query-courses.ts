import prisma from '../src/config/database';

async function main() {
  const courses = await prisma.course.findMany({
    select: {
      id: true,
      title: true,
      titleAr: true,
      slug: true,
      status: true,
      tenantId: true,
      tenant: {
        select: {
          id: true,
          subdomain: true,
        }
      }
    }
  });
  console.log('Courses count:', courses.length);
  console.log(JSON.stringify(courses, null, 2));
}

main()
  .catch(err => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => {
    prisma.$disconnect();
  });
