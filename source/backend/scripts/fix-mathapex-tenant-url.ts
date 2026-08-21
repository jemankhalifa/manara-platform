/**
 * Fix MathApex tenant subdomain/customDomain so platform URLs resolve to mathapex-academy.e.anmka.com
 */
import prisma from '../src/config/database';
import { resetDefaultTenantCache } from '../src/middleware/tenant';

const MATHAPEX_ID = '23eadb4d-787d-454b-a87b-53680cabfe12';

async function main() {
  const tenant = await prisma.tenant.findUnique({ where: { id: MATHAPEX_ID } });
  if (!tenant) {
    console.error('MathApex tenant not found');
    process.exit(1);
  }

  const updated = await prisma.tenant.update({
    where: { id: MATHAPEX_ID },
    data: {
      subdomain: 'mathapex-academy',
      slug: 'mathapex-academy',
      customDomain: 'mathapex-academy.e.anmka.com',
      domainStatus: 'active',
    },
  });

  resetDefaultTenantCache();
  console.log('Updated MathApex tenant:', {
    id: updated.id,
    name: updated.name,
    subdomain: updated.subdomain,
    customDomain: updated.customDomain,
    domainStatus: updated.domainStatus,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
