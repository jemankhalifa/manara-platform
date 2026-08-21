#!/usr/bin/env tsx
/**
 * Demo showcase content for MathApex Academy tenant only.
 * Safe to re-run (upserts by slug / skips duplicates).
 */
import 'dotenv/config';
import prisma from '../src/config/database';

const SUBDOMAIN = 'mathapex-academy';
const MATH_PUBLIC_BASE = '/math';

const COURSE_IMAGE_PATHS = [
  `${MATH_PUBLIC_BASE}/12455336470124997.jpeg`,
  `${MATH_PUBLIC_BASE}/29977153765594306.jpeg`,
  `${MATH_PUBLIC_BASE}/339669996917933460.jpeg`,
  `${MATH_PUBLIC_BASE}/3659243441562933.jpeg`,
  `${MATH_PUBLIC_BASE}/41658365299355059.jpeg`,
  `${MATH_PUBLIC_BASE}/book clipart,education clipart,logo clipart,icon….jpeg`,
] as const;

const BOOK_IMAGE_PATHS = [
  `${MATH_PUBLIC_BASE}/International Day Of Education Pencil Tree Concept Illustration, International Day Of Education, Pencil Tree, Concept Illustration PNG Transparent Image and Clipart for Free Download.jpeg`,
  `${MATH_PUBLIC_BASE}/coleção ícone fino colorido do assunto de aprendizagem da língua inglesa, livro, chapéu graduado, ilustração vetorial de conceito de aprendizagem e educação_.jpeg`,
  `${MATH_PUBLIC_BASE}/útiles escolares.jpeg`,
] as const;

const DEMO_COURSES = [
  {
    slug: 'math-fundamentals',
    title: 'Math Fundamentals',
    titleAr: 'أساسيات الرياضيات',
    description: 'Master algebra, geometry, and problem-solving for high school success.',
    descriptionAr: 'أتقن الجبر والهندسة وحل المسائل لتحقيق النجاح في المرحلة الثانوية.',
    category: 'algebra',
    price: 0,
    featured: true,
    thumbnail: COURSE_IMAGE_PATHS[0],
    duration: 420,
    lessons: [
      { title: 'Introduction to Algebra', titleAr: 'مقدمة في الجبر', type: 'VIDEO', duration: 45 },
      { title: 'Linear Equations', titleAr: 'المعادلات الخطية', type: 'VIDEO', duration: 55 },
      { title: 'Practice Quiz', titleAr: 'اختبار تدريبي', type: 'QUIZ', duration: 20 },
    ],
  },
  {
    slug: 'physics-mechanics',
    title: 'Physics: Mechanics',
    titleAr: 'الفيزياء: الميكانيكا',
    description: 'Forces, motion, and energy — built for national curriculum standards.',
    descriptionAr: 'القوى والحركة والطاقة — وفق معايير المناهج الوطنية.',
    category: 'physics',
    price: 49,
    featured: true,
    thumbnail: COURSE_IMAGE_PATHS[1],
    duration: 360,
    lessons: [
      { title: 'Newton Laws', titleAr: 'قوانين نيوتن', type: 'VIDEO', duration: 50 },
      { title: 'Work & Energy', titleAr: 'الشغل والطاقة', type: 'VIDEO', duration: 40 },
    ],
  },
  {
    slug: 'sat-math-prep',
    title: 'SAT Math Preparation',
    titleAr: 'التحضير لاختبار SAT رياضيات',
    description: 'Timed strategies, practice sets, and score-boosting techniques.',
    descriptionAr: 'استراتيجيات موقوتة وتمارين عملية لرفع درجتك.',
    category: 'sat',
    price: 79,
    featured: true,
    thumbnail: COURSE_IMAGE_PATHS[2],
    duration: 300,
    lessons: [
      { title: 'SAT Overview', titleAr: 'نظرة عامة على SAT', type: 'VIDEO', duration: 30 },
      { title: 'Algebra Drills', titleAr: 'تدريبات الجبر', type: 'PDF', duration: 25 },
    ],
  },
  {
    slug: 'act-science-review',
    title: 'ACT Science Review',
    titleAr: 'مراجعة ACT علوم',
    description: 'Data interpretation and scientific reasoning for ACT success.',
    descriptionAr: 'تفسير البيانات والتفكير العلمي لنجاح ACT.',
    category: 'act',
    price: 59,
    featured: false,
    thumbnail: COURSE_IMAGE_PATHS[3],
    duration: 240,
    lessons: [
      { title: 'Reading Graphs', titleAr: 'قراءة الرسوم البيانية', type: 'VIDEO', duration: 35 },
    ],
  },
  {
    slug: 'est-english-bridge',
    title: 'EST English Bridge',
    titleAr: 'جسر EST للغة الإنجليزية',
    description: 'Bridge course connecting Arabic instruction with EST English requirements.',
    descriptionAr: 'دورة ربط بين التعليم بالعربية ومتطلبات EST بالإنجليزية.',
    category: 'est',
    price: 39,
    featured: false,
    thumbnail: COURSE_IMAGE_PATHS[4],
    duration: 180,
    lessons: [
      { title: 'Academic Vocabulary', titleAr: 'المفردات الأكاديمية', type: 'TEXT', duration: 20 },
    ],
  },
  {
    slug: 'calculus-intro',
    title: 'Introduction to Calculus',
    titleAr: 'مقدمة في التفاضل والتكامل',
    description: 'Limits, derivatives, and integrals for advanced students.',
    descriptionAr: 'النهايات والمشتقات والتكامل للطلاب المتقدمين.',
    category: 'calculus',
    price: 69,
    featured: true,
    thumbnail: COURSE_IMAGE_PATHS[5],
    duration: 400,
    lessons: [
      { title: 'Limits', titleAr: 'النهايات', type: 'VIDEO', duration: 45 },
      { title: 'Derivatives', titleAr: 'المشتقات', type: 'VIDEO', duration: 50 },
    ],
  },
];

const DEMO_REVIEWS = [
  {
    authorName: 'Omar Hassan',
    authorRole: 'Grade 11 Student',
    comment: 'MathApex helped me jump from a C to an A in physics. The live sessions are incredible!',
    rating: 5,
  },
  {
    authorName: 'Layla Mahmoud',
    authorRole: 'SAT Candidate',
    comment: 'The SAT prep course gave me confidence. I improved my score by 120 points.',
    rating: 5,
  },
  {
    authorName: 'Youssef Ali',
    authorRole: 'Parent',
    comment: 'Finally a platform that tracks my son\'s progress clearly. Worth every penny.',
    rating: 5,
  },
  {
    authorName: 'Nour El-Din',
    authorRole: 'Grade 12 Student',
    comment: 'Bilingual support made all the difference. I understand concepts in both languages now.',
    rating: 4,
  },
  {
    authorName: 'Sara Ibrahim',
    authorRole: 'ACT Student',
    comment: 'Practice tests feel just like the real exam. Highly recommend MathApex!',
    rating: 5,
  },
  {
    authorName: 'Karim Farouk',
    authorRole: 'Grade 10 Student',
    comment: 'The reward system keeps me motivated. Learning math is actually fun here.',
    rating: 5,
  },
];

const DEMO_BOOKS = [
  { title: 'Math Formula Sheet', titleAr: 'ملخص قوانين الرياضيات', pdfUrl: '/uploads/demo-math-formulas.pdf', coverUrl: BOOK_IMAGE_PATHS[0] },
  { title: 'Physics Reference Guide', titleAr: 'دليل مرجعي للفيزياء', pdfUrl: '/uploads/demo-physics-guide.pdf', coverUrl: BOOK_IMAGE_PATHS[1] },
  { title: 'SAT Practice Workbook', titleAr: 'كراسة تدريب SAT', pdfUrl: '/uploads/demo-sat-workbook.pdf', coverUrl: BOOK_IMAGE_PATHS[2] },
];

const DEMO_BLOG = [
  {
    slug: 'how-to-prepare-for-sat-math',
    title: 'How to Prepare for SAT Math in 30 Days',
    titleAr: 'كيف تستعد لاختبار SAT رياضيات في 30 يوماً',
    content: '<p>A structured 30-day plan for SAT math success with daily goals.</p>',
    contentAr: '<p>خطة منظمة لمدة 30 يوماً لتحقيق النجاح في رياضيات SAT.</p>',
  },
  {
    slug: 'physics-study-tips',
    title: '5 Physics Study Tips for High School',
    titleAr: '5 نصائح لدراسة الفيزياء في الثانوية',
    content: '<p>Practical tips from our expert instructors.</p>',
    contentAr: '<p>نصائح عملية من خبرائنا.</p>',
  },
];

const CATEGORIES = [
  { slug: 'algebra', name: 'Algebra', nameEn: 'Algebra' },
  { slug: 'physics', name: 'الفيزياء', nameEn: 'Physics' },
  { slug: 'sat', name: 'SAT', nameEn: 'SAT' },
  { slug: 'act', name: 'ACT', nameEn: 'ACT' },
  { slug: 'est', name: 'EST', nameEn: 'EST' },
  { slug: 'calculus', name: 'التفاضل', nameEn: 'Calculus' },
  { slug: 'tests', name: 'الاختبارات', nameEn: 'Tests' },
];

async function main() {
  const tenant = await prisma.tenant.findFirst({ where: { subdomain: SUBDOMAIN } });
  if (!tenant) {
    console.error(`Tenant not found: ${SUBDOMAIN}`);
    process.exit(1);
  }
  const tenantId = tenant.id;
  console.log(`Seeding MathApex demo for ${SUBDOMAIN} (${tenantId})`);

  const instructor =
    (await prisma.user.findFirst({
      where: { tenantId, role: { in: ['ADMIN', 'INSTRUCTOR', 'TEACHER'] } },
      select: { id: true },
    })) ??
    (await prisma.user.findFirst({ where: { tenantId }, select: { id: true } }));
  if (!instructor) throw new Error('No user found for MathApex tenant');

  for (const [i, cat] of CATEGORIES.entries()) {
    const existing = await prisma.category.findFirst({
      where: { tenantId, slug: cat.slug },
    });
    if (existing) {
      await prisma.category.update({
        where: { id: existing.id },
        data: { name: cat.name, nameEn: cat.nameEn, position: i },
      });
    } else {
      await prisma.category.create({
        data: {
          tenantId,
          slug: cat.slug,
          name: cat.name,
          nameEn: cat.nameEn,
          position: i,
          service: 'platform',
        },
      });
    }
  }
  console.log(`Categories: ${CATEGORIES.length}`);

  let coursesCreated = 0;
  for (const c of DEMO_COURSES) {
    const existing = await prisma.course.findFirst({
      where: { tenantId, slug: c.slug },
      include: { chapters: { include: { lessons: true } } },
    });
    if (existing) {
      await prisma.course.update({
        where: { id: existing.id },
        data: {
          title: c.title,
          titleAr: c.titleAr,
          description: c.description,
          descriptionAr: c.descriptionAr,
          category: c.category,
          price: c.price,
          featured: c.featured,
          duration: c.duration,
          status: 'PUBLISHED',
          language: 'en',
          thumbnail: c.thumbnail,
        },
      });
      continue;
    }

    const course = await prisma.course.create({
      data: {
        tenantId,
        instructorId: instructor.id,
        slug: c.slug,
        title: c.title,
        titleAr: c.titleAr,
        description: c.description,
        descriptionAr: c.descriptionAr,
        category: c.category,
        price: c.price,
        featured: c.featured,
        duration: c.duration,
        status: 'PUBLISHED',
        language: 'en',
        thumbnail: c.thumbnail,
        chapters: {
          create: [
            {
              title: 'Main Content',
              titleAr: 'المحتوى الرئيسي',
              order: 0,
              lessons: {
                create: c.lessons.map((l, idx) => ({
                  title: l.title,
                  titleAr: l.titleAr,
                  type: l.type,
                  duration: l.duration,
                  order: idx,
                  isFree: c.price === 0 && idx === 0,
                  content: l.type === 'QUIZ' ? JSON.stringify({ questions: [], settings: { passingScore: 70 } }) : null,
                })),
              },
            },
          ],
        },
      },
    });
    coursesCreated += 1;
    console.log(`Course: ${course.title}`);
  }

  let reviewsCreated = 0;
  for (const [i, r] of DEMO_REVIEWS.entries()) {
    const dup = await prisma.review.findFirst({
      where: { tenantId, authorName: r.authorName, isAdminCreated: true },
    });
    if (dup) continue;
    await prisma.review.create({
      data: {
        tenantId,
        rating: r.rating,
        comment: r.comment,
        authorName: r.authorName,
        authorRole: r.authorRole,
        isAdminCreated: true,
        status: 'APPROVED',
        showOnHomepage: true,
      },
    });
    reviewsCreated += 1;
  }
  console.log(`Reviews created: ${reviewsCreated}`);

  let booksCreated = 0;
  for (const [i, b] of DEMO_BOOKS.entries()) {
    const dup = await prisma.mathApexBook.findFirst({
      where: { tenantId, title: b.title },
    });
    if (dup) {
      await prisma.mathApexBook.update({
        where: { id: dup.id },
        data: {
          titleAr: b.titleAr,
          pdfUrl: b.pdfUrl,
          coverUrl: b.coverUrl,
          position: i,
          status: 'active',
        },
      });
      continue;
    }
    await prisma.mathApexBook.create({
      data: {
        tenantId,
        title: b.title,
        titleAr: b.titleAr,
        coverUrl: b.coverUrl,
        pdfUrl: b.pdfUrl,
        position: i,
        status: 'active',
      },
    });
    booksCreated += 1;
  }
  console.log(`Books created: ${booksCreated}`);

  for (const [i, post] of DEMO_BLOG.entries()) {
    await prisma.content.upsert({
      where: { slug_tenantId: { slug: post.slug, tenantId } },
      create: {
        tenantId,
        type: 'BLOG',
        status: 'published',
        position: i,
        slug: post.slug,
        title: post.title,
        titleAr: post.titleAr,
        content: post.content,
        contentAr: post.contentAr,
        author: 'MathApex Academy',
      },
      update: {
        status: 'published',
        title: post.title,
        titleAr: post.titleAr,
        content: post.content,
        contentAr: post.contentAr,
      },
    });
  }
  console.log(`Blog posts: ${DEMO_BLOG.length}`);

  const sc = (() => {
    try {
      return JSON.parse(tenant.siteContent || '{}') as Record<string, string>;
    } catch {
      return {};
    }
  })();

  const partnersPatch = {
    personal_partners_json: JSON.stringify([
      { name: 'Dr. Ahmed Karim', nameAr: 'د. أحمد كريم', role: 'Lead Math Instructor', roleAr: 'مدرس رياضيات رئيسي', image: '/user-avatar.png' },
      { name: 'Dr. Mona Salah', nameAr: 'د. منى صلاح', role: 'Physics Specialist', roleAr: 'أخصائية فيزياء', image: '/user-avatar.png' },
      { name: 'Eng. Karim Nabil', nameAr: 'م. كريم نبيل', role: 'SAT Coach', roleAr: 'مدرب SAT', image: '/user-avatar.png' },
    ]),
    corporate_partners_json: JSON.stringify([
      { name: 'National Education Council', nameAr: 'المجلس الوطني للتعليم', abbr: 'NE' },
      { name: 'Smart Schools Network', nameAr: 'شبكة المدارس الذكية', abbr: 'SS' },
      { name: 'Youth Science Initiative', nameAr: 'مبادرة الشباب للعلوم', abbr: 'YS' },
    ]),
    partners_json: JSON.stringify([
      { name: 'Cairo STEM Academy', nameAr: 'أكاديمية القاهرة STEM', abbr: 'CS', role: 'STEM Education Partner' },
      { name: 'Delta Learning Center', nameAr: 'مركز دلتا للتعلم', abbr: 'DL', role: 'Regional Study Hub' },
      { name: 'Future Scholars', nameAr: 'العلماء المستقبليون', abbr: 'FS', role: 'Scholarship Program' },
      { name: 'EduTech Egypt', nameAr: 'إيدوتك مصر', abbr: 'EE', role: 'Technology Partner' },
    ]),
    features_json: JSON.stringify([
      { title: 'Interactive Learning', titleAr: 'تعلم تفاعلي', description: 'Live sessions and hands-on assignments.', descriptionAr: 'حصص مباشرة وواجبات تطبيقية.' },
      { title: 'Performance Tracking', titleAr: 'متابعة الأداء', description: 'Real-time progress dashboards.', descriptionAr: 'لوحات متابعة فورية للتقدم.' },
      { title: 'Bilingual Support', titleAr: 'دعم ثنائي اللغة', description: 'Arabic and English content.', descriptionAr: 'محتوى بالعربية والإنجليزية.' },
      { title: 'Reward System', titleAr: 'نظام المكافآت', description: 'Motivation through points and badges.', descriptionAr: 'تحفيز عبر النقاط والشارات.' },
      { title: 'Custom Dashboards', titleAr: 'لوحات مخصصة', description: 'For students, parents, and teachers.', descriptionAr: 'للطلاب وأولياء الأمور والمعلمين.' },
      { title: 'Diverse Courses', titleAr: 'دورات متنوعة', description: 'Math, physics, SAT, ACT, and more.', descriptionAr: 'رياضيات وفيزياء وSAT وACT والمزيد.' },
    ]),
    testimonials_title: 'What Our Students Say',
    testimonials_title_en: 'What Our Students Say',
    testimonials_subtitle: 'Hear from learners who transformed their academic journey.',
    testimonials_subtitle_en: 'Hear from learners who transformed their academic journey.',
  };

  await prisma.tenant.update({
    where: { id: tenantId },
    data: {
      siteContent: JSON.stringify({ ...sc, ...partnersPatch }),
      features: JSON.stringify({
        ...(JSON.parse(tenant.features || '{}') as object),
        instructors: true,
        blog: true,
        community: true,
        gamification: true,
      }),
    },
  });

  console.log(JSON.stringify({
    ok: true,
    coursesCreated,
    reviewsCreated,
    booksCreated,
    categories: CATEGORIES.length,
  }));
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
