import type { SeedContext } from '../context';
import { faker, randomPastDate } from '../lib/faker-helpers';
import { downloadSeedImage, mapWithConcurrency } from '../lib/images';
import { IMAGE_DOWNLOAD_CONCURRENCY } from '../config';

export async function seedCommunity(ctx: SeedContext): Promise<void> {
  const { prisma, config, tenantId } = ctx;
  const scope = config.tenantSubdomain;
  const authors = ctx.users.all;

  const images = config.skipImages
    ? Array.from({ length: config.count }, () => null)
    : await mapWithConcurrency(
        Array.from({ length: config.count }),
        IMAGE_DOWNLOAD_CONCURRENCY,
        async (_, i) =>
          i % 3 === 0
            ? downloadSeedImage(config.uploadDir, scope, {
                width: 1024,
                height: 768,
                seed: `${scope}-community-${i}`,
              })
            : null,
      );

  const postIds: string[] = [];

  for (let i = 0; i < config.count; i++) {
    const author = authors[i % authors.length];
    const post = await prisma.communityPost.create({
      data: {
        authorId: author.id,
        content: faker.lorem.paragraphs(faker.number.int({ min: 1, max: 3 })),
        image: images[i],
        createdAt: randomPastDate(60),
      },
    });
    postIds.push(post.id);
  }

  for (let i = 0; i < config.count; i++) {
    const postId = postIds[i % postIds.length];
    const author = authors[(i + 5) % authors.length];
    await prisma.communityComment.create({
      data: {
        postId,
        authorId: author.id,
        content: faker.lorem.sentences(faker.number.int({ min: 1, max: 2 })),
        createdAt: randomPastDate(30),
      },
    });
  }

  for (let i = 0; i < config.count; i++) {
    const postId = postIds[i % postIds.length];
    const user = authors[(i + 2) % authors.length];
    try {
      await prisma.communityLike.create({
        data: { postId, userId: user.id },
      });
    } catch {
      // unique postId+userId
    }
  }

  for (let i = 0; i < Math.min(config.count, ctx.courses.length); i++) {
    const course = ctx.courses[i];
    const author = authors[i % authors.length];
    await prisma.courseDiscussion.create({
      data: {
        courseId: course.id,
        authorId: author.id,
        content: faker.lorem.paragraph(),
        tenantId,
        createdAt: randomPastDate(45),
      },
    });
  }

  console.log(`  ✓ Community: ${config.count} posts, ${config.count} comments, likes + discussions`);
}
