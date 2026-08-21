/**
 * Seeds TMC Edu homepage student projects showcase (iSchool-style carousel).
 */
import { PrismaClient } from "@prisma/client"
import { isTmceduTenantRecord } from "../src/lib/tmcedu"
import { TMCEDU_STUDENT_PROJECTS_DATA } from "../../lib/tmcedu-student-projects-data"

const prisma = new PrismaClient()

const PROJECTS = {
  projects: TMCEDU_STUDENT_PROJECTS_DATA.map((project) => ({ ...project })),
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
        student_projects_title: "اكتشف",
        student_projects_title_en: "Discover",
        student_projects_title_suffix: "مشاريع الطلاب",
        student_projects_title_suffix_en: "Students Projects",
        student_projects_count_ar: "60,000+",
        student_projects_count_en: "60,000+",
        student_projects_subtitle:
          "استكشف مشاريع طلاب TMC المبرمجين",
        student_projects_subtitle_en:
          "Explore these projects by TMC coders",
        student_projects_json: JSON.stringify(PROJECTS),
      }),
      sectionConfig: JSON.stringify({
        ...sectionConfig,
        student_projects: true,
      }),
    },
  })

  console.log(
    `Seeded TMC Edu student projects section (${PROJECTS.projects.length} projects with GIF/WebP media, student_projects: true)`,
  )
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
