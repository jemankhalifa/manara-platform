/**
 * Seeds TMC Edu (tmcedu-com) Certifications page copy.
 * Does not modify any other tenant.
 */
import { PrismaClient } from "@prisma/client"
import { isTmceduTenantRecord } from "../src/lib/tmcedu"

const prisma = new PrismaClient()

const TMCEDU_SUBDOMAIN = "tmcedu-com"

const CERTIFICATIONS_CONTENT_AR = {
  certifications_page_hero_title: "شهادات TMC",
  certifications_page_hero_subtitle:
    "شهادات إتمام معتمدة لبرامجنا التعليمية — يمكن لأولياء الأمور وأصحاب العمل والجهات الرسمية التحقق منها فورًا عبر رقم الشهادة.",
  certifications_page_intro:
    "نمنح طلابنا شهادات رسمية عند إتمام الدورات والمسارات التعليمية، وفق مناهج معتمدة دوليًا. كل شهادة تحمل رقمًا فريدًا يمكن التحقق منه في أي وقت.",
}

const CERTIFICATIONS_CONTENT_EN = {
  certifications_page_hero_title_en: "TMC Certifications",
  certifications_page_hero_subtitle_en:
    "Accredited completion credentials for our learning programs — parents, employers, and institutions can verify them instantly using the certificate ID.",
  certifications_page_intro_en:
    "We issue official certificates when students complete courses and learning paths, aligned with internationally accredited curricula. Each certificate has a unique ID that can be verified at any time.",
}

const CMS_PAGE_AR =
  "<p>نمنح طلابنا شهادات رسمية عند إتمام الدورات والمسارات التعليمية. استخدم نموذج التحقق أدناه للتأكد من صحة أي شهادة صادرة عن TMC.</p>"

const CMS_PAGE_EN =
  "<p>We issue official certificates when students complete courses and learning paths. Use the verification form below to confirm any certificate issued by TMC.</p>"

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { subdomain: TMCEDU_SUBDOMAIN },
  })

  if (!tenant || !isTmceduTenantRecord(tenant)) {
    throw new Error(`Tenant ${TMCEDU_SUBDOMAIN} not found`)
  }

  let siteContent: Record<string, string> = {}
  try {
    siteContent = JSON.parse(tenant.siteContent || "{}")
  } catch {
    siteContent = {}
  }

  const mergedSiteContent = {
    ...siteContent,
    ...CERTIFICATIONS_CONTENT_AR,
    ...CERTIFICATIONS_CONTENT_EN,
  }

  await prisma.tenant.update({
    where: { id: tenant.id },
    data: {
      siteContent: JSON.stringify(mergedSiteContent),
    },
  })

  const certPage = await prisma.content.findFirst({
    where: { tenantId: tenant.id, slug: "certifications", type: "PAGE" },
    select: { id: true },
  })

  if (certPage) {
    await prisma.content.update({
      where: { id: certPage.id },
      data: {
        title: "Certifications",
        titleAr: "الشهادات",
        content: CMS_PAGE_EN,
        contentAr: CMS_PAGE_AR,
        status: "published",
      },
    })
  } else {
    await prisma.content.create({
      data: {
        tenantId: tenant.id,
        type: "PAGE",
        slug: "certifications",
        title: "Certifications",
        titleAr: "الشهادات",
        content: CMS_PAGE_EN,
        contentAr: CMS_PAGE_AR,
        status: "published",
      },
    })
  }

  console.log(`Seeded Certifications content for ${tenant.name} (${TMCEDU_SUBDOMAIN})`)
  console.log("- siteContent: certifications_page_hero_title, hero_subtitle, intro")
  console.log("- CMS page: certifications (published)")
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
