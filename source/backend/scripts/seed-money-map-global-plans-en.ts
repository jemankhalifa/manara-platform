import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()
const PREFIX = "__i18n__:"

function serializeLocalized(arRaw?: string | null, enRaw?: string | null): string {
  const ar = String(arRaw || "").trim()
  const en = String(enRaw || "").trim()
  if (!en) return ar
  return `${PREFIX}${JSON.stringify({ ar: ar || en, en })}`
}

function parseRawLocalized(value?: string | null): { ar: string; en: string } {
  const raw = String(value || "").trim()
  if (!raw) return { ar: "", en: "" }
  const payload = raw.startsWith(PREFIX) ? raw.slice(PREFIX.length) : raw
  try {
    const parsed = JSON.parse(payload)
    if (parsed && typeof parsed === "object") {
      return {
        ar: String((parsed as any).ar || "").trim(),
        en: String((parsed as any).en || "").trim(),
      }
    }
  } catch {
    // legacy plain string
  }
  return { ar: raw, en: "" }
}

const NAME_BY_DURATION: Record<number, string> = {
  30: "1 Month",
  90: "3 Months",
  365: "1 Year",
}

const DESC_BY_DURATION: Record<number, string> = {
  30: [
    "Access to a selected number of curated courses",
    "One mentorship session",
    "One event invitation",
    "Easy and fast renewal",
  ].join("\n"),
  90: [
    "Access to all available courses",
    "2 mentorship sessions",
    "3 event invitations",
    "Continuous progress tracking",
    "Regular content updates",
  ].join("\n"),
  365: [
    "Full access to all courses + any newly released courses",
    "Unlimited mentorship sessions (or 6-8 sessions based on your preference)",
    "Open event invitations (or a high allocation)",
    "Priority support and guidance",
    "Continuous follow-up throughout the year",
  ].join("\n"),
}

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: {
      OR: [{ subdomain: "money-map" }, { slug: "money-map" }, { domain: { contains: "money-map" } }],
    },
    select: { id: true, subdomain: true },
  })
  if (!tenant) throw new Error("money-map tenant not found")

  const plans = await prisma.globalPlan.findMany({
    where: { tenantId: tenant.id },
    select: { id: true, name: true, description: true, durationDays: true },
  })

  for (const plan of plans) {
    const currentName = parseRawLocalized(plan.name)
    const currentDesc = parseRawLocalized(plan.description)

    const nextNameEn = currentName.en || NAME_BY_DURATION[plan.durationDays] || ""
    const nextDescEn = currentDesc.en || DESC_BY_DURATION[plan.durationDays] || ""

    const nextName = serializeLocalized(currentName.ar || plan.name, nextNameEn)
    const nextDesc = currentDesc.ar || nextDescEn
      ? serializeLocalized(currentDesc.ar || plan.description, nextDescEn)
      : null

    await prisma.globalPlan.update({
      where: { id: plan.id },
      data: {
        name: nextName,
        description: nextDesc,
      },
    })
  }

  console.log(`Seeded English global plan content for tenant: ${tenant.subdomain} (${plans.length} plans)`)
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
