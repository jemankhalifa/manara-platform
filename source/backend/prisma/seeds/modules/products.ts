import type { SeedContext } from '../context';
import {
  faker,
  PRODUCT_STATUSES,
  PRODUCT_TYPES,
  randomPastDate,
  randomPrice,
} from '../lib/faker-helpers';
import { downloadSeedImage, mapWithConcurrency } from '../lib/images';
import { uniqueSku } from '../lib/unique';
import { IMAGE_DOWNLOAD_CONCURRENCY } from '../config';

export async function seedProducts(ctx: SeedContext): Promise<void> {
  const { prisma, config } = ctx;
  const scope = config.tenantSubdomain;
  const sellers = [...ctx.users.instructors, ...ctx.users.admins];
  if (!sellers.length) throw new Error('No sellers for products');

  const thumbnails = config.skipImages
    ? Array.from({ length: config.count }, () => null)
    : await mapWithConcurrency(
        Array.from({ length: config.count }),
        IMAGE_DOWNLOAD_CONCURRENCY,
        async (_, i) =>
          downloadSeedImage(config.uploadDir, scope, {
            width: 800,
            height: 800,
            seed: `${scope}-product-${i}`,
          }),
      );

  for (let i = 0; i < config.count; i++) {
    const seller = sellers[i % sellers.length];
    const category = ctx.categories[i % ctx.categories.length];
    const title = faker.commerce.productName();
    const price = randomPrice(49, 2999);
    const sku = uniqueSku(scope);
    const barcode = faker.string.numeric(13);
    const brand = faker.company.name();
    const rating = faker.number.float({ min: 3, max: 5, fractionDigits: 1 });
    const tags = faker.helpers.arrayElements(['bestseller', 'new', 'digital', 'bundle'], 2);
    const gallery = JSON.stringify([
      thumbnails[i],
      `https://picsum.photos/seed/${scope}-pg-${i}-1/640/480`,
      `https://picsum.photos/seed/${scope}-pg-${i}-2/640/480`,
    ]);

    const description = [
      faker.commerce.productDescription(),
      '',
      `SKU: ${sku}`,
      `Barcode: ${barcode}`,
      `Brand: ${brand}`,
      `Rating: ${rating}/5`,
      `Tags: ${tags.join(', ')}`,
      `Gallery: ${gallery}`,
    ].join('\n');

    const product = await prisma.product.create({
      data: {
        sellerId: seller.id,
        title,
        titleAr: title,
        description,
        price,
        currency: 'EGP',
        type: faker.helpers.arrayElement(PRODUCT_TYPES),
        category: category.name,
        thumbnail: thumbnails[i],
        stock: faker.number.int({ min: 0, max: 500 }),
        status: faker.helpers.arrayElement(PRODUCT_STATUSES),
        createdAt: randomPastDate(200),
      },
    });

    ctx.products.push(product);
  }

  console.log(`  ✓ Products: ${ctx.products.length}`);
}
