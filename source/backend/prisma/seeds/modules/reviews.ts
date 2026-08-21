import type { SeedContext } from '../context';
import {
  faker,
  REVIEW_STATUSES,
  randomPastDate,
} from '../lib/faker-helpers';
import { downloadSeedImage, mapWithConcurrency } from '../lib/images';
import { IMAGE_DOWNLOAD_CONCURRENCY } from '../config';

export async function seedReviews(ctx: SeedContext): Promise<void> {
  const { prisma, config, tenantId } = ctx;
  const scope = config.tenantSubdomain;
  const reviewers = ctx.users.students;
  if (!reviewers.length || !ctx.courses.length) return;

  const avatars = config.skipImages
    ? Array.from({ length: config.count }, () => null)
    : await mapWithConcurrency(
        Array.from({ length: config.count }),
        IMAGE_DOWNLOAD_CONCURRENCY,
        async (_, i) =>
          downloadSeedImage(config.uploadDir, scope, {
            width: 96,
            height: 96,
            seed: `${scope}-reviewer-${i}`,
          }),
      );

  for (let i = 0; i < config.count; i++) {
    const user = reviewers[i % reviewers.length];
    const course = ctx.courses[i % ctx.courses.length];

    try {
      await prisma.review.create({
        data: {
          userId: user.id,
          courseId: course.id,
          tenantId,
          rating: faker.number.int({ min: 3, max: 5 }),
          comment: faker.lorem.paragraph(),
          reviewType: 'TEXT',
          authorName: user.name,
          authorAvatar: avatars[i] || user.avatar,
          authorRole: 'STUDENT',
          status: faker.helpers.arrayElement(REVIEW_STATUSES),
          showOnHomepage: i < 12,
          helpful: faker.number.int({ min: 0, max: 120 }),
          createdAt: randomPastDate(90),
        },
      });
    } catch {
      // unique userId+courseId
      await prisma.review.create({
        data: {
          userId: null,
          courseId: course.id,
          tenantId,
          rating: faker.number.int({ min: 4, max: 5 }),
          comment: faker.lorem.paragraph(),
          authorName: faker.person.fullName(),
          authorAvatar: avatars[i],
          authorRole: 'STUDENT',
          isAdminCreated: true,
          status: 'APPROVED',
          showOnHomepage: i < 6,
          createdAt: randomPastDate(90),
        },
      });
    }
  }

  console.log(`  ✓ Reviews: ${config.count}`);
}
