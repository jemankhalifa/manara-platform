/**
 * Multi-tenant theme configuration.
 * Loaded from Next.js `/api/v1/tenant/config` by ThemeConfigProvider.
 */

export type TenantFeatureKey =
  | "courses"
  | "store"
  | "community"
  | "instructors"
  | "exams"
  | "certificates"
  | "assignments"
  | "live_sessions"
  | "teams_integration"
  | "messages"
  | "subscriptions"
  | "blog"
  | "recommendations"
  | "scorm"
  | "interactive_lessons"
  | "lesson_attached_quiz"
  | "live_payments"
  | "brochure"
  | "theme_toggle"
  | "course_discussions"
  | "course_instructor_profile"
  | "course_completion_exam_request"
  | "hero_upward_slider"
  | "about_cta_highlight"
  | "cta_whatsapp_link"
  | "course_age"
  | "course_level"
  | "course_details"
  | "course_learning_outcomes"
  | "course_duration"
  | "demo_class_booking"
  | "contact_map"
  | "events_workshops"
  | "contact_inquiry_forms"
  | "gamification"
  | "parent_dashboard"
  | "parent_progress"
  | "parent_attendance"
  | "parent_grades"
  | "parent_certificates"
  | "parent_payments"
  | "parent_upcoming_classes"
  | "parent_notifications"
  | "parent_whatsapp"
  | "parent_reports"
  | "parent_messages"
  | "classes"
  | "attendance"
  | "schedule"
  | "student_evaluations"
  | "performance_reports"
  | "free_preview_lessons"
  | "student_portfolio"
  | "recorded_sessions"
  | "ai_chat"
  | "manual_payment_methods"
  | "access_codes"
  | "mathapex_student_experience_v1"

export interface TenantEnabledFeatures {
  courses: boolean
  store: boolean
  community: boolean
  instructors: boolean
  exams: boolean
  certificates: boolean
  assignments: boolean
  live_sessions: boolean
  /** Microsoft Teams live-session provider (super-admin gate). Default off. */
  teams_integration?: boolean
  messages: boolean
  subscriptions: boolean
  blog: boolean
  recommendations: boolean
  /** SCORM package upload & player (SCORM 1.2 / 2004). Default off per tenant. */
  scorm?: boolean
  /** Interactive flow, flashcards, and interactive image lesson types. Default off per tenant. */
  interactive_lessons?: boolean
  /** Optional quiz (اختبار) inside video/text/pdf/live/scorm lessons. Default off per tenant. */
  lesson_attached_quiz?: boolean
  /** Goals Targets: enable Stripe / Fawaterak checkout (when platform credentials exist). */
  live_payments?: boolean
  /** Brochure downloads, lead capture, course CTAs, and admin brochure tools. Default off per tenant. */
  brochure?: boolean
  /** End-user light/dark mode toggle on public site. Default off per tenant. */
  theme_toggle?: boolean
  /** Q&A on course pages (student questions, admin replies). Default off per tenant. */
  course_discussions?: boolean
  /** Instructor bio, other courses, and email/WhatsApp contact on course pages. Default off per tenant. */
  course_instructor_profile?: boolean
  /** At 100% course progress, student can email tenant admin to request exam/certification steps. Default off. */
  course_completion_exam_request?: boolean
  /** Upward-moving image grid in the hero (hero_images_json). Default off per tenant. */
  hero_upward_slider?: boolean
  /** Custom text block beside the about section CTA (about_cta_highlight_*). Default off per tenant. */
  about_cta_highlight?: boolean
  /** Link homepage CTA button (cta_button) to WhatsApp (cta_whatsapp_number). Default off per tenant. */
  cta_whatsapp_link?: boolean
  /** Course age range + label. Default off per tenant. */
  course_age?: boolean
  /** Course level field + display. Default off per tenant. */
  course_level?: boolean
  /** Dedicated course details section. Default off per tenant. */
  course_details?: boolean
  /** Learning outcomes list on course pages. Default off per tenant. */
  course_learning_outcomes?: boolean
  /** Course duration metadata + display. Default off per tenant. */
  course_duration?: boolean
  /** Demo class slot booking module. Default off per tenant. */
  demo_class_booking?: boolean
  /** Contact page map — tenant sets location when super admin enables. Default off. */
  contact_map?: boolean
  /** Events & workshops: listings, registration, countdown. Default off per tenant. */
  events_workshops?: boolean
  /** Custom inquiry forms on contact page. Default off per tenant. */
  contact_inquiry_forms?: boolean
  /** Gamification: badges, leaderboards, challenges, rewards, achievements. Default off per tenant. */
  gamification?: boolean
  /** Parent portal master toggle. When false, parent dashboard is unavailable. */
  parent_dashboard?: boolean
  parent_progress?: boolean
  parent_attendance?: boolean
  parent_grades?: boolean
  parent_certificates?: boolean
  parent_payments?: boolean
  parent_upcoming_classes?: boolean
  parent_notifications?: boolean
  parent_whatsapp?: boolean
  parent_reports?: boolean
  parent_messages?: boolean
  /** Class management for educators. Default on per tenant. */
  classes?: boolean
  /** Attendance tracking for educators. Default on per tenant. */
  attendance?: boolean
  /** Schedule management for educators. Default on per tenant. */
  schedule?: boolean
  /** Formal student evaluations (rubrics). Default on per tenant. */
  student_evaluations?: boolean
  /** Performance reports for educators. Default on per tenant. */
  performance_reports?: boolean
  /** Free/preview lessons on course page before purchase. Default off per tenant. */
  free_preview_lessons?: boolean
  /** Student coding projects portfolio. Default off per tenant. */
  student_portfolio?: boolean
  /** Recorded sessions library in student dashboard. Default on per tenant. */
  recorded_sessions?: boolean
  /** AI chatbot widget in student dashboard. Default off per tenant. */
  ai_chat?: boolean
  /** InstaPay / Vodafone Cash / bank transfer request checkout. Default off per tenant. */
  manual_payment_methods?: boolean
  /** Passwordless login with admin-generated access codes. Default off per tenant. */
  access_codes?: boolean
  /** MathApex-only student dashboard, results, billing, and points program. Default off. */
  mathapex_student_experience_v1?: boolean
}

/** Effective course field visibility (super admin + tenant admin both enabled). */
export type CourseFieldControlKey = keyof CourseFieldControls

export interface CourseFieldControls {
  age: boolean
  level: boolean
  details: boolean
  learning_outcomes: boolean
  duration: boolean
  demo_class_booking: boolean
}

export const DEFAULT_COURSE_FIELD_CONTROLS: CourseFieldControls = {
  age: false,
  level: false,
  details: false,
  learning_outcomes: false,
  duration: false,
  demo_class_booking: false,
}

/** Per-tenant dark mode settings (stored inside theme JSON as `theme_mode`). */
export interface TenantThemeModeSettings {
  /** When true (default), dark palette is generated from light colors. */
  auto_generate_dark?: boolean
  /** First visit default before user picks a mode */
  default_mode?: "light" | "dark"
  /** Manual dark palette when auto_generate_dark is false, or partial overrides when true */
  dark?: Partial<TenantFullTheme>
}

export interface TenantFullTheme {
  primary_color: string
  secondary_color: string
  header_bg: string
  header_text: string
  footer_bg: string
  footer_text: string
  body_bg: string
  body_text: string
  accent_color: string
  button_bg: string
  button_text: string
  link_color: string
  sidebar_bg: string
  sidebar_text: string
  arabic_font: string
  english_font: string
  theme_mode?: TenantThemeModeSettings
}

export interface SocialMediaItem {
  platform: string
  url: string
}

export interface SectionConfig {
  hero: boolean
  categories: boolean
  latest_products: boolean
  partners: boolean
  services: boolean
  personal_partners: boolean
  corporate_partners: boolean
  features: boolean
  masterclasses: boolean
  faq_home: boolean
  courses: boolean
  why_embryobloom: boolean
  embryobloom_support: boolean
  dr_sera_learning_experience: boolean
  instructors: boolean
  about: boolean
  testimonials: boolean
  cta: boolean
}

export interface PageConfig {
  home: boolean
  courses: boolean
  store: boolean
  about: boolean
  contact: boolean
  community: boolean
  instructors: boolean
  blog: boolean
  recommendations: boolean
  plans: boolean
  events: boolean
}

export interface RegistrationConfig {
  student: boolean
  instructor: boolean
  teacher: boolean
  parent: boolean
}

export interface LoginConfig {
  method: "email" | "phone" | "both"
}

export interface GeneralSettings {
  multi_trainer: boolean
  show_categories_in_header: boolean
  /** When false, hide the contact/tagline strip above the main navbar. Default on. */
  navbar_top_bar_enabled?: boolean
  enabled_languages?: {
    ar?: boolean
    en?: boolean
    fr?: boolean
    tr?: boolean
  }
  default_language?: "ar" | "en" | "fr" | "tr"
  course_purchase_enabled?: boolean
  chapter_purchase_enabled?: boolean
  lesson_purchase_enabled?: boolean
  category_purchase_enabled?: boolean
  sequential_lessons_enabled?: boolean
  /** When true, show floating WhatsApp button using tenant `whatsapp` (Branding). */
  sticky_whatsapp_enabled?: boolean
  /** Speakora: when false, hide contact email in the site footer. Default visible. */
  footer_email_visible?: boolean
}

export type MarketingPageKey =
  | "home"
  | "about"
  | "contact"
  | "community"
  | "instructors"
  | "courses"
  | "store"
  | "blog"
  | "recommendations"
  | "plans"

export interface PageBuilderBlock {
  id: string
  type: string
  enabled: boolean
  data?: Record<string, unknown>
  style?: Record<string, unknown>
}

export interface PageBuilderConfig {
  version: 1
  pages: Partial<Record<MarketingPageKey, { blocks: PageBuilderBlock[] }>>
}

export interface CustomField {
  id: string
  name: string
  type: "text" | "number" | "select" | "date" | "email" | "phone" | "textarea"
  required: boolean
  options?: string[]
}

export type CourseLevelOption = {
  id: string
  slug: string
  name: string
  nameAr?: string | null
  position?: number
}

export interface TenantThemeConfig {
  logo_url: string
  primary_color: string
  business_name: string
  enabled_features: TenantEnabledFeatures
  theme: TenantFullTheme
  language: string
  socialMedia: SocialMediaItem[]
  whatsapp?: string
  address?: string
  contactPhone?: string
  contactEmail?: string
  siteContent: Record<string, string>
  communityConfig?: Record<string, any>
  pageBuilderConfig?: PageBuilderConfig
  sectionConfig: SectionConfig
  pageConfig: PageConfig
  registrationConfig: RegistrationConfig
  loginConfig: LoginConfig
  /** When access_codes is on: tenant admin can disable public self-registration. Default true. */
  registration_enabled?: boolean
  customFields: CustomField[]
  generalSettings: GeneralSettings
  course_field_controls?: CourseFieldControls
  /** Active course levels when level control is enabled. */
  course_levels?: CourseLevelOption[]
  /** Super-admin allows each course control (tenant admin can only enable if true). */
  course_controls_allowed?: Partial<Record<
    | "course_age"
    | "course_level"
    | "course_details"
    | "course_learning_outcomes"
    | "course_duration"
    | "demo_class_booking",
    boolean
  >>
  description?: string
  status?: string
  /** Hostname that resolved this config (SSR / tenant lookup). Client refresh overwrites from `window`. */
  tenantRequestHost?: string
  /** Resolved branding assets (optional; also in siteContent). */
  navbar_logo_url?: string
  footer_logo_url?: string
  favicon_url?: string
  /** Enabled inquiry forms (when contact_inquiry_forms feature is on). */
  contactInquiryForms?: import("@/lib/inquiry-forms").InquiryFormDefinition[]
}

export const DEFAULT_TENANT_FEATURES: TenantEnabledFeatures = {
  courses: true,
  store: true,
  community: true,
  instructors: true,
  exams: true,
  certificates: true,
  assignments: true,
  live_sessions: true,
  teams_integration: false,
  messages: true,
  subscriptions: false,
  blog: true,
  recommendations: true,
  scorm: false,
  interactive_lessons: false,
  lesson_attached_quiz: false,
  brochure: false,
  theme_toggle: false,
  course_discussions: false,
  course_instructor_profile: false,
  course_completion_exam_request: false,
  hero_upward_slider: false,
  about_cta_highlight: false,
  cta_whatsapp_link: false,
  course_age: false,
  course_level: false,
  course_details: false,
  course_learning_outcomes: false,
  course_duration: false,
  demo_class_booking: false,
  contact_map: false,
  events_workshops: false,
  contact_inquiry_forms: false,
  gamification: false,
  parent_dashboard: true,
  parent_progress: true,
  parent_attendance: true,
  parent_grades: true,
  parent_certificates: true,
  parent_payments: true,
  parent_upcoming_classes: true,
  parent_notifications: true,
  parent_whatsapp: true,
  parent_reports: true,
  parent_messages: true,
  classes: true,
  attendance: true,
  schedule: true,
  student_evaluations: true,
  performance_reports: true,
  free_preview_lessons: false,
  student_portfolio: false,
  recorded_sessions: true,
  ai_chat: false,
  manual_payment_methods: false,
  access_codes: false,
  mathapex_student_experience_v1: false,
}

export const DEFAULT_TENANT_FULL_THEME: TenantFullTheme = {
  primary_color: "#EB2D3C",
  secondary_color: "#1a1a2e",
  header_bg: "#ffffff",
  header_text: "#0F172A",
  footer_bg: "#1a1a2e",
  footer_text: "#ffffff",
  body_bg: "#ffffff",
  body_text: "#0F172A",
  accent_color: "#EB2D3C",
  button_bg: "#EB2D3C",
  button_text: "#ffffff",
  link_color: "#EB2D3C",
  sidebar_bg: "#1a1a2e",
  sidebar_text: "#ffffff",
  arabic_font: "Cairo",
  english_font: "Inter",
  theme_mode: {
    auto_generate_dark: true,
    default_mode: "light",
  },
}

export const DEFAULT_SITE_CONTENT: Record<string, string> = {
  hero_title: "تعلم بلا حدود",
  hero_subtitle: "اكتشف آلاف الدورات التعليمية من أفضل المدربين",
  hero_cta: "ابدأ التعلم الآن",
  about_title: "من نحن",
  about_description: "نحن منصة تعليمية رائدة نقدم أفضل المحتوى التعليمي",
  features_title: "لماذا تختارنا",
  features_subtitle: "نقدم لك أفضل تجربة تعليمية",
  courses_title: "الدورات المميزة",
  courses_subtitle: "اكتشف أحدث الدورات",
  instructors_title: "المدربون",
  instructors_subtitle: "تعلم من أفضل الخبراء",
  testimonials_title: "قالوا عنا",
  testimonials_subtitle: "ماذا يقول عملاؤنا عنا",
  services_title: "خدماتنا",
  services_subtitle: "كيف نساعدك في رحلتك التعليمية",
  services_title_en: "Our Services",
  services_subtitle_en: "How we support your learning journey",
  services_steps_json: '{"steps":[]}',
  hero_features_json: '{"cards":[]}',
  personal_partners_title: "شركاؤنا الأفراد",
  personal_partners_subtitle: "خريجون ومتدربون أكملوا مسارهم معنا",
  personal_partners_title_en: "Our Personal Partners",
  personal_partners_subtitle_en: "Graduates and trainees who completed their journey with us",
  personal_partners_grid_json: '{"partners":[]}',
  corporate_partners_title: "شركاؤنا المؤسسات",
  corporate_partners_subtitle: "مؤسسات وشركات نفخر بخدمتها",
  corporate_partners_title_en: "Our Corporate Partners",
  corporate_partners_subtitle_en: "Organizations and businesses we are proud to serve",
  corporate_partners_grid_json: '{"partners":[]}',
  cta_title: "ابدأ رحلتك التعليمية اليوم",
  cta_subtitle: "انضم إلى آلاف الطلاب واحصل على أفضل تجربة تعلم",
  cta_button: "سجل مجاناً",
  footer_description: "منصة تعليمية متكاملة",
  categories_title: "التصنيفات",
  categories_subtitle: "تصفح حسب التصنيف",
  partners_title: "شركاؤنا",
  contact_title: "تواصل معنا",
  contact_subtitle: "نحن هنا لمساعدتك",
  hero_title_en: "Learn Without Limits",
  hero_subtitle_en: "Discover thousands of courses from the best instructors",
  hero_cta_en: "Start Learning Now",
  about_title_en: "About Us",
  about_description_en: "We are a leading educational platform offering the best learning content",
  features_title_en: "Why Choose Us",
  features_subtitle_en: "We offer you the best learning experience",
  courses_title_en: "Featured Courses",
  courses_subtitle_en: "Discover the latest courses",
  instructors_title_en: "Instructors",
  instructors_subtitle_en: "Learn from the best experts",
  testimonials_title_en: "They Said About Us",
  testimonials_subtitle_en: "What our clients say about us",
  cta_title_en: "Start Your Learning Journey Today",
  cta_subtitle_en: "Join thousands of students and get the best learning experience",
  cta_button_en: "Register for Free",
  footer_description_en: "An integrated educational platform",
  categories_title_en: "Categories",
  categories_subtitle_en: "Browse by category",
  partners_title_en: "Our Partners",
  contact_title_en: "Contact Us",
  contact_subtitle_en: "We are here to help you",
  navbar_tagline: "منصة تعليمية رائدة",
  navbar_tagline_en: "Leading Educational Platform",
  navbar_logo_subtitle: "منصة تعليمية",
  navbar_logo_subtitle_en: "Educational Platform",
  navbar_logo_size: "44",
  about_page_badge: "من نحن",
  about_page_hero_title: "منصة تعليمية رائدة",
  about_page_hero_subtitle: "نقدم أفضل المحتوى التعليمي للمتعلمين",
  about_story_title: "قصتنا",
  about_story_text: "نحن منصة تعليمية رائدة تهدف إلى تقديم أفضل المحتوى التعليمي. نعمل على توفير بيئة تعليمية متكاملة تجمع بين الجودة والابتكار. نسعى لتمكين المتعلمين من تحقيق أهدافهم.",
  about_mission_title: "رسالتنا",
  about_mission_desc: "نهدف إلى تقديم تعليم عالي الجودة متاح للجميع",
  about_vision_title: "رؤيتنا",
  about_vision_desc: "أن نصبح المنصة التعليمية الرائدة في المنطقة",
  about_values_title: "قيمنا",
  about_values_desc: "الجودة والابتكار والتميز في كل ما نقدمه",
  about_goals_title: "أهدافنا",
  about_goals_desc: "توفير تعليم متميز وبأسعار معقولة للجميع",
  about_why_title: "لماذا تختارنا؟",
  about_page_badge_en: "About Us",
  about_page_hero_title_en: "Leading Educational Platform",
  about_page_hero_subtitle_en: "We offer the best educational content for learners",
  about_story_title_en: "Our Story",
  about_story_text_en: "We are a leading educational platform dedicated to providing the best learning content. We strive to create a comprehensive learning environment that combines quality and innovation. We empower learners to achieve their goals.",
  about_mission_title_en: "Our Mission",
  about_mission_desc_en: "To provide high-quality education accessible to everyone",
  about_vision_title_en: "Our Vision",
  about_vision_desc_en: "To become the leading educational platform in the region",
  about_values_title_en: "Our Values",
  about_values_desc_en: "Quality, innovation, and excellence in everything we offer",
  about_goals_title_en: "Our Goals",
  about_goals_desc_en: "To provide outstanding and affordable education for everyone",
  about_why_title_en: "Why Choose Us?",
  contact_page_title: "تواصل معنا",
  contact_page_subtitle: "نحن هنا لمساعدتك والإجابة على استفساراتك",
  contact_page_title_en: "Contact Us",
  contact_page_subtitle_en: "We are here to help and answer your questions",
  hero_badge: "منصة تعليمية متميزة",
  hero_badge_en: "Distinguished Educational Platform",
  hero_cta_primary: "ابدأ التعلم الآن",
  hero_cta_primary_en: "Start Learning Now",
  hero_cta_secondary: "تصفح الدورات",
  hero_cta_secondary_en: "Browse Courses",
  feature_1_title: "محتوى تعليمي متميز",
  feature_1_title_en: "Premium Educational Content",
  feature_1_desc: "نقدم محتوى تعليمي عالي الجودة معد بعناية من خبراء متخصصين",
  feature_1_desc_en: "We offer high-quality educational content carefully prepared by specialized experts",
  feature_2_title: "شهادات معتمدة",
  feature_2_title_en: "Certified Diplomas",
  feature_2_desc: "احصل على شهادات معتمدة عند إتمام الدورات بنجاح",
  feature_2_desc_en: "Get certified diplomas upon successful course completion",
  feature_3_title: "تدريب عملي",
  feature_3_title_en: "Practical Training",
  feature_3_desc: "دورات عملية وورش عمل تطبيقية بقيادة خبراء متخصصين",
  feature_3_desc_en: "Practical courses and hands-on workshops led by specialized experts",
  feature_4_title: "دعم على مدار الساعة",
  feature_4_title_en: "24/7 Support",
  feature_4_desc: "فريق الدعم متاح على مدار الساعة للمساعدة في استفساراتك",
  feature_4_desc_en: "Our support team is available 24/7 to help with your inquiries",
  feature_5_title: "أسعار مناسبة",
  feature_5_title_en: "Affordable Prices",
  feature_5_desc: "نقدم أفضل قيمة بأسعار تنافسية دون المساومة على الجودة",
  feature_5_desc_en: "We offer the best value at competitive prices without compromising quality",
  feature_6_title: "مجتمع تعليمي",
  feature_6_title_en: "Learning Community",
  feature_6_desc: "انضم لمجتمع من المتعلمين وتبادل الخبرات والمعرفة",
  feature_6_desc_en: "Join a community of learners and share experiences and knowledge",
  cta_badge: "منصتك التعليمية",
  cta_badge_en: "Your Educational Platform",
  newsletter_title: "ابق على اطلاع",
  newsletter_title_en: "Stay Updated",
  newsletter_subtitle: "اشترك لتحصل على أحدث الدورات والعروض الحصرية",
  newsletter_subtitle_en: "Subscribe for the latest courses and exclusive offers",
  copyright_text: "جميع الحقوق محفوظة",
  copyright_text_en: "All rights reserved",
  categories_section_label: "مسارات التعلم",
  categories_section_label_en: "Learning tracks",
  categories_view_all: "عرض الكل",
  categories_view_all_en: "View all",
  categories_card_cta: "استكشف المسار",
  categories_card_cta_en: "Explore track",
  partners_section_headline: "شركاء وبرامج نفتخر بها",
  partners_section_headline_en: "Partners & programmes we highlight",
  partners_section_body: "جهات ومسارات تدعم رحلتك التعليمية في تخصصك.",
  partners_section_body_en: "Organisations and paths that support your learning in your field.",
  why_embryobloom_badge_en: "Why EmbryoBloom",
  why_embryobloom_title_en: "Why EmbryoBloom Academy?",
  why_embryobloom_subtitle_en: "Not just courses - a complete transformation into a confident IVF professional.",
  why_embryobloom_gains_title_en: "What You Will Gain",
  why_embryobloom_audience_title_en: "Who Is This Program For?",
  why_embryobloom_trust_title_en: "Why Students Choose Us",
  why_embryobloom_cta_title_en: "Start Your Journey Into IVF Today",
  why_embryobloom_cta_button_en: "Enroll Now",
  why_embryobloom_cta_note_en: "Limited seats to ensure quality training experience",
  embryobloom_support_hero_title_en: "Shaping the future of IVF professionals",
  embryobloom_support_hero_subtitle_en: "At EmbryoBloom, we believe that the highest level of clinical precision must be balanced with profound empathy. Our curriculum is designed by world-renowned embryologists to bridge the gap between theoretical excellence and hands-on mastery.",
  embryobloom_support_stat_1_label_en: "Success Rate",
  embryobloom_support_stat_2_label_en: "Graduates",
  embryobloom_support_section_title_en: "Premium Support & Consultation",
  embryobloom_support_section_subtitle_en: "Expert guidance at every step of your clinical practice.",
  embryobloom_support_ai_badge_en: "AI Powered",
  embryobloom_support_ai_title_en: "Consult with DR Sera",
  embryobloom_support_ai_desc_en: "Our proprietary AI assistant, trained on decades of IVF success data, providing real-time guidance for complex cases.",
  embryobloom_support_ai_button_en: "CONNECT TO SERA",
  embryobloom_support_whatsapp_badge_en: "Direct Access",
  embryobloom_support_whatsapp_title_en: "WhatsApp Support",
  embryobloom_support_whatsapp_desc_en: "Direct line to our faculty for urgent clinical inquiries. When precision can't wait, our experts are just a message away.",
  embryobloom_support_whatsapp_button_en: "START CHATTING",
  embryobloom_support_whatsapp_number: "",
  dr_sera_learning_badge_en: "AI-Powered Learning Experience",
  dr_sera_learning_title_en: "AI-Powered Learning Experience",
  dr_sera_learning_intro_en: "At EmbryoBloom Academy, we integrate AI-inspired learning methods to enhance your clinical thinking. Through guided scenarios, interactive cases, and structured feedback, you will experience a modern and engaging approach to IVF education.",
  dr_sera_learning_meet_line_en: "Meet Dr. Sera - bloom lab",
  // dr_sera_learning_content_badge_en: "Content",
  dr_sera_learning_content_en: "At EmbryoBloom Academy, we combine real-time expert teaching with AI-powered case exploration. While our live sessions focus on hands-on skills and direct interaction, Dr. Sera AI brings you deeper insights from real laboratory scenarios that are often difficult to capture in real life.",
  dr_sera_learning_unique_title_en: "What makes it unique?",
  dr_sera_learning_unique_points_en: `Real instructor-led training
AI-supported case analysis
Exposure to rare and complex scenarios
A complete learning journey from basics to clinical decisions`,
  dr_sera_brand_story_badge_en: "Brand Story",
  dr_sera_brand_story_teaser_en: "In IVF, every detail matters... and every decision can change a life. Dr. Sera AI was designed as a virtual mentor to sharpen your clinical thinking through real laboratory scenarios and deeper case analysis.",
  dr_sera_brand_story_button_en: "Read Brand Story",
  dr_sera_brand_story_body_en: `In IVF, every detail matters...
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
You need to decide.

Dr. Sera AI is where your journey begins...
and where real thinking starts.

Some mistakes... are never shown.
And some decisions... change everything.
This is why we created Dr. Sera AI.
Not just to teach you IVF...
But to train you to think like an embryologist.`,
  brand_story_page_title_en: "Dr. Sera AI - Brand Story",
  brand_story_page_subtitle_en: "Discover the philosophy behind Dr. Sera AI and how this virtual mentor strengthens embryology decision-making through real-case learning.",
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
  brand_story_video_empty_en: "Brand story video will appear here once configured by tenant admin.",
  categories_grid_json: '{"groups":[]}',
  partners_grid_json: '{"partners":[]}',
  hero_images_json: "[]",
  /** When "false", hides the gradient feature card shown beside hero text when no hero image is set. */
  hero_show_default_card: "true",
  faq_home_json: JSON.stringify({
    items: [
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
    ],
  }),
}

export const DEFAULT_SECTION_CONFIG: SectionConfig = {
  hero: true,
  categories: true,
  latest_products: true,
  partners: true,
  services: true,
  personal_partners: true,
  corporate_partners: true,
  features: true,
  masterclasses: true,
  faq_home: true,
  courses: true,
  why_embryobloom: false,
  embryobloom_support: false,
  dr_sera_learning_experience: false,
  instructors: true,
  about: true,
  testimonials: true,
  cta: true,
}

export const DEFAULT_PAGE_CONFIG: PageConfig = {
  home: true,
  courses: true,
  store: true,
  about: true,
  contact: true,
  community: true,
  instructors: true,
  blog: true,
  recommendations: true,
  plans: false,
  events: false,
}

const GOALS_TARGETS_FEATURE_DEFAULTS: Partial<TenantEnabledFeatures> = {
  courses: true,
  store: false,
  community: false,
  instructors: false,
  exams: false,
  certificates: false,
  assignments: false,
  live_sessions: false,
  blog: true,
  recommendations: true,
  subscriptions: true,
  messages: true,
  live_payments: true,
}

const GOALS_TARGETS_PAGE_DEFAULTS: Partial<PageConfig> = {
  courses: true,
  store: false,
  about: false,
  contact: false,
  community: false,
  instructors: false,
  blog: true,
  recommendations: true,
  plans: true,
}

function applyBooleanDefaults<T extends Record<string, boolean | undefined>>(
  controls: T | undefined,
  defaults: Record<string, boolean>,
): T {
  const next = { ...(controls || {}) } as T
  Object.entries(defaults).forEach(([key, value]) => {
    if (next[key] === undefined) {
      next[key as keyof T] = value as T[keyof T]
    }
  })
  return next
}

export function applyGoalsTargetsControlDefaults(
  features?: Partial<TenantEnabledFeatures> | Record<string, boolean | undefined>,
  pages?: Partial<PageConfig> | Record<string, boolean | undefined>,
): {
  features: Partial<TenantEnabledFeatures> | Record<string, boolean | undefined>
  pages: Partial<PageConfig> | Record<string, boolean | undefined>
} {
  return {
    features: applyBooleanDefaults(features, GOALS_TARGETS_FEATURE_DEFAULTS),
    pages: applyBooleanDefaults(pages, GOALS_TARGETS_PAGE_DEFAULTS),
  }
}

/** Whether a tenant route is enabled (super-admin Pages toggles). Hidden when explicitly `false`. */
export function isTenantPageEnabled(
  pageConfig: Partial<PageConfig> | Record<string, boolean | undefined> | undefined,
  key: keyof PageConfig,
): boolean {
  const merged = { ...DEFAULT_PAGE_CONFIG, ...(pageConfig || {}) }
  return merged[key] !== false
}

/**
 * Public browse destination when `/courses` listing is disabled — category hub instead.
 */
export function getCoursesBrowseHref(
  pageConfig: Partial<PageConfig> | Record<string, boolean | undefined> | undefined,
): "/courses" | "/categories" {
  return isTenantPageEnabled(pageConfig, "courses") ? "/courses" : "/categories"
}

export const DEFAULT_REGISTRATION_CONFIG: RegistrationConfig = {
  student: true,
  instructor: true,
  teacher: true,
  parent: true,
}

/** Tenant registration flags from super-admin; disabled roles are hidden on `/register`. */
export function normalizeRegistrationConfig(
  raw?: Partial<RegistrationConfig> | null,
): RegistrationConfig {
  const base = { ...DEFAULT_REGISTRATION_CONFIG }
  if (!raw) return base
  return {
    student: raw.student !== false,
    instructor: raw.instructor !== false,
    teacher: raw.teacher !== false,
    parent: raw.parent !== false,
  }
}

export const DEFAULT_LOGIN_CONFIG: LoginConfig = {
  method: "both",
}

export const DEFAULT_GENERAL_SETTINGS: GeneralSettings = {
  multi_trainer: true,
  show_categories_in_header: true,
  navbar_top_bar_enabled: true,
  enabled_languages: { ar: true, en: true, fr: false, tr: false },
  default_language: "ar",
  sticky_whatsapp_enabled: false,
}

export const DEFAULT_PAGE_BUILDER_CONFIG: PageBuilderConfig = {
  version: 1,
  pages: {},
}

export const DEFAULT_TENANT_THEME: TenantThemeConfig = {
  logo_url: "/medex-logo.png",
  primary_color: "#EB2D3C",
  business_name: "Medex",
  enabled_features: { ...DEFAULT_TENANT_FEATURES },
  theme: { ...DEFAULT_TENANT_FULL_THEME },
  language: "ar",
  socialMedia: [],
  siteContent: { ...DEFAULT_SITE_CONTENT },
  communityConfig: {
    version: 1,
    theme: {
      pageBackground: "#f9fafb",
      containerMaxWidth: "max-w-2xl",
      cardRadius: "1rem",
      accentColor: "#EB2D3C",
    },
    blocks: [
      { id: "hero", type: "hero", enabled: true },
      { id: "stats", type: "stats", enabled: true },
      { id: "composer", type: "composer", enabled: true },
      { id: "feed", type: "feed", enabled: true },
    ],
  },
  pageBuilderConfig: { ...DEFAULT_PAGE_BUILDER_CONFIG },
  sectionConfig: { ...DEFAULT_SECTION_CONFIG },
  pageConfig: { ...DEFAULT_PAGE_CONFIG },
  registrationConfig: { ...DEFAULT_REGISTRATION_CONFIG },
  loginConfig: { ...DEFAULT_LOGIN_CONFIG },
  customFields: [],
  generalSettings: { ...DEFAULT_GENERAL_SETTINGS },
  course_field_controls: { ...DEFAULT_COURSE_FIELD_CONTROLS },
  course_levels: [],
}
