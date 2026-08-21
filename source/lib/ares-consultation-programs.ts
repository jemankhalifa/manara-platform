export type ConsultationProgramId = "discovery" | "expert" | "strategic" | "executive"

export type ConsultationProgram = {
  id: ConsultationProgramId
  number: string
  titleEn: string
  titleAr: string
  subtitleEn: string
  subtitleAr: string
  descriptionEn: string
  descriptionAr: string
  includesEn: string[]
  includesAr: string[]
  idealForEn?: string[]
  idealForAr?: string[]
  investmentEn: string
  investmentAr: string
  featured?: boolean
  complimentary?: boolean
}

export const ARES_CONSULTATION_PROGRAMS: ConsultationProgram[] = [
  {
    id: "discovery",
    number: "01",
    titleEn: "Discovery Session",
    titleAr: "جلسة التعارف",
    subtitleEn: "Complimentary Consultation",
    subtitleAr: "استشارة مجانية",
    descriptionEn:
      "A free introductory session designed to understand your business needs and identify the most suitable ISO standards and improvement opportunities.",
    descriptionAr:
      "جلسة تعريفية مجانية لفهم احتياجات عملك وتحديد أنسب معايير ISO وفرص التحسين المناسبة لمنظمتك.",
    includesEn: [
      "20-Minute Online Meeting",
      "Initial Business Assessment",
      "Identification of Applicable ISO Standards",
      "Discussion of Current Challenges",
      "Preliminary Consultation Roadmap",
      "Q&A Session",
    ],
    includesAr: [
      "اجتماع أونلاين لمدة 20 دقيقة",
      "تقييم أولي للأعمال",
      "تحديد معايير ISO المناسبة",
      "مناقشة التحديات الحالية",
      "خارطة طريق استشارية أولية",
      "جلسة أسئلة وأجوبة",
    ],
    investmentEn: "Complimentary",
    investmentAr: "مجاناً",
    complimentary: true,
  },
  {
    id: "expert",
    number: "02",
    titleEn: "Expert Consultation",
    titleAr: "استشارة الخبراء",
    subtitleEn: "Executive ISO Consultation",
    subtitleAr: "استشارة ISO تنفيذية",
    descriptionEn:
      "A professional one-on-one consultation focused on solving operational, compliance, or management system challenges.",
    descriptionAr:
      "استشارة فردية احترافية تركز على حل التحديات التشغيلية والامتثال وأنظمة الإدارة.",
    includesEn: [
      "60-Minute Online Consultation",
      "Review of Existing Systems or Documents",
      "Professional Recommendations & Action Points",
      "Guidance for Certification Readiness",
      "Post-Session Summary Report",
    ],
    includesAr: [
      "استشارة أونلاين لمدة 60 دقيقة",
      "مراجعة الأنظمة أو الوثائق الحالية",
      "توصيات عملية ونقاط تنفيذ",
      "إرشاد للاستعداد للاعتماد",
      "تقرير ملخص بعد الجلسة",
    ],
    idealForEn: [
      "ISO Preparation",
      "Internal Audit Issues",
      "Corrective Actions",
      "Process Improvement",
      "Compliance Consultation",
    ],
    idealForAr: [
      "الاستعداد لـ ISO",
      "قضايا التدقيق الداخلي",
      "الإجراءات التصحيحية",
      "تحسين العمليات",
      "استشارات الامتثال",
    ],
    investmentEn: "99 USD",
    investmentAr: "99 دولار أمريكي",
  },
  {
    id: "strategic",
    number: "03",
    titleEn: "Strategic Advisory",
    titleAr: "الاستشارة الاستراتيجية",
    subtitleEn: "Advanced ISO Consultation Program",
    subtitleAr: "برنامج استشارة ISO متقدم",
    descriptionEn:
      "An in-depth strategic consultation program tailored for organizations seeking system enhancement and international certification readiness.",
    descriptionAr:
      "برنامج استشاري استراتيجي متعمق للمنظمات الساعية لتعزيز الأنظمة والاستعداد للاعتماد الدولي.",
    includesEn: [
      "90-Minute Strategic Session",
      "Comprehensive System Evaluation",
      "Documentation & Process Review",
      "Gap Analysis & Improvement Opportunities",
      "Executive Action Plan",
      "7 Days Follow-Up Support",
    ],
    includesAr: [
      "جلسة استراتيجية لمدة 90 دقيقة",
      "تقييم شامل للنظام",
      "مراجعة الوثائق والعمليات",
      "تحليل الفجوات وفرص التحسين",
      "خطة عمل تنفيذية",
      "دعم متابعة لمدة 7 أيام",
    ],
    idealForEn: [
      "Manufacturing Facilities",
      "Service Providers",
      "Educational Institutions",
      "Food & Medical Sectors",
      "Organizations Seeking ISO Certification",
    ],
    idealForAr: [
      "المنشآت الصناعية",
      "مقدمو الخدمات",
      "المؤسسات التعليمية",
      "قطاعات الغذاء والطب",
      "منظمات تسعى لاعتماد ISO",
    ],
    investmentEn: "299 USD",
    investmentAr: "299 دولار أمريكي",
    featured: true,
  },
  {
    id: "executive",
    number: "04",
    titleEn: "Executive Partnership",
    titleAr: "الشراكة التنفيذية",
    subtitleEn: "Monthly Executive Advisory Support",
    subtitleAr: "دعم استشاري تنفيذي شهري",
    descriptionEn:
      "A premium ongoing consultation service designed for organizations requiring continuous expert guidance and operational support.",
    descriptionAr:
      "خدمة استشارية مستمرة متميزة للمنظمات التي تحتاج إرشاداً خبيراً ودعماً تشغيلياً مستمراً.",
    includesEn: [
      "4 Monthly Consultation Sessions",
      "Priority Scheduling & Support",
      "Continuous System Review",
      "WhatsApp & Email Support",
      "Performance & Compliance Follow-Up",
      "Executive-Level Consultation",
      "Improvement & Development Recommendations",
    ],
    includesAr: [
      "4 جلسات استشارية شهرية",
      "جدولة ودعم بأولوية",
      "مراجعة مستمرة للنظام",
      "دعم عبر واتساب والبريد",
      "متابعة الأداء والامتثال",
      "استشارة على المستوى التنفيذي",
      "توصيات التحسين والتطوير",
    ],
    idealForEn: [
      "Large Organizations",
      "Multi-Branch Companies",
      "Factories & Industrial Operations",
      "Businesses Requiring Ongoing ISO Support",
    ],
    idealForAr: [
      "المنظمات الكبرى",
      "الشركات متعددة الفروع",
      "المصانع والعمليات الصناعية",
      "أعمال تحتاج دعم ISO مستمر",
    ],
    investmentEn: "Starting From 1200 USD / Month",
    investmentAr: "يبدأ من 1200 دولار / شهرياً",
  },
]

export const ARES_WHY_CHOOSE_US = {
  titleEn: "Why Choose Us?",
  titleAr: "لماذا تختارنا؟",
  subtitleEn: "Professional ISO Consultation Services",
  subtitleAr: "خدمات استشارية ISO احترافية",
  itemsEn: [
    "International Management System Expertise",
    "Practical & Results-Driven Solutions",
    "Flexible Online Consultation Scheduling",
    "Confidential & Professional Communication",
    "Specialized Support Across Multiple Industries",
  ],
  itemsAr: [
    "خبرة في أنظمة الإدارة الدولية",
    "حلول عملية قائمة على النتائج",
    "مواعيد استشارة أونلاين مرنة",
    "تواصل سري ومهني",
    "دعم متخصص عبر قطاعات متعددة",
  ],
}

export const ARES_EXPERTISE_AREAS = {
  titleEn: "Areas of Expertise",
  titleAr: "مجالات الخبرة",
  itemsEn: [
    "ISO Management Systems",
    "Quality Management",
    "Occupational Health & Safety",
    "Environmental Management",
    "Food Safety Management",
    "Information Security",
    "Business Continuity",
    "Internal Auditing",
    "Risk Management",
    "Process Development & Improvement",
  ],
  itemsAr: [
    "أنظمة إدارة ISO",
    "إدارة الجودة",
    "الصحة والسلامة المهنية",
    "الإدارة البيئية",
    "سلامة الغذاء",
    "أمن المعلومات",
    "استمرارية الأعمال",
    "التدقيق الداخلي",
    "إدارة المخاطر",
    "تطوير وتحسين العمليات",
  ],
}

export function programById(id: string): ConsultationProgram | undefined {
  return ARES_CONSULTATION_PROGRAMS.find((p) => p.id === id)
}

export const CONSULTATION_PROGRAM_TAG = "__consultation_program__:"

export function parseConsultationProgramIdFromDescription(
  raw?: string | null
): ConsultationProgramId | null {
  const text = String(raw || "")
  const match = text.match(/__consultation_program__:(discovery|expert|strategic|executive)/)
  return match ? (match[1] as ConsultationProgramId) : null
}

/** Remove internal tag from plan descriptions shown in the UI */
export function stripConsultationProgramTag(raw: string): string {
  return raw.replace(/__consultation_program__:\w+\s*/g, "").trim()
}

/** Display order for consultation program cards */
export const CONSULTATION_PROGRAM_ORDER: ConsultationProgramId[] = [
  "discovery",
  "expert",
  "strategic",
  "executive",
]
