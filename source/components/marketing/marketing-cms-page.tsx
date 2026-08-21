"use client"

import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { Navbar } from "@/components/navbar/navbar"
import { Footer } from "@/components/footer/footer"
import { useI18n } from "@/lib/i18n"
import { api } from "@/hooks/use-api"

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: "easeOut" } },
}

type CmsPagePayload = {
  title: string
  titleAr?: string | null
  content?: string | null
  contentAr?: string | null
}

const fallbackPolicyContent: Record<string, { title: string; titleAr: string; content: string; contentAr: string }> = {
  privacy: {
    title: "Privacy Policy",
    titleAr: "سياسة الخصوصية",
    content:
      "Last updated: July 2026\n\nPhysics Code (“we”, “us”, or “our”) operates the educational platform at physics-code.e.anmka.com. This Privacy Policy explains how we collect, use, and protect your personal information when you create an account, enroll in courses, or otherwise use our services.\n\n1. Information we collect\nWe may collect your name, email address, phone number, account credentials, payment and purchase records, learning progress, support messages, and technical data such as device type, browser, and IP address needed to operate and secure the platform.\n\n2. How we use your information\nWe use your data to create and manage accounts, deliver courses and learning materials, process payments, provide customer support, send important service notices, improve platform performance, and meet legal or regulatory obligations.\n\n3. Sharing of information\nWe do not sell your personal data. We may share limited information with trusted service providers (such as payment processors and hosting providers) who help us operate the platform, or when required by law. Instructors and platform administrators may see learning-related data needed to teach and support you.\n\n4. Cookies and similar technologies\nWe may use cookies and similar technologies to keep you signed in, remember preferences (including language), and understand how the site is used so we can improve it.\n\n5. Data security and retention\nWe take reasonable technical and organizational measures to protect your information. We retain account and purchase records for as long as needed to provide services, resolve disputes, and comply with legal requirements.\n\n6. Your choices and rights\nYou may review or update account information from your profile settings, request help correcting inaccurate data, or ask us to delete your account where applicable. You may also unsubscribe from optional marketing emails while still receiving essential service messages.\n\n7. Children’s privacy\nOur platform is intended for secondary-school students and similar learners. If you are under the age where parental consent is required in your jurisdiction, please use the platform with a parent or guardian’s guidance and consent.\n\n8. Contact\nFor privacy questions or requests, contact us at info@anmka.com or 01104192278, or use the Contact page on the platform.\n\n9. Updates to this policy\nWe may update this Privacy Policy from time to time. Continued use of the platform after changes are posted means you accept the updated policy.",
    contentAr:
      "آخر تحديث: يوليو 2026\n\nتشغّل منصة Physics Code («نحن» أو «المنصة») الموقع التعليمي على physics-code.e.anmka.com. توضح سياسة الخصوصية هذه كيف نجمع معلوماتك الشخصية ونستخدمها ونحميها عند إنشاء حساب أو التسجيل في الدورات أو استخدام خدماتنا.\n\n1. المعلومات التي نجمعها\nقد نجمع الاسم، والبريد الإلكتروني، ورقم الهاتف، وبيانات الحساب، وسجلات الدفع والشراء، وتقدّم التعلّم، ورسائل الدعم، وبيانات تقنية مثل نوع الجهاز والمتصفح وعنوان IP اللازمة لتشغيل المنصة وتأمينها.\n\n2. كيف نستخدم معلوماتك\nنستخدم بياناتك لإنشاء الحسابات وإدارتها، وتقديم الدورات والمواد التعليمية، ومعالجة المدفوعات، وتقديم الدعم، وإرسال الإشعارات المهمة، وتحسين أداء المنصة، والامتثال للمتطلبات القانونية.\n\n3. مشاركة المعلومات\nلا نبيع بياناتك الشخصية. قد نشارك معلومات محدودة مع مزوّدي خدمات موثوقين (مثل بوابات الدفع والاستضافة) الذين يساعدوننا في تشغيل المنصة، أو عند الاقتضاء بموجب القانون. قد يطّلع المعلمون ومسؤولو المنصة على بيانات التعلّم اللازمة للتعليم والدعم.\n\n4. ملفات تعريف الارتباط والتقنيات المشابهة\nقد نستخدم ملفات تعريف الارتباط وتقنيات مشابهة لإبقائك مسجلاً، وتذكّر التفضيلات (بما في ذلك اللغة)، وفهم استخدام الموقع لتحسينه.\n\n5. أمن البيانات والاحتفاظ بها\nنتخذ تدابير تقنية وتنظيمية معقولة لحماية معلوماتك. نحتفظ بسجلات الحساب والشراء طالما كان ذلك لازماً لتقديم الخدمات، وحل النزاعات، والامتثال للمتطلبات القانونية.\n\n6. خياراتك وحقوقك\nيمكنك مراجعة أو تحديث بيانات الحساب من إعدادات الملف الشخصي، وطلب تصحيح بيانات غير دقيقة، أو طلب حذف الحساب حيث ينطبق ذلك. يمكنك أيضاً إلغاء الاشتراك في الرسائل التسويقية الاختيارية مع استمرار استلام رسائل الخدمة الأساسية.\n\n7. خصوصية القُصّر\nالمنصة مخصصة لطلاب المرحلة الثانوية وما يماثلهم. إذا كنت دون السن الذي يتطلب موافقة ولي الأمر في نطاق اختصاصك، يُرجى استخدام المنصة بإرشاد وموافقة ولي الأمر.\n\n8. التواصل\nللاستفسارات أو طلبات الخصوصية، تواصل معنا عبر info@anmka.com أو 01104192278، أو من خلال صفحة تواصل معنا على المنصة.\n\n9. تحديثات هذه السياسة\nقد نحدّث سياسة الخصوصية من وقت لآخر. استمرار استخدام المنصة بعد نشر التغييرات يعني قبولك للسياسة المحدّثة.",
  },
  terms: {
    title: "Terms & Conditions",
    titleAr: "الشروط والأحكام",
    content:
      "Last updated: July 2026\n\nWelcome to Physics Code. By accessing or using our website and services, you agree to these Terms & Conditions. If you do not agree, please do not use the platform.\n\n1. About the service\nPhysics Code provides online physics learning materials, courses, and related educational features for secondary-school students and other learners.\n\n2. Accounts and eligibility\nYou must provide accurate registration information and keep your login credentials secure. You are responsible for activity under your account. Parents or guardians should supervise use by minors where required.\n\n3. Courses, access, and content\nCourse access depends on enrollment or purchase status. Learning materials, videos, quizzes, and other content are licensed for personal learning use only. You may not copy, redistribute, resell, record, or publicly share platform content without our prior written permission.\n\n4. Payments and subscriptions\nPaid courses or plans must be completed through approved payment methods. Prices and offers are shown at checkout. Unless a specific refund policy states otherwise, digital course access is generally non-transferable and subject to the enrollment rules of each product.\n\n5. Acceptable use\nYou agree not to misuse the platform, attempt unauthorized access, disrupt services, harass other users, cheat on assessments in ways that harm academic integrity, or upload harmful or unlawful content.\n\n6. Intellectual property\nAll platform branding, course materials, software, and related content remain the property of Physics Code or its licensors. Your account does not transfer ownership of those materials.\n\n7. Disclaimers\nWe strive to keep content accurate and available, but learning outcomes depend on student effort and circumstances. The platform is provided on an “as available” basis, and we do not guarantee uninterrupted access or that content will meet every individual need.\n\n8. Limitation of liability\nTo the fullest extent permitted by law, Physics Code is not liable for indirect, incidental, or consequential damages arising from use of the platform. Our total liability for any claim related to the services is limited to the amount you paid for the specific product giving rise to the claim, if any.\n\n9. Termination\nWe may suspend or terminate accounts that violate these terms or harm the platform or other users. You may stop using the service at any time.\n\n10. Changes\nWe may update these Terms & Conditions periodically. Continued use after updates are published constitutes acceptance of the revised terms.\n\n11. Contact\nQuestions about these terms: info@anmka.com | 01104192278 | Contact page on the platform.",
    contentAr:
      "آخر تحديث: يوليو 2026\n\nمرحباً بك في Physics Code. باستخدامك لموقعنا وخدماتنا فإنك توافق على هذه الشروط والأحكام. إذا لم توافق، يُرجى عدم استخدام المنصة.\n\n1. عن الخدمة\nتقدم Physics Code مواد تعليمية ودورات فيزياء عبر الإنترنت وميزات تعليمية ذات صلة لطلاب المرحلة الثانوية وغيرهم من المتعلمين.\n\n2. الحسابات والأهلية\nيجب تقديم بيانات تسجيل دقيقة والحفاظ على سرية بيانات الدخول. أنت مسؤول عن النشاط تحت حسابك. ينبغي لأولياء الأمور الإشراف على استخدام القُصّر حيث يلزم ذلك.\n\n3. الدورات والوصول والمحتوى\nيعتمد الوصول إلى الدورات على حالة الاشتراك أو الشراء. المواد التعليمية والفيديوهات والاختبارات وغيرها مرخّصة للاستخدام الشخصي للتعلّم فقط. لا يجوز نسخ المحتوى أو إعادة توزيعه أو بيعه أو تسجيله أو مشاركته علناً دون إذن كتابي مسبق منا.\n\n4. المدفوعات والاشتراكات\nيجب إتمام الدورات أو الباقات المدفوعة عبر وسائل الدفع المعتمدة. تظهر الأسعار والعروض عند إتمام الشراء. ما لم تنص سياسة استرجاع محددة على خلاف ذلك، يكون الوصول الرقمي للدورات غير قابل للتحويل عموماً ويخضع لقواعد كل منتج.\n\n5. الاستخدام المقبول\nتوافق على عدم إساءة استخدام المنصة، أو محاولة الوصول غير المصرح به، أو تعطيل الخدمات، أو مضايقة المستخدمين، أو الغش في التقييمات بما يضر بالنزاهة الأكاديمية، أو رفع محتوى ضار أو غير قانوني.\n\n6. الملكية الفكرية\nتظل جميع علامات المنصة والمواد التعليمية والبرمجيات والمحتوى ذي الصلة ملكاً لـ Physics Code أو مرخّصيها. حسابك لا ينقل ملكية هذه المواد.\n\n7. إخلاء المسؤولية\nنسعى للحفاظ على دقة المحتوى وتوفره، لكن نتائج التعلّم تعتمد على جهد الطالب وظروفه. تُقدَّم المنصة «كما هي متاحة»، ولا نضمن الوصول المتواصل أو ملاءمة المحتوى لكل احتياج فردي.\n\n8. حدود المسؤولية\nإلى أقصى حد يسمح به القانون، لا تتحمل Physics Code المسؤولية عن الأضرار غير المباشرة أو العرضية أو التبعية الناشئة عن استخدام المنصة. تقتصر مسؤوليتنا الإجمالية عن أي مطالبة متعلقة بالخدمات على المبلغ الذي دفعته للمنتج المحدد محل المطالبة، إن وُجد.\n\n9. الإنهاء\nقد نعلّق أو ننهي الحسابات التي تخالف هذه الشروط أو تضر بالمنصة أو بالمستخدمين. يمكنك التوقف عن استخدام الخدمة في أي وقت.\n\n10. التعديلات\nقد نحدّث هذه الشروط والأحكام من وقت لآخر. استمرار الاستخدام بعد نشر التحديثات يعني قبول الشروط المعدّلة.\n\n11. التواصل\nللاستفسار عن هذه الشروط: info@anmka.com | 01104192278 | أو عبر صفحة تواصل معنا على المنصة.",
  },
  "refund-policy": {
    title: "Refund Policy",
    titleAr: "سياسة الاسترجاع",
    content:
      "1. Refund requests need order ID.\n2. Request within allowed time.\n3. Keep your payment receipt copy.\n4. Contact support from account email.\n5. State clear refund reason.\n6. Duplicate requests are merged.\n7. Review starts after submission.\n8. Review may need extra proof.\n9. Ineligible items are rejected.\n10. Approved refunds return to source.\n11. Bank timing may vary.\n12. Wallet refunds may be faster.\n13. Currency conversion fees may apply.\n14. Partial refunds are possible.\n15. Chargeback first is discouraged.\n16. Abuse may limit future refunds.\n17. Legal rights remain protected.\n18. Support will share status updates.\n19. Keep ticket number for follow-up.\n20. Policy may be updated anytime.",
    contentAr:
      "1. يلزم رقم الطلب للاسترجاع.\n2. قدّم الطلب خلال المدة.\n3. احتفظ بإيصال الدفع.\n4. استخدم بريد حسابك المسجل.\n5. اذكر سبب الاسترجاع بوضوح.\n6. الطلبات المكررة يتم دمجها.\n7. تبدأ المراجعة بعد الإرسال.\n8. قد نطلب مستندات إضافية.\n9. الطلب غير المؤهل يُرفض.\n10. المعتمد يعود لنفس وسيلة الدفع.\n11. مدة البنك تختلف حسب الجهة.\n12. استرجاع المحفظة قد يكون أسرع.\n13. قد تُطبق رسوم تحويل العملة.\n14. الاسترجاع الجزئي ممكن.\n15. لا تبدأ نزاعاً قبل الدعم.\n16. إساءة الاستخدام تقيد الطلبات.\n17. الحقوق القانونية محفوظة.\n18. نرسل تحديثات حالة الطلب.\n19. احتفظ برقم التذكرة للمتابعة.\n20. يمكن تحديث السياسة لاحقاً.",
  },
  "shipping-policy": {
    title: "Shipping Policy",
    titleAr: "سياسة الشحن",
    content:
      "1. Orders process on business days.\n2. Cutoff time applies daily.\n3. Weekend processing is limited.\n4. Address must be complete.\n5. Phone number must be valid.\n6. Shipping fee shows at checkout.\n7. Delivery estimate is approximate.\n8. Remote areas may take longer.\n9. Holidays can delay delivery.\n10. Tracking is shared when available.\n11. Carrier handles final delivery.\n12. Failed attempts may be retried.\n13. Unreachable customers may be delayed.\n14. Wrong address may return parcel.\n15. Redelivery fees may apply.\n16. Damaged package must be reported.\n17. Missing items need quick notice.\n18. Digital goods ship instantly.\n19. Policy may change by region.\n20. Contact support for shipment help.",
    contentAr:
      "1. معالجة الطلبات بأيام العمل.\n2. يوجد وقت إغلاق يومي.\n3. عطلة نهاية الأسبوع محدودة.\n4. اكتب عنواناً كاملاً وصحيحاً.\n5. أدخل رقم هاتف صالحاً.\n6. رسوم الشحن تظهر بالدفع.\n7. موعد التسليم تقديري.\n8. المناطق البعيدة تتأخر غالباً.\n9. الإجازات قد تؤخر التسليم.\n10. رقم التتبع يُرسل عند التوفر.\n11. شركة الشحن تتولى التسليم.\n12. قد تتكرر محاولة التسليم.\n13. تعذر التواصل يسبب تأخيراً.\n14. العنوان الخطأ يعيد الشحنة.\n15. قد تُفرض رسوم إعادة الشحن.\n16. بلّغ فوراً عن التلف.\n17. بلّغ سريعاً عن النواقص.\n18. المنتجات الرقمية فورية عادةً.\n19. السياسة تختلف حسب المنطقة.\n20. تواصل مع الدعم للمساعدة.",
  },
}

export function MarketingCmsPage({ slug, fallbackTitle }: { slug: string; fallbackTitle: string }) {
  const { locale, dir } = useI18n()
  const [data, setData] = useState<CmsPagePayload | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    setLoading(true)
    api
      .getPublicContentPage(slug)
      .then((res) => {
        if (!active) return
        if (res.success && res.data) setData(res.data)
      })
      .catch(() => {
        // Keep fallback content visible when endpoint is unavailable.
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [slug])

  const isAr = locale === "ar"
  const fallback = fallbackPolicyContent[slug]
  const title = isAr
    ? data?.titleAr || data?.title || fallback?.titleAr || fallbackTitle
    : data?.title || fallback?.title || fallbackTitle
  const contentText = isAr
    ? data?.contentAr || data?.content || fallback?.contentAr || ""
    : data?.content || fallback?.content || ""
  const paragraphs = contentText
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean)

  return (
    <main className="min-h-screen bg-[#FAFBFC]">
      <Navbar />
      <div className="container mx-auto px-4 pb-20 pt-28 sm:px-6 lg:px-8 lg:pt-32" dir={dir}>
        <motion.div initial={false} animate="visible" variants={fadeUp} className="mx-auto max-w-3xl">
          <h1 className="mb-8 text-3xl font-extrabold tracking-tight text-[#0F172A] sm:text-4xl" suppressHydrationWarning>
            {title}
          </h1>
          <div className="space-y-5 text-base leading-relaxed text-[#475569]" suppressHydrationWarning>
            {loading && paragraphs.length === 0 && <p>{isAr ? "جارٍ تحميل الصفحة..." : "Loading page..."}</p>}
            {!loading && paragraphs.length === 0 && (
              <p>
                {isAr
                  ? "لم يتم نشر محتوى هذه الصفحة بعد. يمكن للمسؤول إعدادها من لوحة التحكم > إدارة المحتوى > الصفحات."
                  : "This page has not been published yet. Admins can manage it from Dashboard > Content Management > Pages."}
              </p>
            )}
            {paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </motion.div>
      </div>
      <Footer />
    </main>
  )
}
