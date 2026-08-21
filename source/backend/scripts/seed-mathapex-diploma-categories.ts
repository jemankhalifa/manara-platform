/**
 * MathApex Academy — diploma category tree for course creation.
 * Run: npx ts-node scripts/seed-mathapex-diploma-categories.ts
 */
import prisma from '../src/config/database';
import { isMathapexTenantRecord } from '../src/lib/mathapex';

type CatDef = {
  slug: string;
  name: string;
  nameEn: string;
  position: number;
  children?: CatDef[];
};

const GRADES: CatDef[] = ['G7', 'G8', 'G9', 'G10', 'G11', 'G12'].map((g, i) => ({
  slug: g.toLowerCase(),
  name: g,
  nameEn: g,
  position: i,
}));

const DIPLOMA_TREE: CatDef[] = [
  {
    slug: 'american-diploma',
    name: 'الدبلوم الأمريكي',
    nameEn: 'American Diploma',
    position: 0,
    children: [
      {
        slug: 'american-diploma-gpa',
        name: 'GPA',
        nameEn: 'GPA',
        position: 0,
        children: GRADES.map((g, i) => ({
          ...g,
          slug: `american-diploma-gpa-${g.slug}`,
        })),
      },
      {
        slug: 'american-diploma-sat',
        name: 'SAT',
        nameEn: 'SAT',
        position: 1,
        children: [
          { slug: 'american-diploma-sat-basics', name: 'Basics', nameEn: 'Basics', position: 0 },
          { slug: 'american-diploma-sat-advanced', name: 'Advanced', nameEn: 'Advanced', position: 1 },
        ],
      },
      {
        slug: 'american-diploma-est',
        name: 'EST',
        nameEn: 'EST',
        position: 2,
        children: [
          { slug: 'american-diploma-est-est1', name: 'Advanced EST1', nameEn: 'Advanced EST1', position: 0 },
          { slug: 'american-diploma-est-est2', name: 'EST2', nameEn: 'EST2', position: 1 },
        ],
      },
      {
        slug: 'american-diploma-act',
        name: 'ACT',
        nameEn: 'ACT',
        position: 3,
        children: [
          { slug: 'american-diploma-act-act1', name: 'Advanced ACT1', nameEn: 'Advanced ACT1', position: 0 },
          { slug: 'american-diploma-act-act2', name: 'ACT2', nameEn: 'ACT2', position: 1 },
        ],
      },
      {
        slug: 'american-diploma-general',
        name: 'General',
        nameEn: 'General',
        position: 4,
      },
    ],
  },
  {
    slug: 'british-diploma',
    name: 'الدبلوم البريطاني',
    nameEn: 'British Diploma',
    position: 1,
    children: [
      {
        slug: 'british-diploma-gpa',
        name: 'GPA',
        nameEn: 'GPA',
        position: 0,
        children: GRADES.map((g, i) => ({
          ...g,
          slug: `british-diploma-gpa-${g.slug}`,
        })),
      },
    ],
  },
  {
    slug: 'national-diplome',
    name: 'الدبلوم الوطني',
    nameEn: 'National Diplome',
    position: 2,
    children: [
      {
        slug: 'national-diplome-gpa',
        name: 'GPA',
        nameEn: 'GPA',
        position: 0,
        children: GRADES.map((g, i) => ({
          ...g,
          slug: `national-diplome-gpa-${g.slug}`,
        })),
      },
    ],
  },
];

async function upsertCategory(
  tenantId: string,
  def: CatDef,
  parentId: string | null
): Promise<string> {
  const existing = await prisma.category.findFirst({
    where: { slug: def.slug, tenantId },
  });
  const row = existing
    ? await prisma.category.update({
        where: { id: existing.id },
        data: {
          name: def.name,
          nameEn: def.nameEn,
          parentId,
          position: def.position,
          status: 'active',
          service: 'platform',
        },
      })
    : await prisma.category.create({
        data: {
          name: def.name,
          nameEn: def.nameEn,
          slug: def.slug,
          parentId,
          position: def.position,
          status: 'active',
          service: 'platform',
          tenantId,
        },
      });

  if (def.children?.length) {
    for (const child of def.children) {
      await upsertCategory(tenantId, child, row.id);
    }
  }
  return row.id;
}

async function main() {
  const tenants = await prisma.tenant.findMany({
    select: { id: true, subdomain: true, name: true, customDomain: true },
  });
  const mathapexTenants = tenants.filter((t) => isMathapexTenantRecord(t));
  if (!mathapexTenants.length) {
    console.error('No MathApex tenant found.');
    process.exit(1);
  }

  for (const tenant of mathapexTenants) {
    console.log(`Seeding diploma categories for tenant ${tenant.subdomain || tenant.id}…`);
    for (const root of DIPLOMA_TREE) {
      await upsertCategory(tenant.id, root, null);
    }
    console.log('Done.');
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
