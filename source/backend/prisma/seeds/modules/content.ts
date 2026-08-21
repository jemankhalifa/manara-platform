import type { SeedContext } from '../context';
import {
  arabicTitle,
  faker,
  htmlArticle,
  randomPastDate,
  tagsJson,
} from '../lib/faker-helpers';
import { downloadSeedImage, mapWithConcurrency } from '../lib/images';
import { uniqueSlug } from '../lib/unique';
import { IMAGE_DOWNLOAD_CONCURRENCY } from '../config';

export async function seedContent(ctx: SeedContext): Promise<void> {
  const { prisma, config, tenantId } = ctx;
  const scope = config.tenantSubdomain;
  const authors = [...ctx.users.admins, ...ctx.users.instructors];

  const images = config.skipImages
    ? Array.from({ length: config.count }, () => null)
    : await mapWithConcurrency(
        Array.from({ length: config.count }),
        IMAGE_DOWNLOAD_CONCURRENCY,
        async (_, i) =>
          downloadSeedImage(config.uploadDir, scope, {
            width: 1200,
            height: 630,
            seed: `${scope}-blog-${i}`,
          }),
      );

  for (let i = 0; i < config.count; i++) {
    const title = faker.lorem.sentence({ min: 4, max: 8 }).replace(/\.$/, '');
    const author = authors[i % authors.length];
    const publishedAt = randomPastDate(180);

    const post = await prisma.content.create({
      data: {
        type: 'blog',
        title,
        titleAr: arabicTitle(title),
        content: htmlArticle(),
        contentAr: htmlArticle(),
        slug: uniqueSlug(scope, title),
        image: images[i],
        status: i % 10 === 0 ? 'draft' : 'active',
        position: i,
        category: faker.helpers.arrayElement(['news', 'tutorials', 'announcements', 'guides']),
        author: author.name,
        views: faker.number.int({ min: 10, max: 5000 }),
        showInNavbar: i < 3,
        navLabel: i < 3 ? title.slice(0, 30) : null,
        tenantId,
        createdAt: publishedAt,
        updatedAt: faker.date.between({ from: publishedAt, to: new Date() }),
      },
    });

    ctx.contentPosts.push(post);
    void tagsJson();
  }

  console.log(`  ✓ Blog posts (Content): ${ctx.contentPosts.length}`);
}
