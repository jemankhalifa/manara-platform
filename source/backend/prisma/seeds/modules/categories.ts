import type { SeedContext } from '../context';
import { CATEGORY_NAMES, faker, randomPrice } from '../lib/faker-helpers';
import { downloadSeedImage, mapWithConcurrency } from '../lib/images';
import { uniqueSlug } from '../lib/unique';
import { IMAGE_DOWNLOAD_CONCURRENCY } from '../config';

export async function seedCategories(ctx: SeedContext): Promise<void> {
  const { prisma, config, tenantId } = ctx;
  const scope = config.tenantSubdomain;
  const parentCount = 10;
  const childCount = config.count - parentCount;

  const parentIcons = config.skipImages
    ? Array.from({ length: parentCount }, () => null)
    : await mapWithConcurrency(
        Array.from({ length: parentCount }),
        IMAGE_DOWNLOAD_CONCURRENCY,
        async (_, i) =>
          downloadSeedImage(config.uploadDir, scope, {
            width: 128,
            height: 128,
            seed: `${scope}-cat-parent-${i}`,
          }),
      );

  for (let i = 0; i < parentCount; i++) {
    const name = CATEGORY_NAMES[i] || faker.commerce.department();
    const parent = await prisma.category.create({
      data: {
        name,
        nameEn: name,
        slug: uniqueSlug(scope, name),
        service: 'platform',
        icon: parentIcons[i],
        position: i,
        status: 'active',
        tenantId,
        price: randomPrice(199, 999),
        discountPrice: i % 3 === 0 ? randomPrice(99, 499) : null,
        currency: 'EGP',
      },
    });
    ctx.parentCategories.push(parent);
    ctx.categories.push(parent);
  }

  const childrenPerParent = Math.ceil(childCount / parentCount);
  let childIndex = 0;

  for (const parent of ctx.parentCategories) {
    for (let j = 0; j < childrenPerParent && childIndex < childCount; j++, childIndex++) {
      const subName = `${parent.name} — ${faker.commerce.productAdjective()} ${faker.word.noun()}`;
      const icon = config.skipImages
        ? null
        : await downloadSeedImage(config.uploadDir, scope, {
            width: 96,
            height: 96,
            seed: `${scope}-cat-child-${childIndex}`,
          });

      const child = await prisma.category.create({
        data: {
          name: subName,
          nameEn: subName,
          slug: uniqueSlug(scope, subName),
          service: 'platform',
          icon,
          position: childIndex,
          status: 'active',
          parentId: parent.id,
          tenantId,
          price: randomPrice(99, 799),
          currency: 'EGP',
        },
      });
      ctx.childCategories.push(child);
      ctx.categories.push(child);
    }
  }

  const levels = ['Beginner', 'Intermediate', 'Advanced', 'Expert', 'All Levels'];
  for (let i = 0; i < Math.min(10, config.count); i++) {
    const name = levels[i % levels.length] + (i >= levels.length ? ` ${i}` : '');
    await prisma.courseLevel.create({
      data: {
        name,
        nameAr: name,
        slug: uniqueSlug(scope, `level-${name}`),
        position: i,
        status: 'active',
        tenantId,
      },
    });
  }

  console.log(`  ✓ Categories: ${ctx.categories.length} (+ ${Math.min(10, config.count)} course levels)`);
}
