"use client"

import { useMemo, useState, useEffect } from "react"
import * as Accordion from "@radix-ui/react-accordion"
import { ChevronDown } from "lucide-react"
import { useI18n } from "@/lib/i18n"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { sectionSurfaceStyle } from "@/lib/section-surface-style"
import type { TenantThemeConfig } from "@/lib/tenant-theme"
import { cn } from "@/lib/utils"

type FaqItem = {
  q_ar: string
  q_en: string
  a_ar: string
  a_en: string
}

const defaultFaqs: FaqItem[] = [
  {
    q_ar: "ما هي الدورات القانونية المتاحة على المنصة؟",
    q_en: "Which legal courses are available on the platform?",
    a_ar: "نوفر مسارات متعددة في العقود، القانون التجاري، الامتثال، وحوكمة الشركات.",
    a_en: "We offer tracks in contracts, commercial law, compliance, and corporate governance.",
  },
  {
    q_ar: "من هم المحاضرون في الدورات؟",
    q_en: "Who are the instructors for these courses?",
    a_ar: "الدورات يقدمها محامون ومستشارون قانونيون بخبرة عملية في السوق.",
    a_en: "Courses are taught by practicing lawyers and legal consultants with real market experience.",
  },
  {
    q_ar: "كم مدة كل دورة؟",
    q_en: "What is the duration of each course?",
    a_ar: "مدة الدورة تختلف حسب المحتوى، وغالبا تظهر بالساعات داخل صفحة الدورة.",
    a_en: "Course duration depends on content and is shown in hours on each course page.",
  },
  {
    q_ar: "هل الدورات أونلاين بالكامل؟",
    q_en: "Are the courses delivered fully online?",
    a_ar: "نعم، جميع الدورات متاحة أونلاين ويمكن متابعتها من أي مكان.",
    a_en: "Yes, all courses are delivered online and can be accessed from anywhere.",
  },
  {
    q_ar: "هل أحصل على شهادة بعد الانتهاء؟",
    q_en: "Do I get a certificate after completion?",
    a_ar: "نعم، يتم إصدار شهادة إتمام للدورات التي تتضمن متطلبات النجاح.",
    a_en: "Yes, a completion certificate is issued for courses that meet completion requirements.",
  },
  {
    q_ar: "هل يوجد خصومات أو باقات؟",
    q_en: "Are there discounts or bundle offers?",
    a_ar: "تتوفر خصومات موسمية وباقات دورات حسب الحملات الحالية على المنصة.",
    a_en: "Seasonal discounts and bundles are available depending on current platform offers.",
  },
  {
    q_ar: "ما هي سياسة الاسترجاع؟",
    q_en: "What is the refund policy?",
    a_ar: "يمكنك مراجعة سياسة الاسترجاع من صفحة الشروط أو التواصل مع الدعم.",
    a_en: "You can review the refund policy in terms pages or contact support for details.",
  },
  {
    q_ar: "هل يمكنني التعلم من الهاتف؟",
    q_en: "Can I learn from mobile devices?",
    a_ar: "نعم، المنصة متوافقة مع الجوال والتابلت والكمبيوتر.",
    a_en: "Yes, the platform is optimized for mobile, tablet, and desktop.",
  },
  {
    q_ar: "هل هناك دعم فني أثناء الدراسة؟",
    q_en: "Is technical support available during learning?",
    a_ar: "نعم، فريق الدعم متاح للمساعدة في أي مشكلة تقنية أو استفسار.",
    a_en: "Yes, support is available for technical issues and general inquiries.",
  },
  {
    q_ar: "كيف أبدأ أول دورة؟",
    q_en: "How do I start my first course?",
    a_ar: "سجل الدخول، اختر الدورة المناسبة، ثم ابدأ التعلم مباشرة من لوحة الطالب.",
    a_en: "Sign in, choose a suitable course, and start learning directly from your student dashboard.",
  },
]

/** Money Map — محتوى ثابت + تنسيق أخضر/أبيض */
const MONEY_MAP_FAQS: FaqItem[] = [
  {
    q_ar: "لماذا الاشتراك في منصة Money Map؟",
    q_en: "Why subscribe to Money Map?",
    a_ar: `التعلّم القائم على الممارسة (Action-Based Learning)

نحن لا نقدم محاضرات نظرية؛ نحن ننقلك إلى قلب السوق. في Money Map، ستتعامل مع بيانات حقيقية، وتحلل ميزانيات شركات قائمة، وتتخذ قرارات استثمارية تحاكي الواقع العملي في البنوك والمؤسسات المالية.

مجتمع مالي تفاعلي (The Financial Community)

بانضمامك إلينا، أنت لا تشتري دورة تدريبية، بل تنضم إلى «نخبة مالية». مجتمعاتنا توفر لك التواصل المباشر مع الخبراء والزملاء، لتبادل الفرص، ومناقشة تحديثات السوق من خلال الفعاليات الخاصة بيننا.

خرائط تعليمية مخصصة (Personalized Roadmaps)

لأن طريق التعلم المالي يختلف من شخص لآخر، صممنا نظاماً ذكياً يرسم لك خريطتك الخاصة. سواء كنت مستثمراً طموحاً، أو رائد أعمال، أو محللاً يبحث عن مسار مهني، Money Map ستوجهك للخطوة التالية بدقة.

مرشد مهني خاص بك

يوفّر الاشتراك في منصة Money Map جلسة إرشاد أونلاين مخصصة، تساعدك على تحديد مسارك المهني واختيار الدورات الأنسب لك.`,
    a_en: `Action-Based Learning

We don’t just deliver lectures—we put you at the heart of the market. On Money Map you work with real data, analyze real company financials, and make investment decisions that mirror practice in banks and financial institutions.

The Financial Community

You’re not simply buying a training course—you join a financial elite. Our communities connect you directly with experts and peers to share opportunities and discuss market updates through exclusive events.

Personalized Roadmaps

Everyone’s learning path differs, so our smart system maps your personal roadmap—whether you’re an ambitious investor, entrepreneur, or analyst building a career.

Your Own Career Mentor

Your subscription includes a dedicated online mentoring session to clarify your career path and choose the right courses.`,
  },
  {
    q_ar: "ما هي الدورات الخاصة بالمنصة؟",
    q_en: "What courses does the platform offer?",
    a_ar: `تقدّم منصة Money Map مجموعة متنوعة من الدورات المتخصصة في العلوم المالية والاقتصادية، التي تلبي تطلعاتك العلمية وتُسهم في تنمية مهاراتك الفكرية والتطبيقية. تشمل هذه الدورات مجالات مثل التحليل الاقتصادي للحسابات القومية، وتحليل الميزانيات، وقراءة البيانات الاقتصادية، وتقييم الشركات، بالإضافة إلى الاستثمار في أسواق المال. نحرص على تقديم محتوى يجمع بين الفهم النظري والتطبيق العملي، بما يمكّنك من اتخاذ قرارات مالية أكثر وعيًا وكفاءة.`,
    a_en: `Money Map offers specialized courses in financial and economic sciences to grow both thinking and practice—including national accounts analysis, budgeting, reading economic data, company valuation, and capital markets investing—with a balance of theory and application for more informed decisions.`,
  },
  {
    q_ar: "من هم المدربون على المنصة؟",
    q_en: "Who are the instructors on the platform?",
    a_ar: "مدربونا خبراء في المجالات المالية والاقتصادية، يجمعون بين الخلفية الأكاديمية والخبرة العملية، لضمان تقديم محتوى يجمع بين الفهم والتطبيق.",
    a_en: "Our trainers combine academic foundations with hands-on financial and economic expertise so content stays both clear and practical.",
  },
  {
    q_ar: "هل يمكنني استرداد أموال الاشتراك إذا لم تعجبني الدورات؟",
    q_en: "Can I get a refund if I’m not satisfied with the courses?",
    a_ar: "يحق للمستخدم طلب استرداد قيمة الاشتراك وفقًا لسياسة الاسترداد، وذلك خلال 24 ساعة من الاشتراك في الباقة الشهرية، وخلال مدة لا تتجاوز 7 أيام للباقات الأخرى.",
    a_en: "Refunds follow our refund policy: within 24 hours for monthly plans, and up to 7 days for other packages.",
  },
  {
    q_ar: "كيف يمكنني متابعة الفعاليات الخاصة بالمنصة والاشتراك فيها؟",
    q_en: "How can I follow and join the platform’s exclusive events?",
    a_ar: `بمجرد إتمام الاشتراك، تصبح عضوًا في مجتمعنا، ويتم إرسال الدعوات الخاصة بك عبر البريد الإلكتروني ورقم الهاتف (واتساب) المسجّل لدينا.

يرجى العلم أن هذه الدعوات شخصية ومخصّصة لك فقط، ولا يجوز بيعها أو مشاركتها أو إهداؤها للغير.`,
    a_en: `After you subscribe, you join our community and receive invitations by email and WhatsApp to your registered number.

Invitations are personal to you only and may not be sold, shared, or gifted to others.`,
  },
  {
    q_ar: "ما مدة الدورات؟",
    q_en: "How long are the courses?",
    a_ar: "تختلف مدة كل دورة وفقًا لطبيعتها ومحتواها. ومع ذلك، عند الاشتراك في أي دورة، يُمنح المتدرب حق الوصول إلى محتوى الدورة لمدة 3 أشهر من تاريخ الاشتراك. وذلك بخلاف الاشتراكات الشهرية والربع سنوية التي قد تتيح وصولاً أو مدة مختلفة وفق شروط كل باقة.",
    a_en: "Each course length varies by content. When you enroll in a course, you typically get access to its materials for 3 months from enrollment—unless your monthly or quarterly subscription defines different access under that plan.",
  },
  {
    q_ar: "كيف يتم تحديد الاجتماع المجاني مع المرشد المهني الخاص بي؟",
    q_en: "How is my free session with my career mentor scheduled?",
    a_ar: "يتم تحديد موعد الجلسة من خلال إرسال جدول يتضمن الأيام والساعات المتاحة، لتختار الوقت الأنسب لك لعقد جلسة استشارية في المجال المالي والتخطيط.",
    a_en: "You receive a schedule with available days and times so you can pick the slot that suits you for your financial planning consultation.",
  },
  {
    q_ar: "من هو المدرب الذي سيقدّم الجلسة الاستشارية؟",
    q_en: "Who delivers the consulting session?",
    a_ar: "سيتم تخصيص مدرب محترف يتمتع بخبرة واسعة في المجالين المالي والاقتصادي لتقديم الجلسة. وفي حال عدم رضاك عن التجربة، يمكنك طلب تغيير المدرب، وسيتم تحديد موعد جديد مع مرشد آخر بما يتناسب مع احتياجاتك.",
    a_en: "A professional trainer with strong financial and economic experience will conduct the session. If you’re not satisfied, you may request a different mentor and we’ll arrange a new appointment.",
  },
]

function isMoneyMapTenant(cfg: Pick<TenantThemeConfig, "business_name" | "siteContent"> | undefined): boolean {
  if (!cfg) return false
  const bn = (cfg.business_name || "").toLowerCase()
  const sn = String(cfg.siteContent?.site_name || "").toLowerCase()
  const blob = `${bn} ${sn}`.replace(/[\s_-]/g, "")
  return (
    bn.includes("money-map") ||
    bn.includes("money map") ||
    sn.includes("money-map") ||
    sn.includes("money map") ||
    blob.includes("moneymap")
  )
}

function parseFaqJson(raw: string | undefined): FaqItem[] {
  if (!raw?.trim()) return defaultFaqs
  try {
    const parsed = JSON.parse(raw) as { items?: unknown[] } | unknown[]
    const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed?.items) ? parsed.items : [])
    const mapped = list
      .map((x) => x as Record<string, unknown>)
      .map((x) => ({
        q_ar: String(x.q_ar ?? ""),
        q_en: String(x.q_en ?? ""),
        a_ar: String(x.a_ar ?? ""),
        a_en: String(x.a_en ?? ""),
      }))
      .filter((x) => x.q_ar || x.q_en)
    return mapped.length > 0 ? mapped : defaultFaqs
  } catch {
    return defaultFaqs
  }
}

export default function HomeFaqSection({
  embeddedOnMoneyMapHome,
}: {
  /** Set when this block only mounts on Money Map home — avoids a first paint with dark/teal-mismatch styles before hostname detection runs. */
  embeddedOnMoneyMapHome?: boolean
} = {}) {
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const themeCtx = useThemeConfigOptional()
  const sc = themeCtx?.config?.siteContent

  const [moneyMapHost, setMoneyMapHost] = useState(false)
  useEffect(() => {
    setMoneyMapHost(typeof window !== "undefined" && window.location.hostname.includes("money-map"))
  }, [])

  const moneyMapUi = Boolean(embeddedOnMoneyMapHome) || isMoneyMapTenant(themeCtx?.config) || moneyMapHost

  const faqs = useMemo(() => {
    if (moneyMapUi) return MONEY_MAP_FAQS
    return parseFaqJson(sc?.faq_home_json)
  }, [moneyMapUi, sc?.faq_home_json])

  return (
    <section
      className={cn(
        "relative overflow-hidden py-16 sm:py-20",
        /* money-map-light-surface: exempt from globals.css money-map-dark .bg-white / .text-slate-* inversions */
        "bg-[var(--color-body-bg)]",
      )}
      style={moneyMapUi ? undefined : sectionSurfaceStyle(sc, "testimonials")}
    >
      {!moneyMapUi && (
        <div
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,#f8fafc_0%,#ffffff_50%,#f8fafc_100%)]"
          aria-hidden
        />
      )}
      <div className="container relative mx-auto px-4">
        <div className="mb-8">
          <h2
            className={cn(
              "text-3xl font-bold sm:text-4xl",
              moneyMapUi ? "text-white" : "text-body-theme",
            )}
          >
            {isAr ? "الأسئلة الشائعة" : "Frequently Asked Questions"}
          </h2>
          {moneyMapUi && (
            <p className="mt-2 text-sm text-slate-400">
              {isAr ? "إجابات واضحة حول الاشتراك والدورات والمجتمع والاسترداد" : "Clear answers on subscriptions, courses, community, and refunds"}
            </p>
          )}
        </div>

        <Accordion.Root type="single" collapsible className="space-y-3">
          {faqs.map((item, idx) => (
            <Accordion.Item
              key={`faq-${idx}`}
              value={`item-${idx}`}
              className={cn(
                "overflow-hidden rounded-xl border shadow-sm",
                moneyMapUi
                  ? "mm-faq-item border-slate-700/50 bg-slate-800/60 shadow-black/10"
                  : "border-white/10 bg-black/15",
              )}
            >
              <Accordion.Header>
                <Accordion.Trigger
                  className={cn(
                    "group flex w-full items-center justify-between px-4 py-4 text-start text-sm font-semibold sm:text-base",
                    moneyMapUi
                      ? "text-[#3ba392] hover:bg-white/5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-500/40"
                      : "text-slate-100 hover:bg-white/5",
                  )}
                >
                  <span className="pe-3">{isAr ? item.q_ar : item.q_en}</span>
                  <ChevronDown
                    className={cn(
                      "h-4 w-4 shrink-0 transition-transform duration-200 group-data-[state=open]:rotate-180",
                      moneyMapUi ? "text-slate-400" : "text-slate-300",
                    )}
                  />
                </Accordion.Trigger>
              </Accordion.Header>
              <Accordion.Content
                className={cn(
                  "px-4 pb-4 text-sm leading-relaxed",
                  moneyMapUi
                    ? "whitespace-pre-line border-t border-slate-700/50 bg-slate-800/40 text-slate-300"
                    : "border-t border-white/10 text-slate-300",
                )}
              >
                {isAr ? item.a_ar : item.a_en}
              </Accordion.Content>
            </Accordion.Item>
          ))}
        </Accordion.Root>
      </div>
    </section>
  )
}
