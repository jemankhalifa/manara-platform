import * as dotenv from 'dotenv';
dotenv.config();
import prisma from '../src/config/database';async function main() {
  const tenants = await prisma.tenant.findMany({
    select: {
      id: true,
      name: true,
      subdomain: true,
      siteContent: true,
    }
  });
  console.log(JSON.stringify(tenants, null, 2));
}

main()
  .catch(err => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => {
    prisma.$disconnect();
  });
