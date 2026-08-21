#!/usr/bin/env tsx
/**
 * Demo free course + student for drmohamed-waleed tenant (YouTube lesson playback verification).
 * Safe to re-run — upserts by slug / email.
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import prisma from '../src/config/database';

const SUBDOMAIN = 'drmohamed-waleed';
const COURSE_SLUG = 'biology-demo-free';
const DEMO_EMAIL = 'demo.student@drmohamed-waleed.anmka.com';
const DEMO_PASSWORD = 'demo123';
const YOUTUBE_LESSON_URL = 'https://www.youtube.com/watch?v=8F1BjBKJNPE';

async function main() {
  const tenant = await prisma.tenant.findFirst({ where: { subdomain: SUBDOMAIN } });
  if (!tenant) {
    console.error(`Tenant not found: ${SUBDOMAIN}`);
    process.exit(1);
  }
  const tenantId = tenant.id;
  console.log(`Seeding demo for ${SUBDOMAIN} (${tenantId})`);

  const instructor =
    (await prisma.user.findFirst({
      where: { tenantId, role: { in: ['ADMIN', 'INSTRUCTOR', 'TEACHER'] } },
      select: { id: true },
    })) ??
    (await prisma.user.findFirst({ where: { tenantId }, select: { id: true } }));
  if (!instructor) throw new Error('No instructor/admin user found for tenant');

  const courseData = {
    tenantId,
    instructorId: instructor.id,
    slug: COURSE_SLUG,
    title: 'Biology Demo Course',
    titleAr: 'دورة تجريبية - الأحياء',
    description: 'Free demo course to verify video playback and admin content tools.',
    descriptionAr: 'دورة مجانية تجريبية للتحقق من تشغيل الفيديو وإضافة المحاضرات.',
    price: 0,
    featured: true,
    duration: 15,
    status: 'PUBLISHED',
    language: 'ar',
    thumbnail: '/uploads/course-drmohamed-demo.webp',
  };

  let course = await prisma.course.findFirst({
    where: { tenantId, slug: COURSE_SLUG },
    include: { chapters: { include: { lessons: true } } },
  });

  if (course) {
    await prisma.course.update({
      where: { id: course.id },
      data: {
        title: courseData.title,
        titleAr: courseData.titleAr,
        description: courseData.description,
        descriptionAr: courseData.descriptionAr,
        price: 0,
        featured: true,
        status: 'PUBLISHED',
        thumbnail: courseData.thumbnail,
      },
    });
    console.log(`Updated course: ${course.id}`);
  } else {
    course = await prisma.course.create({
      data: {
        ...courseData,
        chapters: {
          create: [
            {
              title: 'Main Content',
              titleAr: 'المحتوى الرئيسي',
              order: 0,
              isFree: true,
              lessons: {
                create: [
                  {
                    title: 'Welcome',
                    titleAr: 'محاضرة تجريبية - مقدمة الأحياء',
                    type: 'VIDEO',
                    duration: 15,
                    order: 0,
                    isFree: true,
                    videoUrl: YOUTUBE_LESSON_URL,
                  },
                ],
              },
            },
          ],
        },
      },
      include: { chapters: { include: { lessons: true } } },
    });
    console.log(`Created course: ${course.id}`);
  }

  const lesson = course.chapters[0]?.lessons[0];
  if (lesson) {
    await prisma.lesson.update({
      where: { id: lesson.id },
      data: { videoUrl: YOUTUBE_LESSON_URL, isFree: true, type: 'VIDEO' },
    });
    console.log(`Lesson video URL set: ${YOUTUBE_LESSON_URL}`);
  } else {
    const chapter =
      course.chapters[0] ??
      (await prisma.chapter.create({
        data: { courseId: course.id, title: 'Main Content', titleAr: 'المحتوى الرئيسي', order: 0, isFree: true },
      }));
    await prisma.lesson.create({
      data: {
        chapterId: chapter.id,
        title: 'Welcome',
        titleAr: 'محاضرة تجريبية - مقدمة الأحياء',
        type: 'VIDEO',
        duration: 15,
        order: 0,
        isFree: true,
        videoUrl: YOUTUBE_LESSON_URL,
      },
    });
    console.log('Created demo lesson with YouTube URL');
  }

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
  let student = await prisma.user.findFirst({
    where: { email: DEMO_EMAIL, tenantId },
    select: { id: true },
  });

  if (!student) {
    student = await prisma.user.create({
      data: {
        email: DEMO_EMAIL,
        password: passwordHash,
        name: 'طالب تجريبي',
        role: 'STUDENT',
        status: 'ACTIVE',
        tenantId,
      },
      select: { id: true },
    });
    console.log(`Created demo student: ${DEMO_EMAIL}`);
  } else {
    await prisma.user.update({
      where: { id: student.id },
      data: { password: passwordHash, status: 'ACTIVE' },
    });
    console.log(`Updated demo student: ${DEMO_EMAIL}`);
  }

  const freshCourse = await prisma.course.findFirst({ where: { tenantId, slug: COURSE_SLUG } });
  if (!freshCourse) throw new Error('Course missing after seed');

  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: student.id, courseId: freshCourse.id } },
    create: {
      userId: student.id,
      courseId: freshCourse.id,
      status: 'ACTIVE',
      source: 'admin',
    },
    update: { status: 'ACTIVE' },
  });

  console.log('\n--- Demo ready ---');
  console.log(`Site: https://${SUBDOMAIN}.e.anmka.com/`);
  console.log(`Course: /courses/${COURSE_SLUG}`);
  console.log(`Learning: /learning/${freshCourse.id}`);
  console.log(`Login: ${DEMO_EMAIL} / ${DEMO_PASSWORD}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
