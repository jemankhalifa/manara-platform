import * as dotenv from 'dotenv';
dotenv.config();
import prisma from '../src/config/database';

async function main() {
  const courses = await prisma.course.findMany({
    where: {
      tenant: {
        subdomain: 'englizawy'
      }
    },
    select: {
      id: true,
      title: true,
      titleAr: true,
      slug: true,
      status: true,
    }
  });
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
