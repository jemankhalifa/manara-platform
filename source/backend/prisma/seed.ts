import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function upsertSetting(key: string, value: string, group: string) {
  const existing = await prisma.platformSetting.findFirst({ where: { key, tenantId: null } });
  if (existing) {
    await prisma.platformSetting.update({ where: { id: existing.id }, data: { value } });
  } else {
    await prisma.platformSetting.create({ data: { key, value, group } });
  }
}

async function upsertUser(email: string, data: any) {
  const existing = await prisma.user.findFirst({ where: { email, tenantId: null } });
  if (existing) return existing;
  return prisma.user.create({ data: { email, ...data } });
}

async function main() {
  console.log('Seeding database...');

  const settings = [
    { key: 'platform_name', value: 'أنمكا', group: 'general' },
    { key: 'site_url', value: 'https://e.anmka.com', group: 'general' },
    { key: 'default_language', value: 'en', group: 'general' },
    { key: 'currency', value: 'EGP', group: 'general' },
    { key: 'timezone', value: 'Africa/Cairo', group: 'general' },
    { key: 'support_email', value: 'support@anmka.com', group: 'general' },
    { key: 'commission_config', value: JSON.stringify({ type: 'percentage', percentage: 30, amountPerStudent: 0, tiers: [] }), group: 'payment' },
    { key: 'tax_rate', value: '0.00', group: 'payment' },
    { key: 'video_storage_rate_per_gb', value: '0.10', group: 'payment' },
    { key: 'stripe_enabled', value: 'true', group: 'payment' },
    { key: 'paypal_enabled', value: 'false', group: 'payment' },
    { key: 'tap_enabled', value: 'true', group: 'payment' },
    { key: 'admin_approval_enabled', value: 'true', group: 'payment' },
    { key: 'coupon_enabled', value: 'true', group: 'payment' },
    { key: 'primary_color', value: '#000000', group: 'appearance' },
    { key: 'secondary_color', value: '#ffffff', group: 'appearance' },
    { key: 'font', value: 'Inter', group: 'appearance' },
    { key: 'instructors_enabled', value: 'true', group: 'features' },
    { key: 'video_watermark_enabled', value: 'false', group: 'features' },
    { key: 'course_purchase_enabled', value: 'true', group: 'purchase' },
    { key: 'category_bundle_purchase_enabled', value: 'true', group: 'purchase' },
    { key: 'subscriptions_purchase_enabled', value: 'false', group: 'purchase' },
    { key: 'chapter_purchase_enabled', value: 'false', group: 'purchase' },
    { key: 'lesson_purchase_enabled', value: 'false', group: 'purchase' },
  ];

  for (const s of settings) {
    await upsertSetting(s.key, s.value, s.group);
  }

  const brandingSettings = [
    { key: 'platformName', value: 'أنمكا', group: 'branding' },
    { key: 'logo', value: '/anmka-logo.jpg', group: 'branding' },
    { key: 'headerColor', value: '#000000', group: 'branding' },
    { key: 'footerColor', value: '#000000', group: 'branding' },
    { key: 'contactPhone', value: '01505969896', group: 'branding' },
    { key: 'contactEmail', value: 'info@anmka.com', group: 'branding' },
    { key: 'contactAddress', value: '', group: 'branding' },
    { key: 'socialTwitter', value: '#', group: 'branding' },
    { key: 'socialLinkedin', value: '#', group: 'branding' },
    { key: 'socialYoutube', value: '#', group: 'branding' },
    { key: 'socialFacebook', value: '#', group: 'branding' },
    { key: 'socialInstagram', value: 'https://www.instagram.com/itsammarr_?igsh=aDgxMXd0NXVzcWV5&utm_source=qr', group: 'branding' },
  ];
  for (const s of brandingSettings) {
    await upsertSetting(s.key, s.value, s.group);
  }

  const tiers = [
    { minStudents: 1, maxStudents: 5, pricePerStudent: 5.0 },
    { minStudents: 6, maxStudents: 10, pricePerStudent: 4.0 },
    { minStudents: 11, maxStudents: 30, pricePerStudent: 3.0 },
    { minStudents: 31, maxStudents: 50, pricePerStudent: 2.5 },
    { minStudents: 51, maxStudents: 100, pricePerStudent: 2.0 },
    { minStudents: 101, maxStudents: 999, pricePerStudent: 1.5 },
  ];

  for (const tier of tiers) {
    const existing = await prisma.pricingTier.findFirst({
      where: { minStudents: tier.minStudents, maxStudents: tier.maxStudents },
    });
    if (!existing) {
      await prisma.pricingTier.create({ data: tier });
    }
  }

  const adminPassword = await bcrypt.hash('admin123', 12);
  await upsertUser('admin@aydentvision.com', {
    password: adminPassword,
    name: 'Admin',
    role: 'ADMIN',
    status: 'ACTIVE',
    emailVerified: true,
  });

  await upsertUser('admin@admin.com', {
    password: adminPassword,
    name: 'Admin',
    role: 'ADMIN',
    status: 'ACTIVE',
    emailVerified: true,
  });

  const superAdminPassword = await bcrypt.hash('AnmkaSuper2026!', 12);
  await upsertUser('superadmin@anmka.com', {
    password: superAdminPassword,
    name: 'Super Admin',
    role: 'SUPER_ADMIN',
    status: 'ACTIVE',
    emailVerified: true,
  });

  const instructorPassword = await bcrypt.hash('instructor123', 12);
  const existingInstructor = await prisma.user.findFirst({ where: { email: 'ammar@aydentvision.com', tenantId: null } });
  let instructor;
  if (existingInstructor) {
    instructor = existingInstructor;
  } else {
    instructor = await prisma.user.create({
      data: {
        email: 'ammar@aydentvision.com',
        password: instructorPassword,
        name: 'Ammar Yasser',
        role: 'INSTRUCTOR',
        status: 'ACTIVE',
        emailVerified: true,
        bio: 'Dental graphics expert & content creator. Founder of AY DentVision.',
        instructorProfile: {
          create: {
            specialty: 'Dental Graphics & Content Creation',
            revenueShare: 70,
            verified: true,
          },
        },
      },
    });
  }

  await prisma.teacherStudentSnapshot.deleteMany({});
  await prisma.classStudent.deleteMany({});
  await prisma.class.deleteMany({});
  await prisma.teacherProfile.deleteMany({});
  await prisma.user.deleteMany({ where: { role: 'TEACHER' } });

  const studentPassword = await bcrypt.hash('student123', 12);
  const students = [];
  const studentData = [
    { email: 'student1@aydentvision.com', name: 'Mohamed Ali' },
    { email: 'student2@aydentvision.com', name: 'Nour Hassan' },
    { email: 'student3@aydentvision.com', name: 'Omar Khaled' },
  ];

  for (const s of studentData) {
    const existing = await prisma.user.findFirst({ where: { email: s.email, tenantId: null } });
    if (existing) {
      students.push(existing);
    } else {
      const student = await prisma.user.create({
        data: {
          email: s.email,
          password: studentPassword,
          name: s.name,
          role: 'STUDENT',
          status: 'ACTIVE',
          emailVerified: true,
          studentProfile: {
            create: { grade: 'Dental Student', school: 'Faculty of Dentistry' },
          },
        },
      });
      students.push(student);
    }
  }

  const parentPassword = await bcrypt.hash('parent123', 12);
  const parent = await upsertUser('parent@aydentvision.com', {
    password: parentPassword,
    name: 'Ahmed Parent',
    role: 'PARENT',
    status: 'ACTIVE',
    emailVerified: true,
    parentProfile: {
      create: { relationship: 'Father' },
    },
  });

  const existingLink = await prisma.parentChild.findFirst({
    where: { parentId: parent.id, childId: students[0].id },
  });
  if (!existingLink) {
    await prisma.parentChild.create({
      data: { parentId: parent.id, childId: students[0].id },
    });
  }

  await prisma.certificate.deleteMany({});
  await prisma.comprehensiveExamResult.deleteMany({});
  await prisma.comprehensiveExamQuestion.deleteMany({});
  await prisma.comprehensiveExam.deleteMany({});
  await prisma.examResult.deleteMany({});
  await prisma.quiz.deleteMany({});
  await prisma.exam.deleteMany({});
  await prisma.courseAssignmentSubmission.deleteMany({});
  await prisma.courseAssignment.deleteMany({});
  await prisma.lessonProgress.deleteMany({});
  await prisma.lessonNote.deleteMany({});
  await prisma.lessonAttachment.deleteMany({});
  await prisma.enrollment.deleteMany({});
  await prisma.review.deleteMany({});
  await prisma.cartItem.deleteMany({});
  await prisma.wishlistItem.deleteMany({});
  await prisma.orderItem.deleteMany({});
  await prisma.couponCourse.deleteMany({});
  await prisma.bundleCourse.deleteMany({});
  await prisma.paymentRequest.deleteMany({});
  await prisma.lesson.deleteMany({});
  await prisma.chapter.deleteMany({});
  await prisma.course.deleteMany({});

  await prisma.category.deleteMany({ where: { service: 'platform' } });
  const dentalCategories = [
    { name: 'Dental Presentations', nameEn: 'Dental Presentations', slug: 'dental-presentations', position: 0 },
    { name: 'AI Dental Content', nameEn: 'AI Dental Content', slug: 'ai-dental-content', position: 1 },
    { name: 'Motion Graphics', nameEn: 'Motion Graphics', slug: 'motion-graphics', position: 2 },
    { name: 'Social Media Content', nameEn: 'Social Media Content', slug: 'social-media-content', position: 3 },
    { name: 'Dental Branding', nameEn: 'Dental Branding', slug: 'dental-branding', position: 4 },
    { name: '3D Visualization', nameEn: '3D Visualization', slug: '3d-visualization', position: 5 },
  ];
  for (const cat of dentalCategories) {
    const existing = await prisma.category.findFirst({ where: { slug: cat.slug, tenantId: null } });
    if (existing) {
      await prisma.category.update({ where: { id: existing.id }, data: { name: cat.name, nameEn: cat.nameEn, position: cat.position } });
    } else {
      await prisma.category.create({ data: { ...cat, service: 'platform', status: 'active' } });
    }
  }

  const coursesData = [
    {
      title: 'DentPresentX - Master Dental Presentations',
      titleAr: '',
      slug: 'dentpresentx-master-dental-presentations',
      description: 'The ultimate course on creating stunning dental presentations. Learn design principles, visual storytelling, and professional techniques to create presentations that captivate your audience. From case presentations to academic talks, master every aspect of dental visual communication.',
      price: 299.99,
      category: 'dental-presentations',
      level: 'intermediate',
      status: 'PUBLISHED' as const,
      featured: true,
      duration: 1200,
      language: 'en',
    },
    {
      title: 'AI Dental Creator - AI-Powered Content',
      titleAr: '',
      slug: 'ai-dental-creator-ai-powered-content',
      description: 'Harness the power of AI to create jaw-dropping dental content. Learn to use cutting-edge AI tools for image generation, video editing, and content automation. Transform your dental practice marketing with AI-driven creativity.',
      price: 349.99,
      category: 'ai-dental-content',
      level: 'beginner',
      status: 'PUBLISHED' as const,
      featured: true,
      duration: 1500,
      language: 'en',
    },
    {
      title: 'Motion Graphics for Dental Content',
      titleAr: '',
      slug: 'motion-graphics-dental-content',
      description: 'Create eye-catching motion graphics for dental social media, clinic promotions, and educational content. Learn After Effects, animation principles, and dental-specific motion design techniques.',
      price: 249.99,
      category: 'motion-graphics',
      level: 'intermediate',
      status: 'PUBLISHED' as const,
      featured: true,
      duration: 900,
      language: 'en',
    },
    {
      title: 'Dental Social Media Mastery',
      titleAr: '',
      slug: 'dental-social-media-mastery',
      description: 'Build a powerful social media presence for your dental practice. Content strategy, visual branding, engagement techniques, and growth hacks specifically for dental professionals.',
      price: 199.99,
      category: 'social-media-content',
      level: 'beginner',
      status: 'PUBLISHED' as const,
      featured: true,
      duration: 600,
      language: 'en',
    },
    {
      title: 'Dental Clinic Branding & Identity',
      titleAr: '',
      slug: 'dental-clinic-branding-identity',
      description: 'Design a complete brand identity for dental clinics. Logo design, color systems, typography, stationery, signage, and digital brand guidelines for dental practices.',
      price: 179.99,
      category: 'dental-branding',
      level: 'intermediate',
      status: 'PUBLISHED' as const,
      featured: false,
      duration: 720,
      language: 'en',
    },
    {
      title: '3D Dental Visualization Basics',
      titleAr: '',
      slug: '3d-dental-visualization-basics',
      description: 'Introduction to 3D dental visualization for presentations and patient education. Learn Blender basics, dental anatomy modeling, and rendering techniques.',
      price: 0,
      category: '3d-visualization',
      level: 'beginner',
      status: 'PUBLISHED' as const,
      featured: true,
      duration: 360,
      language: 'en',
    },
    {
      title: 'Advanced Dental Photography & Editing',
      titleAr: '',
      slug: 'advanced-dental-photography-editing',
      description: 'Master dental photography and post-processing. Intraoral photography, portrait photography for dental cases, Lightroom and Photoshop workflows for dental professionals.',
      price: 229.99,
      category: 'dental-presentations',
      level: 'advanced',
      status: 'PUBLISHED' as const,
      featured: false,
      duration: 840,
      language: 'en',
    },
  ];

  for (const courseData of coursesData) {
    let course = await prisma.course.findFirst({ where: { slug: courseData.slug, tenantId: null } });
    if (!course) {
      course = await prisma.course.create({
        data: { ...courseData, instructorId: instructor.id },
      });
    }

    const chapterTitles = [
      ['Chapter 1 - Introduction & Overview', ''],
      ['Chapter 2 - Core Techniques', ''],
      ['Chapter 3 - Practical Projects', ''],
    ];
    const lessonTitles = [
      ['Lesson 1 - Getting Started', ''],
      ['Lesson 2 - Key Concepts', ''],
      ['Lesson 3 - Hands-on Practice', ''],
      ['Chapter Quiz', ''],
    ];

    const existingChapters = await prisma.chapter.findMany({ where: { courseId: course.id } });
    if (existingChapters.length === 0) {
      for (let i = 1; i <= 3; i++) {
        const chapter = await prisma.chapter.create({
          data: {
            title: chapterTitles[i - 1][0],
            titleAr: chapterTitles[i - 1][1],
            order: i,
            courseId: course.id,
            isFree: i === 1,
          },
        });

        for (let j = 1; j <= 4; j++) {
          const lesson = await prisma.lesson.create({
            data: {
              title: lessonTitles[j - 1][0],
              titleAr: lessonTitles[j - 1][1],
              type: j === 4 ? 'QUIZ' : 'VIDEO',
              order: j,
              duration: 15,
              chapterId: chapter.id,
              isFree: i === 1 && j === 1,
              isPreview: i === 1 && j === 1,
            },
          });
          if (j === 4) {
            await prisma.quiz.createMany({
              data: [
                {
                  lessonId: lesson.id,
                  question: 'What did you learn in this chapter?',
                  questionAr: '',
                  type: 'multiple_choice',
                  options: JSON.stringify([
                    { id: 'a', text: 'Option A', textAr: '', textEn: 'Option A', isCorrect: false },
                    { id: 'b', text: 'Option B', textAr: '', textEn: 'Option B', isCorrect: true },
                    { id: 'c', text: 'Option C', textAr: '', textEn: 'Option C', isCorrect: false },
                  ]),
                  correctAnswer: 'b',
                  points: 1,
                  order: 0,
                },
                {
                  lessonId: lesson.id,
                  question: 'Was this course helpful?',
                  questionAr: '',
                  type: 'multiple_choice',
                  options: JSON.stringify([
                    { id: 'yes', text: 'Yes', textAr: '', textEn: 'Yes', isCorrect: true },
                    { id: 'no', text: 'No', textAr: '', textEn: 'No', isCorrect: false },
                  ]),
                  correctAnswer: 'yes',
                  points: 1,
                  order: 1,
                },
              ],
            });
          }
        }
      }
    }

    const existingEnrollment = await prisma.enrollment.findFirst({
      where: { userId: students[0].id, courseId: course.id },
    });
    if (!existingEnrollment) {
      await prisma.enrollment.create({
        data: {
          userId: students[0].id,
          courseId: course.id,
          status: 'ACTIVE',
          progress: Math.random() * 80,
        },
      });
    }
  }

  const roles = ['Super Admin', 'Admin', 'Support', 'Instructor', 'Teacher'];
  for (const roleName of roles) {
    await prisma.role.upsert({
      where: { name: roleName },
      update: {},
      create: { name: roleName, isSystem: true },
    });
  }

  const modules = ['users', 'courses', 'billing', 'reports', 'settings', 'content'];
  const actions = ['create', 'read', 'update', 'delete'];
  for (const mod of modules) {
    for (const action of actions) {
      const permName = `${mod}.${action}`;
      await prisma.permission.upsert({
        where: { name: permName },
        update: {},
        create: { name: permName, module: mod, action },
      });
    }
  }

  const adminPages = [
    'admin_dashboard', 'admin_users', 'admin_instructors', 'admin_courses', 'admin_categories',
    'admin_student_requests', 'admin_coupons', 'admin_store', 'admin_store_orders',
    'admin_exams', 'admin_question_bank', 'admin_content_bank', 'admin_comprehensive_exams',
    'admin_reviews', 'admin_certificates', 'admin_enrollments', 'admin_messages', 'admin_communities',
    'admin_notifications', 'admin_content', 'admin_files', 'admin_lessons',
    'admin_roles', 'admin_reports', 'admin_settings', 'admin_parents', 'admin_students',
  ];
  for (const page of adminPages) {
    await prisma.permission.upsert({
      where: { name: page },
      update: {},
      create: { name: page, module: 'admin', action: 'access' },
    });
  }

  const { seedDefaultPermissions } = await import('../src/lib/permissions/seed-default-permissions');
  await seedDefaultPermissions();

  const existingCoupon = await prisma.coupon.findFirst({ where: { code: 'DENTAL20', tenantId: null } });
  if (!existingCoupon) {
    await prisma.coupon.create({
      data: {
        code: 'DENTAL20',
        discount: 20,
        discountType: 'percentage',
        maxUses: 100,
        isActive: true,
      },
    });
  }

  const existingTemplate = await prisma.certificateTemplate.findFirst();
  if (existingTemplate) {
    await prisma.certificateTemplate.update({
      where: { id: existingTemplate.id },
      data: {
        name: 'شهادة أنمكا',
        layout: JSON.stringify({ style: 'modern', borderColor: '#000000' }),
      },
    });
  } else {
    await prisma.certificateTemplate.create({
      data: {
        name: 'شهادة أنمكا',
        isDefault: true,
        layout: JSON.stringify({ style: 'modern', borderColor: '#000000' }),
      },
    });
  }

  console.log('Seed completed successfully!');
  console.log('\nTest accounts:');
  console.log('Admin: admin@aydentvision.com / admin123');
  console.log('Admin: admin@admin.com / admin123');
  console.log('Super Admin: superadmin@anmka.com / AnmkaSuper2026!');
  console.log('Instructor: ammar@aydentvision.com / instructor123 (Ammar Yasser)');
  console.log('Student: student1@aydentvision.com / student123');
  console.log('Parent: parent@aydentvision.com / parent123');
}

main()
  .catch((e) => {
    console.error('Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
