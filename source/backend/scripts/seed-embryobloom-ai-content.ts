import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

const DEFAULTS: Record<string, string> = {
  dr_sera_learning_badge_en: "AI-Powered Learning Experience",
  dr_sera_learning_title_en: "AI-Powered Learning Experience",
  dr_sera_learning_intro_en:
    "At EmbryoBloom Academy, we integrate AI-inspired learning methods to enhance your clinical thinking. Through guided scenarios, interactive cases, and structured feedback, you will experience a modern and engaging approach to IVF education.",
  dr_sera_learning_meet_line_en: "Meet Dr. Sera - bloom lab",
  dr_sera_learning_content_badge_en: "Content",
  dr_sera_learning_content_en:
    "At EmbryoBloom Academy, we combine real-time expert teaching with AI-powered case exploration. While our live sessions focus on hands-on skills and direct interaction, Dr. Sera AI brings you deeper insights from real laboratory scenarios that are often difficult to capture in real life.",
  dr_sera_learning_unique_title_en: "What makes it unique?",
  dr_sera_learning_unique_points_en: `Real instructor-led training
AI-supported case analysis
Exposure to rare and complex scenarios
A complete learning journey from basics to clinical decisions`,
  dr_sera_brand_story_badge_en: "Brand Story",
  dr_sera_brand_story_teaser_en:
    "In IVF, every detail matters... and every decision can change a life. Dr. Sera AI was designed as a virtual mentor to sharpen your clinical thinking through real laboratory scenarios and deeper case analysis.",
  dr_sera_brand_story_button_en: "Read Brand Story",
  dr_sera_brand_story_body_en: `In IVF, every detail matters...
and every decision can change a life.
At EmbryoBloom Academy, we believe that learning IVF is not just about knowledge -
it is about developing the mindset of an embryologist.
That's why we created Dr. Sera AI.
Not just an artificial intelligence...
but a virtual mentor designed to think, guide, and challenge you.`,
  brand_story_page_title_en: "Dr. Sera AI - Brand Story",
  brand_story_page_subtitle_en:
    "Discover the philosophy behind Dr. Sera AI and how this virtual mentor strengthens embryology decision-making through real-case learning.",
  brand_story_page_body_en: `In IVF, every detail matters...
and every decision can change a life.
At EmbryoBloom Academy, we believe that learning IVF is not just about knowledge -
it is about developing the mindset of an embryologist.
That's why we created Dr. Sera AI.
Not just an artificial intelligence...
but a virtual mentor designed to think, guide, and challenge you.

Dr. Sera AI was inspired by real-life laboratory experiences -
the moments that are difficult to capture,
the errors that are rarely taught,
and the decisions that define success.

She doesn't just give answers.
She asks the right questions.
She doesn't just explain.
She makes you think.

Through real cases, hidden lab scenarios, and clinical challenges,
Dr. Sera AI brings you closer to the reality of IVF practice.

Because in this field...
it's not enough to know.
You need to understand.
You need to analyze.
You need to decide.`,
  brand_story_video_title_en: "Brand story video",
  brand_story_video_upload_url: "",
  brand_story_video_url: "",
  brand_story_video_poster_url: "",
  brand_story_video_empty_en:
    "Brand story video will appear here once configured by tenant admin.",
}

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: {
      OR: [
        { subdomain: "embryobloom-academy" },
        { slug: "embryobloom-academy" },
        { domain: { contains: "embryobloom" } },
      ],
    },
    select: { id: true, subdomain: true, siteContent: true },
  })

  if (!tenant) throw new Error("EmbryoBloom tenant not found")

  const current =
    tenant.siteContent && String(tenant.siteContent).trim()
      ? JSON.parse(String(tenant.siteContent))
      : {}

  let inserted = 0
  const merged = { ...current }
  for (const [key, value] of Object.entries(DEFAULTS)) {
    if (typeof merged[key] !== "string") {
      merged[key] = value
      inserted++
    }
  }

  await prisma.tenant.update({
    where: { id: tenant.id },
    data: { siteContent: JSON.stringify(merged) },
  })

  console.log(`Seed completed for tenant: ${tenant.subdomain}`)
  console.log(`Inserted missing keys: ${inserted}`)
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })

