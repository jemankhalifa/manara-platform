import type { SeedContext } from '../context';
import {
  arabicTitle,
  COURSE_LEVELS,
  COURSE_STATUSES,
  faker,
  randomDiscount,
  randomPastDate,
  randomPrice,
} from '../lib/faker-helpers';
import { downloadSeedImage, mapWithConcurrency } from '../lib/images';
import { uniqueSlug } from '../lib/unique';
import { IMAGE_DOWNLOAD_CONCURRENCY } from '../config';

export async function seedCourses(ctx: SeedContext): Promise<void> {
  const { prisma, config, tenantId } = ctx;
  const scope = config.tenantSubdomain;
  const instructors = [...ctx.users.instructors, ...ctx.users.teachers];
  if (!instructors.length) throw new Error('No instructors/teachers to assign courses');

  const thumbnails = config.skipImages
    ? Array.from({ length: config.count }, () => null)
    : await mapWithConcurrency(
        Array.from({ length: config.count }),
        IMAGE_DOWNLOAD_CONCURRENCY,
        async (_, i) =>
          downloadSeedImage(config.uploadDir, scope, {
            width: 1280,
            height: 720,
            seed: `${scope}-course-${i}`,
          }),
      );

  for (let i = 0; i < config.count; i++) {
    const category = ctx.categories[i % ctx.categories.length];
    const instructor = instructors[i % instructors.length];
    const title = faker.commerce.productName() + ' Masterclass';
    const price = randomPrice(299, 4999);
    const discountPrice = randomDiscount(price);
    const status = faker.helpers.arrayElement(COURSE_STATUSES);
    const createdAt = randomPastDate(300);

    const course = await prisma.course.create({
      data: {
        title,
        titleAr: arabicTitle(title),
        slug: uniqueSlug(scope, title),
        description: faker.lorem.paragraphs(3),
        descriptionAr: faker.lorem.paragraphs(2),
        thumbnail: thumbnails[i],
        price,
        discountPrice,
        currency: 'EGP',
        category: category.name,
        level: faker.helpers.arrayElement(COURSE_LEVELS),
        language: i % 2 === 0 ? 'ar' : 'en',
        duration: faker.number.int({ min: 120, max: 2400 }),
        status,
        featured: i < 8,
        instructorId: instructor.id,
        totalStudents: faker.number.int({ min: 0, max: 400 }),
        averageRating: faker.number.float({ min: 3.2, max: 5, fractionDigits: 1 }),
        totalReviews: faker.number.int({ min: 0, max: 80 }),
        learningOutcomes: faker.lorem.paragraph(),
        tenantId,
        createdAt,
        updatedAt: faker.date.between({ from: createdAt, to: new Date() }),
      },
    });

    ctx.courses.push(course);

    const chapterCount = 3;
    for (let c = 0; c < chapterCount; c++) {
      const chapter = await prisma.chapter.create({
        data: {
          title: `Chapter ${c + 1}: ${faker.lorem.words(4)}`,
          titleAr: `الفصل ${c + 1}: ${faker.lorem.words(3)}`,
          description: faker.lorem.sentence(),
          order: c,
          courseId: course.id,
          isFree: c === 0,
        },
      });

      for (let l = 0; l < 3; l++) {
        await prisma.lesson.create({
          data: {
            title: `Lesson ${l + 1}: ${faker.lorem.words(3)}`,
            titleAr: `الدرس ${l + 1}`,
            description: faker.lorem.sentence(),
            type: l === 2 && c === chapterCount - 1 ? 'QUIZ' : 'VIDEO',
            order: l,
            duration: faker.number.int({ min: 5, max: 45 }),
            chapterId: chapter.id,
            isFree: c === 0 && l === 0,
          },
        });
      }
    }
  }

  console.log(`  ✓ Courses: ${ctx.courses.length} (each with 3 chapters × 3 lessons)`);
}
