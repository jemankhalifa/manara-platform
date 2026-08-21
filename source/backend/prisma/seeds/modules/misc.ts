import type { SeedContext } from '../context';
import {
  faker,
  randomFutureDate,
  randomPastDate,
  randomPhone,
  randomPrice,
  tagsJson,
} from '../lib/faker-helpers';
import {
  downloadSeedImage,
  mapWithConcurrency,
  placeholderGallery,
} from '../lib/images';
import { uniqueCode, uniqueCertificateNo, uniqueSlug } from '../lib/unique';
import { IMAGE_DOWNLOAD_CONCURRENCY } from '../config';

export async function seedMisc(ctx: SeedContext): Promise<void> {
  const { prisma, config, tenantId } = ctx;
  const scope = config.tenantSubdomain;
  const students = ctx.users.students;
  const admins = ctx.users.admins;

  for (let i = 0; i < config.count; i++) {
    const code = uniqueCode(scope, 'DEMO');
    await prisma.coupon.create({
      data: {
        code,
        discount: faker.helpers.arrayElement([10, 15, 20, 25, 30]),
        discountType: 'percentage',
        maxUses: faker.number.int({ min: 50, max: 500 }),
        usedCount: faker.number.int({ min: 0, max: 40 }),
        minPurchase: randomPrice(100, 500),
        expiresAt: randomFutureDate(180),
        isActive: i % 8 !== 0,
        tenantId,
      },
    });
  }

  for (let i = 0; i < config.count; i++) {
    const user = students[i % students.length];
    await prisma.notification.create({
      data: {
        userId: user.id,
        title: faker.lorem.words(4),
        message: faker.lorem.sentence(),
        type: faker.helpers.arrayElement(['info', 'success', 'warning', 'course']),
        channel: 'IN_APP',
        read: i % 3 === 0,
        createdAt: randomPastDate(14),
      },
    });
  }

  const uploader = admins[0] || ctx.users.all[0];
  const fileImages = config.skipImages
    ? Array.from({ length: config.count }, () => null)
    : await mapWithConcurrency(
        Array.from({ length: config.count }),
        IMAGE_DOWNLOAD_CONCURRENCY,
        async (_, i) =>
          downloadSeedImage(config.uploadDir, scope, {
            width: 600,
            height: 400,
            seed: `${scope}-file-${i}`,
          }),
      );

  for (let i = 0; i < config.count; i++) {
    const course = ctx.courses[i % ctx.courses.length];
    const file = await prisma.file.create({
      data: {
        name: `${faker.system.fileName()}.pdf`,
        type: faker.helpers.arrayElement(['PDF', 'IMAGE', 'VIDEO', 'OTHER']),
        size: faker.number.float({ min: 0.1, max: 25, fractionDigits: 2 }),
        url: fileImages[i] || `/uploads/seed/${scope}/placeholder-${i}.pdf`,
        uploadedBy: uploader.id,
        tenantId,
        courseId: course.id,
        createdAt: randomPastDate(90),
      },
    });
    ctx.files.push(file);
  }

  for (let i = 0; i < config.count; i++) {
    await prisma.contactMessage.create({
      data: {
        name: faker.person.fullName(),
        email: faker.internet.email().toLowerCase(),
        subject: faker.lorem.words(5),
        message: faker.lorem.paragraphs(2),
        status: faker.helpers.arrayElement(['new', 'read', 'replied', 'archived']),
        tenantId,
        createdAt: randomPastDate(60),
      },
    });
  }

  for (let i = 0; i < config.count; i++) {
    await prisma.inquirySubmission.create({
      data: {
        formId: `contact-form-${(i % 5) + 1}`,
        formTitle: 'Contact Us',
        payload: JSON.stringify({
          name: faker.person.fullName(),
          email: faker.internet.email(),
          phone: randomPhone(),
          message: faker.lorem.paragraph(),
        }),
        status: faker.helpers.arrayElement(['NEW', 'IN_PROGRESS', 'RESOLVED']),
        tenantId,
        createdAt: randomPastDate(45),
      },
    });
  }

  const eventImages = config.skipImages
    ? Array.from({ length: config.count }, () => null)
    : await mapWithConcurrency(
        Array.from({ length: config.count }),
        IMAGE_DOWNLOAD_CONCURRENCY,
        async (_, i) =>
          downloadSeedImage(config.uploadDir, scope, {
            width: 1200,
            height: 675,
            seed: `${scope}-event-${i}`,
          }),
      );

  for (let i = 0; i < config.count; i++) {
    const title = faker.lorem.words(4);
    const startsAt = randomFutureDate(120);
    const event = await prisma.platformEvent.create({
      data: {
        tenantId,
        type: faker.helpers.arrayElement(['EVENT', 'WORKSHOP']),
        slug: uniqueSlug(scope, title),
        title,
        titleAr: title,
        description: faker.lorem.paragraphs(2),
        imageUrl: eventImages[i],
        galleryImages: placeholderGallery(3, `${scope}-ev-${i}`),
        locationMode: i % 2 === 0 ? 'TEXT' : 'ONLINE',
        location: faker.location.city(),
        meetingUrl: i % 2 === 0 ? null : 'https://meet.example.com/demo',
        startsAt,
        endsAt: new Date(startsAt.getTime() + 2 * 60 * 60 * 1000),
        capacity: faker.number.int({ min: 20, max: 200 }),
        bookedCount: faker.number.int({ min: 0, max: 50 }),
        price: randomPrice(0, 999),
        currency: 'EGP',
        status: faker.helpers.arrayElement(['PUBLISHED', 'PUBLISHED', 'DRAFT']),
        featured: i < 6,
      },
    });

    if (i % 2 === 0) {
      await prisma.platformEventRegistration.create({
        data: {
          eventId: event.id,
          name: faker.person.fullName(),
          email: faker.internet.email().toLowerCase(),
          phone: randomPhone(),
          userId: students[i % students.length]?.id,
          tenantId,
        },
      });
    }
  }

  for (let i = 0; i < config.count; i++) {
    const icon = config.skipImages
      ? null
      : await downloadSeedImage(config.uploadDir, scope, {
          width: 128,
          height: 128,
          seed: `${scope}-badge-${i}`,
        });

    await prisma.gamificationBadge.create({
      data: {
        tenantId,
        name: `${faker.word.adjective()} ${faker.word.noun()} Badge`,
        nameAr: `شارة ${faker.word.noun()}`,
        description: faker.lorem.sentence(),
        iconUrl: icon,
        triggerType: 'MANUAL',
        rarity: faker.helpers.arrayElement(['COMMON', 'RARE', 'EPIC', 'LEGENDARY']),
        xpReward: faker.number.int({ min: 10, max: 500 }),
        isActive: true,
      },
    });
  }

  for (let i = 0; i < config.count; i++) {
    await prisma.gamificationChallenge.create({
      data: {
        tenantId,
        title: faker.lorem.words(3),
        titleAr: faker.lorem.words(2),
        description: faker.lorem.sentence(),
        type: faker.helpers.arrayElement([
          'COMPLETE_LESSONS',
          'COMPLETE_COURSES',
          'EARN_XP',
          'LOGIN_STREAK',
        ]),
        targetValue: faker.number.int({ min: 3, max: 30 }),
        xpReward: faker.number.int({ min: 50, max: 1000 }),
        status: 'ACTIVE',
        startsAt: randomPastDate(30),
        endsAt: randomFutureDate(60),
      },
    });
  }

  for (let i = 0; i < config.count; i++) {
    await prisma.gamificationReward.create({
      data: {
        tenantId,
        title: faker.commerce.productName(),
        description: faker.lorem.sentence(),
        type: faker.helpers.arrayElement(['COUPON', 'POINTS_BONUS', 'CUSTOM']),
        costPoints: faker.number.int({ min: 100, max: 5000 }),
        stock: faker.number.int({ min: 10, max: 200 }),
        isActive: true,
      },
    });
  }

  for (const student of students.slice(0, Math.min(students.length, config.count))) {
    await prisma.userGamificationProfile.upsert({
      where: { userId_tenantId: { userId: student.id, tenantId } },
      create: {
        userId: student.id,
        tenantId,
        totalXp: faker.number.int({ min: 0, max: 10000 }),
        availablePoints: faker.number.int({ min: 0, max: 3000 }),
        currentStreak: faker.number.int({ min: 0, max: 30 }),
        longestStreak: faker.number.int({ min: 0, max: 60 }),
        level: faker.number.int({ min: 1, max: 20 }),
      },
      update: {},
    });
  }

  for (let i = 0; i < config.count; i++) {
    const user = students[i % students.length];
    const course = ctx.courses[i % ctx.courses.length];
    try {
      await prisma.wishlistItem.create({
        data: { userId: user.id, courseId: course.id },
      });
    } catch {
      // duplicate
    }
  }

  for (let i = 0; i < config.count; i++) {
    const user = students[i % students.length];
    const course = ctx.courses[(i + 11) % ctx.courses.length];
    try {
      await prisma.certificate.create({
        data: {
          certificateNo: uniqueCertificateNo(),
          userId: user.id,
          courseId: course.id,
          tenantId,
          grade: faker.number.float({ min: 70, max: 100, fractionDigits: 1 }),
          issuedAt: randomPastDate(30),
        },
      });
    } catch {
      // duplicate user+course
    }
  }

  for (let i = 0; i < config.count; i++) {
    await prisma.activityLog.create({
      data: {
        action: faker.helpers.arrayElement(['login', 'enroll', 'purchase', 'complete_lesson']),
        entity: faker.helpers.arrayElement(['user', 'course', 'order', 'product']),
        entityId: faker.string.uuid(),
        details: JSON.stringify({ ip: faker.internet.ip(), ua: faker.internet.userAgent() }),
        tenantId,
        createdAt: randomPastDate(7),
      },
    });
  }

  void tagsJson();

  console.log(
    `  ✓ Misc: coupons, notifications, files, contact, inquiries, events, gamification, wishlist, certificates, activity logs`,
  );
}
