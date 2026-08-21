/**
 * Seeds MathApex Academy Further Resources CMS page.
 * Removes legacy /resources page (now a homepage anchor only).
 */
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

const MATHAPEX_SUBDOMAIN = "mathapex-academy"
const LEGACY_RESOURCES_SLUG = "resources"

const RESOURCE_PAGES = [
  {
    slug: "further-resources",
    title: "Further Resources",
    titleAr: "مصادر إضافية",
    content: `<h2>Further Resources</h2>
<p>Additional resources, references, and extended learning materials for advanced study.</p>
<p>Content for this page can be managed from the admin panel.</p>`,
    contentAr: `<h2>مصادر إضافية</h2>
<p>مصادر إضافية ومراجع ومواد تعليمية موسعة للدراسة المتقدمة.</p>
<p>يمكن إدارة محتوى هذه الصفحة من لوحة التحكم.</p>`,
  },
] as const

async function upsertResourcePage(
  tenantId: string,
  page: (typeof RESOURCE_PAGES)[number],
) {
  const existing = await prisma.content.findFirst({
    where: { tenantId, slug: page.slug, type: "PAGE" },
    select: { id: true },
  })

  const data = {
    type: "PAGE" as const,
    title: page.title,
    titleAr: page.titleAr,
    content: page.content,
    contentAr: page.contentAr,
    slug: page.slug,
    status: "published" as const,
    showInNavbar: false,
    navLabel: null,
    navLabelAr: null,
    navParentId: null,
    tenantId,
  }

  if (existing) {
    await prisma.content.update({
      where: { id: existing.id },
      data: {
        title: data.title,
        titleAr: data.titleAr,
        content: data.content,
        contentAr: data.contentAr,
        status: data.status,
      },
    })
    console.log(`Updated PAGE /${page.slug}`)
  } else {
    await prisma.content.create({ data })
    console.log(`Created PAGE /${page.slug}`)
  }
}

async function removeLegacyResourcesPage(tenantId: string) {
  const deleted = await prisma.content.deleteMany({
    where: { tenantId, slug: LEGACY_RESOURCES_SLUG, type: "PAGE" },
  })
  if (deleted.count > 0) {
    console.log(`Removed legacy PAGE /${LEGACY_RESOURCES_SLUG}`)
  }
}

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { subdomain: MATHAPEX_SUBDOMAIN },
  })

  if (!tenant) {
    console.error(`Tenant not found: ${MATHAPEX_SUBDOMAIN}`)
    process.exit(1)
  }

  await removeLegacyResourcesPage(tenant.id)

  for (const page of RESOURCE_PAGES) {
    await upsertResourcePage(tenant.id, page)
  }

  console.log("MathApex resource pages seeded.")
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
