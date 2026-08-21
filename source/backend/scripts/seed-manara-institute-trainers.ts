/**
 * Seed demo trainers for Manara Institute tenant.
 * Run: cd backend && npx tsx scripts/seed-manara-institute-trainers.ts
 */
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()
const TENANT_ID = "4e1e98c2-b038-439f-a2fd-12a8ba0f75dd"

const TRAINERS = [
  {
    slug: "dr-ahmed-al-rashidi",
    title: "Dr. Ahmed Al-Rashidi",
    titleAr: "د. أحمد الراشدي",
    category: "خبير في علم النفس التربوي والتعلم الإلكتروني",
    categoryEn: "Expert in Educational Psychology & E-Learning",
    image: "https://randomuser.me/api/portraits/men/32.jpg",
    position: 1,
    content: `Dr. Ahmed Al-Rashidi is a leading expert in educational psychology and e-learning with over 15 years of experience in designing interactive learning experiences. He holds a PhD in Educational Technology from Cairo University and has trained more than 5,000 students across the Arab world.`,
    contentAr: `د. أحمد الراشدي خبير رائد في علم النفس التربوي والتعلم الإلكتروني، يمتلك خبرة تزيد على 15 عامًا في تصميم تجارب تعليمية تفاعلية. يحمل درجة الدكتوراه في تقنيات التعليم من جامعة القاهرة، وقد درّب أكثر من 5000 طالب في أرجاء الوطن العربي.`,
  },
  {
    slug: "sara-al-mansouri",
    title: "Sara Al-Mansouri",
    titleAr: "سارة المنصوري",
    category: "مدربة في مجال الموارد البشرية وتطوير القيادات",
    categoryEn: "HR & Leadership Development Trainer",
    image: "https://randomuser.me/api/portraits/women/44.jpg",
    position: 2,
    content: `Sara Al-Mansouri is a certified HR and leadership development trainer with a passion for empowering professionals to reach their full potential. She holds an MBA from the American University in Dubai and multiple international certifications in coaching and talent management.`,
    contentAr: `سارة المنصوري مدربة معتمدة في الموارد البشرية وتطوير القيادات، تتمتع بشغف حقيقي لتمكين المهنيين من الوصول إلى أقصى إمكاناتهم. تحمل درجة الماجستير في إدارة الأعمال من الجامعة الأمريكية في دبي، إلى جانب شهادات دولية متعددة في التدريب وإدارة المواهب.`,
  },
  {
    slug: "eng-khaled-ibrahim",
    title: "Eng. Khaled Ibrahim",
    titleAr: "م. خالد إبراهيم",
    category: "مهندس برمجيات ومدرب في تقنيات الذكاء الاصطناعي",
    categoryEn: "Software Engineer & AI Technologies Trainer",
    image: "https://randomuser.me/api/portraits/men/65.jpg",
    position: 3,
    content: `Khaled Ibrahim is a software engineer and AI trainer with over 10 years of experience in the technology sector. He has worked with leading tech companies in the Gulf region and has a deep passion for making complex technology concepts accessible to all learners.`,
    contentAr: `م. خالد إبراهيم مهندس برمجيات ومدرب في مجال الذكاء الاصطناعي، يمتلك خبرة تزيد على 10 سنوات في قطاع التقنية. عمل مع كبرى شركات التكنولوجيا في منطقة الخليج، ويحمل شغفًا عميقًا بتبسيط المفاهيم التقنية المعقدة لجميع المتعلمين.`,
  },
  {
    slug: "dr-layla-hassan",
    title: "Dr. Layla Hassan",
    titleAr: "د. ليلى حسن",
    category: "خبيرة في التسويق الرقمي وبناء العلامة التجارية",
    categoryEn: "Digital Marketing & Brand Building Expert",
    image: "https://randomuser.me/api/portraits/women/68.jpg",
    position: 4,
    content: `Dr. Layla Hassan is a digital marketing expert and brand strategist with a proven track record of helping businesses grow their online presence. She holds a PhD in Marketing from the University of Jordan and has authored two books on digital brand building in the Arab market.`,
    contentAr: `د. ليلى حسن خبيرة في التسويق الرقمي واستراتيجية العلامة التجارية، وتمتلك سجلًا حافلًا في مساعدة الشركات على تنمية حضورها الرقمي. تحمل درجة الدكتوراه في التسويق من الجامعة الأردنية، وصدر لها كتابان في بناء العلامة التجارية الرقمية في السوق العربية.`,
  },
  {
    slug: "omar-al-farsi",
    title: "Omar Al-Farsi",
    titleAr: "عمر الفارسي",
    category: "مدرب في ريادة الأعمال والابتكار",
    categoryEn: "Entrepreneurship & Innovation Trainer",
    image: "https://randomuser.me/api/portraits/men/78.jpg",
    position: 5,
    content: `Omar Al-Farsi is a serial entrepreneur and innovation trainer who has founded three successful startups in the MENA region. He is a TEDx speaker and a mentor at several startup accelerators, with a mission to inspire the next generation of Arab entrepreneurs.`,
    contentAr: `عمر الفارسي رائد أعمال متسلسل ومدرب في الابتكار، أسّس ثلاث شركات ناشئة ناجحة في منطقة الشرق الأوسط وشمال أفريقيا. يُعدّ من المتحدثين على منصة TEDx ومرشدًا في عدد من حاضنات الأعمال، برسالة واضحة تتمثل في إلهام الجيل القادم من رواد الأعمال العرب.`,
  },
]

async function main() {
  console.log(`Seeding ${TRAINERS.length} trainers for Manara Institute (${TENANT_ID})...`)

  for (const trainer of TRAINERS) {
    const existing = await prisma.content.findFirst({
      where: { tenantId: TENANT_ID, type: "TRAINER", slug: trainer.slug },
    })

    const data = {
      type: "TRAINER" as const,
      title: trainer.title,
      titleAr: trainer.titleAr,
      slug: trainer.slug,
      category: trainer.categoryEn,
      author: trainer.category,
      content: trainer.content,
      contentAr: trainer.contentAr,
      image: trainer.image,
      status: "published",
      position: trainer.position,
      tenantId: TENANT_ID,
    }

    if (existing) {
      await prisma.content.update({ where: { id: existing.id }, data })
      console.log(`  ✓ Updated: ${trainer.titleAr}`)
    } else {
      await prisma.content.create({ data })
      console.log(`  ✓ Created: ${trainer.titleAr}`)
    }
  }

  console.log("Done.")
}

main()
  .catch((e) => { console.error(e); process.exit(1) })
  .finally(() => prisma.$disconnect())
