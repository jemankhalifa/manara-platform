/**
 * Seeds demo students with grades + XP for TMC Edu homepage leaderboard.
 * Safe to re-run — upserts by seed email prefix.
 */
import bcrypt from "bcryptjs"
import { PrismaClient } from "@prisma/client"
import { computeLevel } from "../src/lib/gamification-settings"
import { isTmceduTenantRecord } from "../src/lib/tmcedu"

const prisma = new PrismaClient()

const TMCEDU_SUBDOMAIN = "tmcedu-com"
const SEED_PASSWORD = "Student123!"
const EMAIL_PREFIX = "leaderboard.seed."

type SeedStudent = {
  slug: string
  name: string
  grade: number
  totalXp: number
}

const STUDENTS: SeedStudent[] = [
  { slug: "omar-hassan", name: "Omar Hassan", grade: 11, totalXp: 2480 },
  { slug: "layla-ahmed", name: "Layla Ahmed", grade: 11, totalXp: 2210 },
  { slug: "youssef-mahmoud", name: "Youssef Mahmoud", grade: 12, totalXp: 1960 },
  { slug: "nour-ali", name: "Nour Ali", grade: 12, totalXp: 1820 },
  { slug: "sara-khaled", name: "Sara Khaled", grade: 10, totalXp: 1650 },
  { slug: "adam-farid", name: "Adam Farid", grade: 9, totalXp: 1480 },
  { slug: "mariam-sami", name: "Mariam Sami", grade: 7, totalXp: 1290 },
  { slug: "ziad-nabil", name: "Ziad Nabil", grade: 5, totalXp: 980 },
  { slug: "hana-rami", name: "Hana Rami", grade: 3, totalXp: 760 },
  { slug: "khalid-youssef", name: "Khalid Youssef", grade: 1, totalXp: 540 },
  { slug: "fatima-adel", name: "Fatima Adel", grade: 8, totalXp: 1120 },
  { slug: "karim-mostafa", name: "Karim Mostafa", grade: 6, totalXp: 890 },
]

async function upsertSeedStudent(
  tenantId: string,
  student: SeedStudent,
  passwordHash: string,
) {
  const email = `${EMAIL_PREFIX}${student.slug}@tmcedu-demo.local`
  const level = computeLevel(student.totalXp)

  let user = await prisma.user.findFirst({
    where: { email, tenantId },
    select: { id: true },
  })

  if (!user) {
    user = await prisma.user.create({
      data: {
        email,
        password: passwordHash,
        name: student.name,
        role: "STUDENT",
        status: "ACTIVE",
        tenantId,
        studentProfile: {
          create: { grade: String(student.grade) },
        },
      },
      select: { id: true },
    })
  } else {
    await prisma.user.update({
      where: { id: user.id },
      data: { name: student.name, status: "ACTIVE" },
    })
    await prisma.studentProfile.upsert({
      where: { userId: user.id },
      create: { userId: user.id, grade: String(student.grade) },
      update: { grade: String(student.grade) },
    })
  }

  await prisma.userGamificationProfile.upsert({
    where: { userId_tenantId: { userId: user.id, tenantId } },
    create: {
      userId: user.id,
      tenantId,
      totalXp: student.totalXp,
      availablePoints: Math.floor(student.totalXp * 0.4),
      level,
    },
    update: {
      totalXp: student.totalXp,
      availablePoints: Math.floor(student.totalXp * 0.4),
      level,
    },
  })

  return { email, name: student.name, grade: student.grade, totalXp: student.totalXp, level }
}

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { subdomain: TMCEDU_SUBDOMAIN },
  })

  if (!tenant || !isTmceduTenantRecord(tenant)) {
    throw new Error(`Tenant ${TMCEDU_SUBDOMAIN} not found`)
  }

  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10)
  const results = []

  for (const student of STUDENTS) {
    results.push(await upsertSeedStudent(tenant.id, student, passwordHash))
  }

  console.log(`Seeded ${results.length} leaderboard students for ${tenant.name} (${TMCEDU_SUBDOMAIN})`)
  console.log("")
  console.log("Grade 11–12 (default homepage filter):")
  for (const r of results.filter((s) => s.grade >= 11)) {
    console.log(`  - ${r.name} (Grade ${r.grade}): ${r.totalXp} XP · Lv ${r.level}`)
  }
  console.log("")
  console.log("Other grades:")
  for (const r of results.filter((s) => s.grade < 11)) {
    console.log(`  - ${r.name} (Grade ${r.grade}): ${r.totalXp} XP`)
  }
  console.log("")
  console.log(`Demo login password (if needed): ${SEED_PASSWORD}`)
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
