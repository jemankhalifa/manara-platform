/**
 * Seeds TMC Edu (tmcedu-com) Terms & Conditions and Privacy Policy CMS pages.
 * Does not modify any other tenant.
 */
import { PrismaClient } from "@prisma/client"
import { isTmceduTenantRecord } from "../src/lib/tmcedu"

const prisma = new PrismaClient()

const TMCEDU_SUBDOMAIN = "tmcedu-com"

const LEGAL_PAGES = [
  {
    slug: "terms-and-conditions",
    title: "Terms & Conditions",
    titleAr: "الشروط والأحكام",
    content: `<h2>Terms &amp; Conditions</h2>
<p>Welcome to TMC Edu. By accessing or using our website, programs, and services, you agree to these Terms &amp; Conditions.</p>
<h3>Use of Services</h3>
<p>Our educational programs are intended for students and parents who register through official channels. You agree to provide accurate information and to use the platform responsibly.</p>
<h3>Enrollment &amp; Payments</h3>
<p>Course enrollment, packages, and payment terms are confirmed at registration. Refund and cancellation policies are communicated during enrollment and may vary by program.</p>
<h3>Intellectual Property</h3>
<p>All course materials, branding, and platform content remain the property of TMC Edu unless otherwise stated. Unauthorized copying or redistribution is prohibited.</p>
<h3>Limitation of Liability</h3>
<p>TMC Edu provides educational services on a best-effort basis and is not liable for indirect damages arising from use of the platform, except where required by applicable law.</p>
<h3>Contact</h3>
<p>For questions about these terms, contact us at <a href="mailto:support@tmc.com">support@tmc.com</a>.</p>`,
    contentAr: `<h2>الشروط والأحكام</h2>
<p>مرحبًا بكم في TMC Edu. باستخدامك لموقعنا أو برامجنا أو خدماتنا، فإنك توافق على هذه الشروط والأحكام.</p>
<h3>استخدام الخدمات</h3>
<p>برامجنا التعليمية مخصصة للطلاب وأولياء الأمور المسجلين عبر القنوات الرسمية. يجب تقديم معلومات صحيحة واستخدام المنصة بمسؤولية.</p>
<h3>التسجيل والمدفوعات</h3>
<p>يتم تأكيد التسجيل في الدورات والباقات وشروط الدفع عند التسجيل. تُبلَّغ سياسات الاسترداد والإلغاء أثناء التسجيل وقد تختلف حسب البرنامج.</p>
<h3>الملكية الفكرية</h3>
<p>تبقى جميع المواد التعليمية والعلامة التجارية ومحتوى المنصة ملكًا لـ TMC Edu ما لم يُذكر خلاف ذلك. يُحظر النسخ أو إعادة التوزيع دون إذن.</p>
<h3>حدود المسؤولية</h3>
<p>تقدم TMC Edu خدماتها التعليمية بأفضل جهد ممكن، ولا تتحمل مسؤولية الأضرار غير المباشرة الناتجة عن استخدام المنصة إلا حيث يقتضي القانون ذلك.</p>
<h3>التواصل</h3>
<p>للاستفسار عن هذه الشروط، تواصل معنا عبر <a href="mailto:support@tmc.com">support@tmc.com</a>.</p>`,
  },
  {
    slug: "privacy-policy",
    title: "Privacy Policy",
    titleAr: "سياسة الخصوصية",
    content: `<h2>Privacy Policy</h2>
<p>TMC Edu respects your privacy. This policy explains how we collect, use, and protect personal information when you use our website and educational services.</p>
<h3>Information We Collect</h3>
<p>We may collect names, contact details, student information, payment records, and usage data needed to deliver our programs and support families.</p>
<h3>How We Use Information</h3>
<p>We use personal data to manage enrollments, communicate about classes, improve our services, process payments, and comply with legal obligations.</p>
<h3>Data Sharing</h3>
<p>We do not sell personal information. We may share data with trusted service providers who help us operate the platform, subject to appropriate safeguards.</p>
<h3>Security &amp; Retention</h3>
<p>We apply reasonable technical and organizational measures to protect your data and retain it only as long as needed for educational and legal purposes.</p>
<h3>Your Rights</h3>
<p>You may request access, correction, or deletion of your personal information where applicable by contacting <a href="mailto:support@tmc.com">support@tmc.com</a>.</p>`,
    contentAr: `<h2>سياسة الخصوصية</h2>
<p>تحترم TMC Edu خصوصيتك. توضح هذه السياسة كيفية جمع معلوماتك الشخصية واستخدامها وحمايتها عند استخدام موقعنا وخدماتنا التعليمية.</p>
<h3>المعلومات التي نجمعها</h3>
<p>قد نجمع الأسماء وبيانات التواصل ومعلومات الطلاب وسجلات الدفع وبيانات الاستخدام اللازمة لتقديم البرامج ودعم الأسر.</p>
<h3>كيفية استخدام المعلومات</h3>
<p>نستخدم البيانات لإدارة التسجيل والتواصل بشأن الحصص وتحسين الخدمات ومعالجة المدفوعات والامتثال للمتطلبات القانونية.</p>
<h3>مشاركة البيانات</h3>
<p>لا نبيع المعلومات الشخصية. قد نشارك البيانات مع مزودي خدمات موثوقين يساعدوننا في تشغيل المنصة وفق ضمانات مناسبة.</p>
<h3>الأمان والاحتفاظ</h3>
<p>نطبق إجراءات تقنية وتنظيمية معقولة لحماية بياناتك ونحتفظ بها فقط للمدة اللازمة للأغراض التعليمية والقانونية.</p>
<h3>حقوقك</h3>
<p>يمكنك طلب الوصول إلى معلوماتك أو تصحيحها أو حذفها حيث ينطبق ذلك عبر التواصل على <a href="mailto:support@tmc.com">support@tmc.com</a>.</p>`,
  },
] as const

async function upsertLegalPage(
  tenantId: string,
  page: (typeof LEGAL_PAGES)[number],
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
        showInNavbar: false,
      },
    })
    console.log(`Updated PAGE /${page.slug}`)
  } else {
    await prisma.content.create({ data })
    console.log(`Created PAGE /${page.slug}`)
  }
}

async function main() {
  const tenant = await prisma.tenant.findFirst({
    where: { subdomain: TMCEDU_SUBDOMAIN },
  })

  if (!tenant || !isTmceduTenantRecord(tenant)) {
    throw new Error(`Tenant ${TMCEDU_SUBDOMAIN} not found`)
  }

  for (const page of LEGAL_PAGES) {
    await upsertLegalPage(tenant.id, page)
  }

  console.log(`Seeded legal pages for ${tenant.name} (${TMCEDU_SUBDOMAIN})`)
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
