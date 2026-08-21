/**
 * Seeds TMC Edu services section (خدماتنا) with steps + infographic image.
 */
import { PrismaClient } from "@prisma/client"
import { isTmceduTenantRecord } from "../src/lib/tmcedu"

const prisma = new PrismaClient()

const SERVICES_STEPS = {
  steps: [
    {
      title_ar: "التسجيل",
      title_en: "Registration",
      desc_ar: "انضم إلى برامج TMC Edu وابدأ رحلتك التعليمية.",
      desc_en: "Join TMC Edu programs and start your learning journey.",
      icon: "userplus",
      sort: 1,
    },
    {
      title_ar: "تحديد المستوى",
      title_en: "Level Assessment",
      desc_ar: "نقيّم مستوى الطالب لاختيار المسار المناسب.",
      desc_en: "We assess each student's level to choose the right path.",
      icon: "barchart",
      sort: 2,
    },
    {
      title_ar: "التعلم التفاعلي",
      title_en: "Interactive Learning",
      desc_ar: "دروس أونلاين وأوفلاين تفاعلية مع أفضل المدربين.",
      desc_en: "Interactive online and offline lessons with expert instructors.",
      icon: "book",
      sort: 3,
    },
    {
      title_ar: "تنفيذ مشروع",
      title_en: "Build a Project",
      desc_ar: "تطبيق عملي للمهارات من خلال مشاريع حقيقية.",
      desc_en: "Apply skills hands-on through real-world projects.",
      icon: "code",
      sort: 4,
    },
    {
      title_ar: "عرض الإنجاز",
      title_en: "Showcase Achievement",
      desc_ar: "عرض المشاريع والإنجازات أمام الأقران والخبراء.",
      desc_en: "Present projects and achievements to peers and mentors.",
      icon: "trophy",
      sort: 5,
    },
    {
      title_ar: "الحصول على الشهادة / المشاركة في المسابقات",
      title_en: "Certificate & Competitions",
      desc_ar: "شهادات معتمدة وفرص للمشاركة في مسابقات تقنية.",
      desc_en: "Earn certificates and join technology competitions.",
      icon: "award",
      sort: 6,
    },
  ],
}

async function main() {
  const tenant = await prisma.tenant.findFirst({ where: { subdomain: "tmcedu-com" } })
  if (!tenant || !isTmceduTenantRecord(tenant)) {
    throw new Error("tmcedu-com tenant not found")
  }

  let siteContent: Record<string, string> = {}
  let sectionConfig: Record<string, boolean> = {}
  try {
    siteContent = JSON.parse(tenant.siteContent || "{}")
  } catch {
    siteContent = {}
  }
  try {
    sectionConfig = JSON.parse(tenant.sectionConfig || "{}")
  } catch {
    sectionConfig = {}
  }

  await prisma.tenant.update({
    where: { id: tenant.id },
    data: {
      siteContent: JSON.stringify({
        ...siteContent,
        services_title: "خدماتنا",
        services_title_en: "Our Services",
        services_subtitle: "رحلة تعليمية متكاملة من التسجيل حتى الإنجاز",
        services_subtitle_en: "A complete journey from registration to achievement",
        services_steps_json: JSON.stringify(SERVICES_STEPS),
        services_infographic_image: "/tmcedu/services-infographic.jpeg",
        services_image_position: "right",
      }),
      sectionConfig: JSON.stringify({
        ...sectionConfig,
        services: true,
      }),
    },
  })

  console.log("Seeded TMC Edu services section (services: true, 6 steps, infographic image)")
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
