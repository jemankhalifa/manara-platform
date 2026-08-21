/**
 * Seeds one TMC Edu student with a completed course enrollment and issued certificate.
 * Safe to re-run — upserts by seed email.
 */
import bcrypt from "bcryptjs"
import { PrismaClient } from "@prisma/client"
import { isTmceduTenantRecord } from "../src/lib/tmcedu"
import { certificatesService } from "../src/modules/certificates/certificates.service"

const prisma = new PrismaClient()

const TMCEDU_SUBDOMAIN = "tmcedu-com"
const SEED_EMAIL = "cert.demo@tmcedu-demo.local"
const SEED_PASSWORD = "CertDemo2026!"
const SEED_NAME = "Ahmed Hassan"
const SEED_GRADE = "11"

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { subdomain: TMCEDU_SUBDOMAIN },
  })

  if (!tenant || !isTmceduTenantRecord(tenant)) {
    throw new Error(`Tenant ${TMCEDU_SUBDOMAIN} not found`)
  }

  const template = await prisma.certificateTemplate.findFirst({
    where: { imageUrl: { not: null } },
    orderBy: { updatedAt: "desc" },
  })

  if (!template?.id) {
    throw new Error("No certificate template with an image found. Upload one in Admin → Certificates first.")
  }

  let course = await prisma.course.findFirst({
    where: { tenantId: tenant.id, status: "published" },
    orderBy: { updatedAt: "desc" },
  })

  if (!course) {
    throw new Error("No published course found for TMC Edu tenant.")
  }

  if (course.certificateTemplateId !== template.id) {
    course = await prisma.course.update({
      where: { id: course.id },
      data: { certificateTemplateId: template.id },
    })
  }

  const passwordHash = await bcrypt.hash(SEED_PASSWORD, 10)

  let user = await prisma.user.findFirst({
    where: { email: SEED_EMAIL, tenantId: tenant.id },
    select: { id: true },
  })

  if (!user) {
    user = await prisma.user.create({
      data: {
        email: SEED_EMAIL,
        password: passwordHash,
        name: SEED_NAME,
        role: "STUDENT",
        status: "ACTIVE",
        tenantId: tenant.id,
        studentProfile: {
          create: { grade: SEED_GRADE },
        },
      },
      select: { id: true },
    })
  } else {
    await prisma.user.update({
      where: { id: user.id },
      data: { name: SEED_NAME, password: passwordHash, status: "ACTIVE" },
    })
    await prisma.studentProfile.upsert({
      where: { userId: user.id },
      create: { userId: user.id, grade: SEED_GRADE },
      update: { grade: SEED_GRADE },
    })
  }

  await prisma.enrollment.upsert({
    where: { userId_courseId: { userId: user.id, courseId: course.id } },
    create: {
      userId: user.id,
      courseId: course.id,
      status: "COMPLETED",
      progress: 100,
      completedAt: new Date(),
    },
    update: {
      status: "COMPLETED",
      progress: 100,
      completedAt: new Date(),
    },
  })

  const certificate = await certificatesService.issue(
    user.id,
    course.id,
    95,
    template.id,
    { skipEnrollmentCheck: true },
  )

  if (!certificate) {
    throw new Error("Failed to issue certificate")
  }

  console.log("TMC Edu certificate demo student seeded successfully")
  console.log("")
  console.log("Login URL: https://tmcedu-com.e.anmka.com/login")
  console.log(`Email: ${SEED_EMAIL}`)
  console.log(`Password: ${SEED_PASSWORD}`)
  console.log("")
  console.log(`Student: ${SEED_NAME} (Grade ${SEED_GRADE})`)
  console.log(`Course: ${course.titleAr || course.title}`)
  console.log(`Certificate No: ${certificate.certificateNo}`)
  console.log(`Verify: https://tmcedu-com.e.anmka.com/verify-certificate/${certificate.certificateNo}`)
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
