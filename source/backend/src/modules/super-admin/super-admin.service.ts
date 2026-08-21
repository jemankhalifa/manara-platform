import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import dns from 'dns';
import { promisify, inspect } from 'util';
import { execFile } from 'child_process';
import prisma from '../../config/database';
import { resetDefaultTenantCache } from '../../middleware/tenant';
import {
  getTenantPurchasePolicy as loadTenantPurchasePolicy,
  updateTenantPurchasePolicy as saveTenantPurchasePolicy,
  type PlatformPurchasePolicy,
} from '../../lib/platform-purchase-policy';
import {
  getTenantSessionSecurity as loadTenantSessionSecurity,
  updateTenantSessionSecurity as saveTenantSessionSecurity,
  type PlatformSessionSecurity,
} from '../../lib/platform-session-security';
import { resolvePageConfigForTenant, resolveSectionConfigForTenant } from '../../lib/tenant-layout-defaults';
import {
  upsertTenantBrandingContactEmail,
  upsertTenantBrandingContactPhone,
} from '../../lib/tenant-branding-contact';
import { sanitizeApiKey } from '../../lib/sanitize-api-key';
import { scheduleTenantSubdomainSslRenewal } from '../../lib/tenant-subdomain-ssl';

const execFileAsync = promisify(execFile);

const resolveCname = promisify(dns.resolveCname);
const resolve4 = promisify(dns.resolve4);
const resolveTxt = promisify(dns.resolveTxt);

const SALT_ROUNDS = 10;
const BASE_DOMAIN = process.env.BASE_DOMAIN || 'e.anmka.com';
const BASE_PROTOCOL = process.env.BASE_PROTOCOL || 'http';
const FAWATERAK_PAYMENT_SETTING_KEYS = [
  'fawaterak_enabled',
  'fawaterak_api_key',
  'fawaterak_secret_key',
  'fawaterak_merchant_code',
] as const;

/** Public navbar and /store also read `store_enabled` from platform settings. */
async function syncTenantStoreEnabled(
  tenantId: string,
  features: Record<string, boolean | undefined>,
) {
  const enabled = features.store === true;
  await prisma.platformSetting.upsert({
    where: {
      key_tenantId: {
        key: 'store_enabled',
        tenantId,
      },
    },
    update: {
      value: String(enabled),
      group: 'features',
    },
    create: {
      key: 'store_enabled',
      value: String(enabled),
      group: 'features',
      tenantId,
    },
  });
}

export interface CreateTenantInput {
  name: string;
  subdomain: string;
  domain?: string;
  logo?: string;
  contactEmail?: string;
  contactPhone?: string;
  plan?: string;
  maxUsers?: number;
  theme?: Record<string, any>;
  features?: Record<string, boolean>;
  adminEmail: string;
  adminPassword: string;
  adminName: string;
  description?: string;
  language?: string;
  socialMedia?: { platform: string; url: string }[];
  whatsapp?: string;
  address?: string;
  sectionConfig?: Record<string, boolean>;
  pageConfig?: Record<string, boolean>;
  registrationConfig?: Record<string, any>;
  loginConfig?: Record<string, any>;
  customFields?: any[];
  generalSettings?: Record<string, any>;
  communityConfig?: Record<string, any>;
  pageBuilderConfig?: Record<string, any>;
  /** Flat strings (legacy) or nested { name, children? } */
  categories?: unknown;
}

export interface CategoryInputNode {
  name: string;
  children?: CategoryInputNode[];
}

export interface UpdateTenantInput {
  name?: string;
  subdomain?: string;
  domain?: string;
  logo?: string;
  contactEmail?: string;
  contactPhone?: string;
  plan?: string;
  maxUsers?: number;
  status?: string;
  theme?: Record<string, any>;
  features?: Record<string, boolean>;
  description?: string;
  language?: string;
  socialMedia?: { platform: string; url: string }[];
  whatsapp?: string;
  address?: string;
  siteContent?: Record<string, any>;
  sectionConfig?: Record<string, boolean>;
  pageConfig?: Record<string, boolean>;
  registrationConfig?: Record<string, any>;
  loginConfig?: Record<string, any>;
  customFields?: any[];
  generalSettings?: Record<string, any>;
  communityConfig?: Record<string, any>;
  pageBuilderConfig?: Record<string, any>;
}

export interface CreateTenantAdminInput {
  name: string;
  email: string;
  password: string;
}

export interface UpdateTenantPaymentSettingsInput {
  fawaterakEnabled?: boolean;
  fawaterakApiKey?: string | null;
  fawaterakSecretKey?: string | null;
  fawaterakMerchantCode?: string | null;
}

const DEFAULT_FEATURES = {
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
};

const DEFAULT_THEME = {
  primary_color: '#EB2D3C',
  secondary_color: '#1a1a2e',
  header_bg: '#ffffff',
  header_text: '#0F172A',
  footer_bg: '#1a1a2e',
  footer_text: '#ffffff',
  body_bg: '#ffffff',
  body_text: '#0F172A',
  accent_color: '#EB2D3C',
  button_bg: '#EB2D3C',
  button_text: '#ffffff',
  link_color: '#EB2D3C',
  sidebar_bg: '#1a1a2e',
  sidebar_text: '#ffffff',
  arabic_font: 'Cairo',
  english_font: 'Inter',
};

const DEFAULT_SECTION_CONFIG: Record<string, boolean> = {
  hero: true,
  categories: true,
  latest_products: true,
  partners: true,
  services: true,
  personal_partners: true,
  corporate_partners: true,
  features: true,
  courses: true,
  why_embryobloom: false,
  embryobloom_support: false,
  dr_sera_learning_experience: false,
  instructors: true,
  about: true,
  testimonials: true,
  cta: true,
};

const DEFAULT_PAGE_CONFIG: Record<string, boolean> = {
  home: true,
  courses: true,
  store: true,
  about: true,
  contact: true,
  community: true,
  instructors: true,
  blog: true,
  recommendations: true,
  plans: true,
};

const DEFAULT_REGISTRATION_CONFIG = {
  student: true,
  instructor: true,
  teacher: true,
  parent: true,
};

const DEFAULT_LOGIN_CONFIG = {
  method: 'both' as const,
};

const DEFAULT_GENERAL_SETTINGS = {
  multi_trainer: true,
  show_categories_in_header: true,
  navbar_top_bar_enabled: true,
  enabled_languages: { ar: true, en: true, fr: false, tr: false },
  default_language: 'ar',
};

function normalizeEnabledLanguages(input: any): Record<'ar' | 'en' | 'fr' | 'tr', boolean> {
  const base = { ar: true, en: true, fr: false, tr: false };
  const merged = { ...base, ...(input || {}) } as Record<'ar' | 'en' | 'fr' | 'tr', boolean>;
  const enabledCount = Object.values(merged).filter(Boolean).length;
  if (enabledCount <= 0) return base;
  return merged;
}

type TenantLang = 'ar' | 'en' | 'fr' | 'tr';

function isTenantLang(v: unknown): v is TenantLang {
  return v === 'ar' || v === 'en' || v === 'fr' || v === 'tr';
}

function normalizeDefaultLanguage(
  desired: any,
  enabled: Record<TenantLang, boolean>,
  fallback: string
): TenantLang {
  const order: TenantLang[] = ['ar', 'en', 'fr', 'tr'];
  const cand = String(desired || '').trim();
  const picked = isTenantLang(cand) ? cand : isTenantLang(fallback) ? fallback : 'ar';
  if (enabled[picked]) return picked;
  return order.find((k) => enabled[k]) || 'ar';
}

function normalizeGeneralSettings(input: any, tenantLanguageFallback: string) {
  const current = typeof input === 'object' && input ? input : {};
  const enabled = normalizeEnabledLanguages(current.enabled_languages);
  const defaultLanguage = normalizeDefaultLanguage(
    current.default_language,
    enabled,
    tenantLanguageFallback || 'ar'
  );
  return {
    ...DEFAULT_GENERAL_SETTINGS,
    ...current,
    enabled_languages: enabled,
    default_language: defaultLanguage,
  };
}

const DEFAULT_COMMUNITY_CONFIG: Record<string, any> = {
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
  content: {
    badgeAr: "المجتمع التعليمي",
    badgeEn: "Learning Community",
    titleAr: "مجتمع أطباء الأسنان",
    titleEn: "Dental Professionals Community",
    subtitleAr: "شارك خبراتك وتعلم من زملائك في مجتمعنا التعليمي",
    subtitleEn: "Share your experiences and learn from peers in our learning community",
    stats: {
      members: { labelAr: "الأعضاء", labelEn: "Members", value: "500+" },
      posts: { labelAr: "المنشورات", labelEn: "Posts", value: "dynamic" },
      experts: { labelAr: "الخبراء", labelEn: "Experts", value: "50+" },
    },
    loginPromptAr: "سجل دخولك لتشارك في المجتمع",
    loginPromptEn: "Login to share and interact with the community",
    loginButtonAr: "تسجيل الدخول",
    loginButtonEn: "Login to Post",
  },
};

const DEFAULT_SITE_CONTENT: Record<string, string> = {
  // Homepage - Arabic
  hero_title: 'تعلم بلا حدود',
  hero_subtitle: 'اكتشف آلاف الدورات التعليمية من أفضل المدربين',
  hero_cta: 'ابدأ التعلم الآن',
  about_title: 'من نحن',
  about_description: 'نحن منصة تعليمية رائدة نقدم أفضل المحتوى التعليمي',
  features_title: 'لماذا تختارنا',
  features_subtitle: 'نقدم لك أفضل تجربة تعليمية',
  courses_title: 'الدورات المميزة',
  courses_subtitle: 'اكتشف أحدث الدورات',
  instructors_title: 'المدربون',
  instructors_subtitle: 'تعلم من أفضل الخبراء',
  testimonials_title: 'قالوا عنا',
  testimonials_subtitle: 'ماذا يقول عملاؤنا عنا',
  services_title: 'خدماتنا',
  services_subtitle: 'كيف نساعدك في رحلتك التعليمية',
  services_title_en: 'Our Services',
  services_subtitle_en: 'How we support your learning journey',
  services_steps_json: '{"steps":[]}',
  hero_features_json: '{"cards":[]}',
  personal_partners_title: 'شركاؤنا الأفراد',
  personal_partners_subtitle: 'خريجون ومتدربون أكملوا مسارهم معنا',
  personal_partners_title_en: 'Our Personal Partners',
  personal_partners_subtitle_en: 'Graduates and trainees who completed their journey with us',
  personal_partners_grid_json: '{"partners":[]}',
  corporate_partners_title: 'شركاؤنا المؤسسات',
  corporate_partners_subtitle: 'مؤسسات وشركات نفخر بخدمتها',
  corporate_partners_title_en: 'Our Corporate Partners',
  corporate_partners_subtitle_en: 'Organizations and businesses we are proud to serve',
  corporate_partners_grid_json: '{"partners":[]}',
  cta_title: 'ابدأ رحلتك التعليمية اليوم',
  cta_subtitle: 'انضم إلى آلاف الطلاب واحصل على أفضل تجربة تعلم',
  cta_button: 'سجل مجاناً',
  footer_description: 'منصة تعليمية متكاملة',
  categories_title: 'التصنيفات',
  categories_subtitle: 'تصفح حسب التصنيف',
  partners_title: 'شركاؤنا',
  contact_title: 'تواصل معنا',
  contact_subtitle: 'نحن هنا لمساعدتك',
  // Homepage - English
  hero_title_en: 'Learn Without Limits',
  hero_subtitle_en: 'Discover thousands of courses from the best instructors',
  hero_cta_en: 'Start Learning Now',
  about_title_en: 'About Us',
  about_description_en: 'We are a leading educational platform offering the best learning content',
  features_title_en: 'Why Choose Us',
  features_subtitle_en: 'We offer you the best learning experience',
  courses_title_en: 'Featured Courses',
  courses_subtitle_en: 'Discover the latest courses',
  instructors_title_en: 'Instructors',
  instructors_subtitle_en: 'Learn from the best experts',
  testimonials_title_en: 'They Said About Us',
  testimonials_subtitle_en: 'What our clients say about us',
  cta_title_en: 'Start Your Learning Journey Today',
  cta_subtitle_en: 'Join thousands of students and get the best learning experience',
  cta_button_en: 'Register for Free',
  footer_description_en: 'An integrated educational platform',
  categories_title_en: 'Categories',
  categories_subtitle_en: 'Browse by category',
  partners_title_en: 'Our Partners',
  contact_title_en: 'Contact Us',
  contact_subtitle_en: 'We are here to help you',
  // Navbar
  navbar_tagline: 'منصة تعليمية رائدة',
  navbar_tagline_en: 'Leading Educational Platform',
  navbar_logo_subtitle: 'منصة تعليمية',
  navbar_logo_subtitle_en: 'Educational Platform',
  // About page - Arabic
  about_page_badge: 'من نحن',
  about_page_hero_title: 'منصة تعليمية رائدة',
  about_page_hero_subtitle: 'نقدم أفضل المحتوى التعليمي للمتعلمين',
  about_story_title: 'قصتنا',
  about_story_text: 'نحن منصة تعليمية رائدة تهدف إلى تقديم أفضل المحتوى التعليمي. نعمل على توفير بيئة تعليمية متكاملة تجمع بين الجودة والابتكار. نسعى لتمكين المتعلمين من تحقيق أهدافهم.',
  about_mission_title: 'رسالتنا',
  about_mission_desc: 'نهدف إلى تقديم تعليم عالي الجودة متاح للجميع',
  about_vision_title: 'رؤيتنا',
  about_vision_desc: 'أن نصبح المنصة التعليمية الرائدة في المنطقة',
  about_values_title: 'قيمنا',
  about_values_desc: 'الجودة والابتكار والتميز في كل ما نقدمه',
  about_goals_title: 'أهدافنا',
  about_goals_desc: 'توفير تعليم متميز وبأسعار معقولة للجميع',
  about_why_title: 'لماذا تختارنا؟',
  // About page - English
  about_page_badge_en: 'About Us',
  about_page_hero_title_en: 'Leading Educational Platform',
  about_page_hero_subtitle_en: 'We offer the best educational content for learners',
  about_story_title_en: 'Our Story',
  about_story_text_en: 'We are a leading educational platform dedicated to providing the best learning content. We strive to create a comprehensive learning environment that combines quality and innovation. We empower learners to achieve their goals.',
  about_mission_title_en: 'Our Mission',
  about_mission_desc_en: 'To provide high-quality education accessible to everyone',
  about_vision_title_en: 'Our Vision',
  about_vision_desc_en: 'To become the leading educational platform in the region',
  about_values_title_en: 'Our Values',
  about_values_desc_en: 'Quality, innovation, and excellence in everything we offer',
  about_goals_title_en: 'Our Goals',
  about_goals_desc_en: 'To provide outstanding and affordable education for everyone',
  about_why_title_en: 'Why Choose Us?',
  // Contact page
  contact_page_title: 'تواصل معنا',
  contact_page_subtitle: 'نحن هنا لمساعدتك والإجابة على استفساراتك',
  contact_page_title_en: 'Contact Us',
  contact_page_subtitle_en: 'We are here to help and answer your questions',
  // Hero extras
  hero_badge: 'منصة تعليمية متميزة',
  hero_badge_en: 'Distinguished Educational Platform',
  hero_cta_primary: 'ابدأ التعلم الآن',
  hero_cta_primary_en: 'Start Learning Now',
  hero_cta_secondary: 'تصفح الدورات',
  hero_cta_secondary_en: 'Browse Courses',
  // Feature cards (6 features)
  feature_1_title: 'محتوى تعليمي متميز',
  feature_1_title_en: 'Premium Educational Content',
  feature_1_desc: 'نقدم محتوى تعليمي عالي الجودة معد بعناية من خبراء متخصصين',
  feature_1_desc_en: 'We offer high-quality educational content carefully prepared by specialized experts',
  feature_2_title: 'شهادات معتمدة',
  feature_2_title_en: 'Certified Diplomas',
  feature_2_desc: 'احصل على شهادات معتمدة عند إتمام الدورات بنجاح',
  feature_2_desc_en: 'Get certified diplomas upon successful course completion',
  feature_3_title: 'تدريب عملي',
  feature_3_title_en: 'Practical Training',
  feature_3_desc: 'دورات عملية وورش عمل تطبيقية بقيادة خبراء متخصصين',
  feature_3_desc_en: 'Practical courses and hands-on workshops led by specialized experts',
  feature_4_title: 'دعم على مدار الساعة',
  feature_4_title_en: '24/7 Support',
  feature_4_desc: 'فريق الدعم متاح على مدار الساعة للمساعدة في استفساراتك',
  feature_4_desc_en: 'Our support team is available 24/7 to help with your inquiries',
  feature_5_title: 'أسعار مناسبة',
  feature_5_title_en: 'Affordable Prices',
  feature_5_desc: 'نقدم أفضل قيمة بأسعار تنافسية دون المساومة على الجودة',
  feature_5_desc_en: 'We offer the best value at competitive prices without compromising quality',
  feature_6_title: 'مجتمع تعليمي',
  feature_6_title_en: 'Learning Community',
  feature_6_desc: 'انضم لمجتمع من المتعلمين وتبادل الخبرات والمعرفة',
  feature_6_desc_en: 'Join a community of learners and share experiences and knowledge',
  // CTA extras
  cta_badge: 'منصتك التعليمية',
  cta_badge_en: 'Your Educational Platform',
  // Newsletter
  newsletter_title: 'ابق على اطلاع',
  newsletter_title_en: 'Stay Updated',
  newsletter_subtitle: 'اشترك لتحصل على أحدث الدورات والعروض الحصرية',
  newsletter_subtitle_en: 'Subscribe for the latest courses and exclusive offers',
  // Copyright
  copyright_text: 'جميع الحقوق محفوظة',
  copyright_text_en: 'All rights reserved',
  // Homepage category strip (labels + JSON built by AI)
  categories_section_label: 'مسارات التعلم',
  categories_section_label_en: 'Learning tracks',
  categories_view_all: 'عرض الكل',
  categories_view_all_en: 'View all',
  categories_card_cta: 'استكشف المسار',
  categories_card_cta_en: 'Explore track',
  partners_section_headline: 'شركاء وبرامج نفتخر بها',
  partners_section_headline_en: 'Partners & programmes we highlight',
  partners_section_body: 'جهات ومسارات تدعم رحلتك التعليمية في تخصصك.',
  partners_section_body_en: 'Organisations and paths that support your learning in your field.',
  why_embryobloom_badge_en: 'Why EmbryoBloom',
  why_embryobloom_title_en: 'Why EmbryoBloom Academy?',
  why_embryobloom_subtitle_en: 'Not just courses - a complete transformation into a confident IVF professional.',
  why_embryobloom_gains_title_en: 'What You Will Gain',
  why_embryobloom_audience_title_en: 'Who Is This Program For?',
  why_embryobloom_trust_title_en: 'Why Students Choose Us',
  why_embryobloom_cta_title_en: 'Start Your Journey Into IVF Today',
  why_embryobloom_cta_button_en: 'Enroll Now',
  why_embryobloom_cta_note_en: 'Limited seats to ensure quality training experience',
  embryobloom_support_hero_title_en: 'Shaping the future of IVF professionals',
  embryobloom_support_hero_subtitle_en: 'At EmbryoBloom, we believe that the highest level of clinical precision must be balanced with profound empathy. Our curriculum is designed by world-renowned embryologists to bridge the gap between theoretical excellence and hands-on mastery.',
  embryobloom_support_stat_1_label_en: 'Success Rate',
  embryobloom_support_stat_2_label_en: 'Graduates',
  embryobloom_support_section_title_en: 'Premium Support & Consultation',
  embryobloom_support_section_subtitle_en: 'Expert guidance at every step of your clinical practice.',
  embryobloom_support_ai_badge_en: 'AI Powered',
  embryobloom_support_ai_title_en: 'Consult with DR Sera',
  embryobloom_support_ai_desc_en: 'Our proprietary AI assistant, trained on decades of IVF success data, providing real-time guidance for complex cases.',
  embryobloom_support_ai_button_en: 'CONNECT TO SERA',
  embryobloom_support_whatsapp_badge_en: 'Direct Access',
  embryobloom_support_whatsapp_title_en: 'WhatsApp Support',
  embryobloom_support_whatsapp_desc_en: 'Direct line to our faculty for urgent clinical inquiries. When precision cannot wait, our experts are just a message away.',
  embryobloom_support_whatsapp_button_en: 'START CHATTING',
  embryobloom_support_whatsapp_number: '',
  dr_sera_learning_badge_en: 'AI-Powered Learning Experience',
  dr_sera_learning_title_en: 'AI-Powered Learning Experience',
  dr_sera_learning_intro_en: 'At EmbryoBloom Academy, we integrate AI-inspired learning methods to enhance your clinical thinking. Through guided scenarios, interactive cases, and structured feedback, you will experience a modern and engaging approach to IVF education.',
  dr_sera_learning_meet_line_en: 'Meet Dr. Sera - bloom lab',
  dr_sera_learning_content_badge_en: 'Content',
  dr_sera_learning_content_en: 'At EmbryoBloom Academy, we combine real-time expert teaching with AI-powered case exploration. While our live sessions focus on hands-on skills and direct interaction, Dr. Sera AI brings you deeper insights from real laboratory scenarios that are often difficult to capture in real life.',
  dr_sera_learning_unique_title_en: 'What makes it unique?',
  dr_sera_learning_unique_points_en: `Real instructor-led training
AI-supported case analysis
Exposure to rare and complex scenarios
A complete learning journey from basics to clinical decisions`,
  dr_sera_brand_story_badge_en: 'Brand Story',
  dr_sera_brand_story_teaser_en: 'In IVF, every detail matters... and every decision can change a life. Dr. Sera AI was designed as a virtual mentor to sharpen your clinical thinking through real laboratory scenarios and deeper case analysis.',
  dr_sera_brand_story_button_en: 'Read Brand Story',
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
  brand_story_page_title_en: 'Dr. Sera AI - Brand Story',
  brand_story_page_subtitle_en: 'Discover the philosophy behind Dr. Sera AI and how this virtual mentor strengthens embryology decision-making through real-case learning.',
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
  brand_story_video_title_en: 'Brand story video',
  brand_story_video_upload_url: '',
  brand_story_video_url: '',
  brand_story_video_poster_url: '',
  brand_story_video_empty_en: 'Brand story video will appear here once configured by tenant admin.',
  categories_grid_json: '{"groups":[]}',
  partners_grid_json: '{"partners":[]}',
};

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function normalizeCategories(input: unknown): CategoryInputNode[] | undefined {
  if (!input || !Array.isArray(input) || input.length === 0) return undefined;
  if (typeof input[0] === 'string') {
    return (input as string[])
      .map((name) => ({ name: String(name).trim() }))
      .filter((x) => x.name);
  }
  const out: CategoryInputNode[] = [];
  for (const raw of input) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as { name?: unknown; children?: unknown };
    const name = String(item.name ?? '').trim();
    if (!name) continue;
    const children = normalizeCategories(item.children);
    out.push({ name, ...(children?.length ? { children } : {}) });
  }
  return out.length ? out : undefined;
}

async function createCategoriesRecursive(
  tx: any,
  tenantId: string,
  nodes: CategoryInputNode[],
  parentId: string | null
) {
  for (const node of nodes) {
    const name = node.name?.trim();
    if (!name) continue;
    let base = slugify(name) || 'category';
    let slug = base;
    let counter = 0;
    while (await tx.category.findFirst({ where: { tenantId, slug } })) {
      counter += 1;
      slug = `${base}-${counter}`;
    }
    const created = await tx.category.create({
      data: { name, slug, tenantId, parentId },
    });
    if (node.children?.length) {
      await createCategoriesRecursive(tx, tenantId, node.children, created.id);
    }
  }
}

function parseJson(val: string | null, fallback: any): any {
  if (!val) return fallback;
  try { return JSON.parse(val); } catch { return fallback; }
}

function pickString(obj: Record<string, unknown> | null | undefined, key: string, fallback: string): string {
  const v = obj?.[key];
  if (v === undefined || v === null) return fallback;
  const s = String(v).trim();
  return s.length > 0 ? s : fallback;
}

function completeBilingualPairs(content: Record<string, string>, defaults: Record<string, string>) {
  const out = { ...content };
  const keys = new Set<string>([
    ...Object.keys(content),
    ...Object.keys(defaults),
  ]);

  for (const key of keys) {
    if (key.endsWith('_en')) continue;
    const enKey = `${key}_en`;
    const hasPair = keys.has(enKey);
    if (!hasPair) continue;

    const arVal = String(out[key] ?? '').trim();
    const enVal = String(out[enKey] ?? '').trim();
    const defaultAr = String(defaults[key] ?? '').trim();
    const defaultEn = String(defaults[enKey] ?? '').trim();

    out[key] = arVal || enVal || defaultAr || defaultEn;
    out[enKey] = enVal || arVal || defaultEn || defaultAr;
  }

  return out;
}

async function openaiJsonObject(apiKey: string, userPrompt: string): Promise<Record<string, unknown>> {
  const cleanKey = sanitizeApiKey(apiKey);
  if (!cleanKey) throw new Error('OpenAI API key is required');
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cleanKey}`,
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content:
            'You are an expert copywriter for niche educational platforms. Output a single valid JSON object only. No markdown. Every string must reflect the platform description; avoid generic SaaS filler.',
        },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.72,
      max_tokens: 8192,
      response_format: { type: 'json_object' },
    }),
  });
  if (!response.ok) {
    const err = await response.text();
    throw new Error(`OpenAI API error: ${err}`);
  }
  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const raw = data.choices?.[0]?.message?.content || '{}';
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    throw new Error('Failed to parse OpenAI JSON');
  }
}

function mergeCategoryGrids(ar: Record<string, unknown>, en: Record<string, unknown>) {
  const ag = (ar.categoriesGrid as { groups?: unknown[] } | undefined)?.groups;
  const eg = (en.categoriesGrid as { groups?: unknown[] } | undefined)?.groups;
  const aGroups = Array.isArray(ag) ? ag : [];
  const eGroups = Array.isArray(eg) ? eg : [];
  const groups = [];
  for (let i = 0; i < 5; i++) {
    const a = (aGroups[i] || {}) as Record<string, unknown>;
    const e = (eGroups[i] || {}) as Record<string, unknown>;
    const itemsA = Array.isArray(a.items) ? a.items : Array.isArray(a.items_ar) ? a.items_ar : [];
    const itemsE = Array.isArray(e.items) ? e.items : Array.isArray(e.items_en) ? e.items_en : [];
    groups.push({
      id: `g${i}`,
      title_ar: String(a.title_ar ?? a.title ?? '').trim(),
      title_en: String(e.title_en ?? e.title ?? '').trim(),
      origin_ar: String(a.origin_ar ?? a.origin ?? '').trim(),
      origin_en: String(e.origin_en ?? e.origin ?? '').trim(),
      items_ar: itemsA.map((x) => String(x)).filter(Boolean).slice(0, 8),
      items_en: itemsE.map((x) => String(x)).filter(Boolean).slice(0, 8),
      href: String(a.href ?? e.href ?? '/courses').trim() || '/courses',
    });
  }
  return { groups };
}

function mergePartnerGrids(ar: Record<string, unknown>, en: Record<string, unknown>) {
  const ap = (ar.partnersGrid as { partners?: unknown[] } | undefined)?.partners;
  const ep = (en.partnersGrid as { partners?: unknown[] } | undefined)?.partners;
  const aList = Array.isArray(ap) ? ap : [];
  const eList = Array.isArray(ep) ? ep : [];
  const partners = [];
  for (let i = 0; i < 5; i++) {
    const a = (aList[i] || {}) as Record<string, unknown>;
    const e = (eList[i] || {}) as Record<string, unknown>;
    const ini = String(a.initials ?? e.initials ?? 'NA')
      .replace(/\s/g, '')
      .slice(0, 3);
    partners.push({
      name_ar: String(a.name_ar ?? a.name ?? '').trim(),
      name_en: String(e.name_en ?? e.name ?? '').trim(),
      subtitle_ar: String(a.subtitle_ar ?? a.subtitle ?? '').trim(),
      subtitle_en: String(e.subtitle_en ?? e.subtitle ?? '').trim(),
      initials: ini || 'NA',
      color: a.color ?? e.color,
    });
  }
  return { partners };
}

function enrichTenant(tenant: any) {
  const parsedSiteContent = parseJson(tenant.siteContent, DEFAULT_SITE_CONTENT);
  const parsedCommunityConfig = parseJson(
    parsedSiteContent?.communityConfig ? JSON.stringify(parsedSiteContent.communityConfig) : null,
    DEFAULT_COMMUNITY_CONFIG
  );
  const parsedPageBuilderConfig = parseJson(
    parsedSiteContent?.pageBuilderConfig ? JSON.stringify(parsedSiteContent.pageBuilderConfig) : null,
    { version: 1, pages: {} }
  );
  const rawSectionConfig = parseJson(tenant.sectionConfig, DEFAULT_SECTION_CONFIG);
  const rawPageConfig = parseJson(tenant.pageConfig, DEFAULT_PAGE_CONFIG);

  return {
    ...tenant,
    theme: parseJson(tenant.theme, DEFAULT_THEME),
    features: parseJson(tenant.features, DEFAULT_FEATURES),
    socialMedia: parseJson(tenant.socialMedia, []),
    siteContent: parsedSiteContent,
    communityConfig: parsedCommunityConfig,
    pageBuilderConfig: parsedPageBuilderConfig,
    sectionConfig: resolveSectionConfigForTenant(tenant, rawSectionConfig),
    pageConfig: resolvePageConfigForTenant(tenant, rawPageConfig),
    registrationConfig: parseJson(tenant.registrationConfig, DEFAULT_REGISTRATION_CONFIG),
    loginConfig: parseJson(tenant.loginConfig, DEFAULT_LOGIN_CONFIG),
    customFields: parseJson(tenant.customFields, []),
    generalSettings: parseJson(tenant.generalSettings, DEFAULT_GENERAL_SETTINGS),
  };
}

export const superAdminService = {
  async createTenant(input: CreateTenantInput) {
    const subdomain = slugify(input.subdomain);
    const slugFromName = slugify(input.name);
    const slug = slugFromName || subdomain;

    const domainTrimmed = input.domain?.trim() || '';
    const existing = await prisma.tenant.findFirst({
      where: {
        OR: [
          { subdomain },
          { slug },
          ...(domainTrimmed ? [{ domain: domainTrimmed }] : []),
        ],
      },
    });
    if (existing) {
      const parts: string[] = [];
      if (existing.subdomain === subdomain) {
        parts.push(`subdomain "${subdomain}"`);
      }
      if (existing.slug === slug) {
        parts.push(`slug "${slug}" (auto from platform name; Arabic-only names use subdomain as slug)`);
      }
      if (domainTrimmed && existing.domain && existing.domain.trim() === domainTrimmed) {
        parts.push(`domain "${domainTrimmed}"`);
      }
      const detail =
        parts.length > 0
          ? parts.join(' · ')
          : `matches existing platform "${existing.name}" (its subdomain: "${existing.subdomain}", slug: "${existing.slug}")`;
      throw new Error(
        `${detail}. Change subdomain, change platform name for a different slug, or use another domain. The seeded default platform uses subdomain and slug "default" — pick something else.`,
      );
    }

    const hashedPassword = await bcrypt.hash(input.adminPassword, SALT_ROUNDS);
    const tenantId = uuidv4();

    const themeData = { ...DEFAULT_THEME, ...(input.theme || {}) };

    const tenant = await prisma.$transaction(async (tx) => {
      const newTenant = await tx.tenant.create({
        data: {
          id: tenantId,
          name: input.name,
          slug,
          subdomain,
          domain: domainTrimmed || null,
          logo: input.logo || null,
          contactEmail: input.contactEmail || null,
          contactPhone: input.contactPhone || null,
          plan: input.plan || 'basic',
          maxUsers: input.maxUsers || 100,
          theme: JSON.stringify(themeData),
          features: JSON.stringify(input.features || DEFAULT_FEATURES),
          status: 'ACTIVE',
          description: input.description || null,
          language: input.language || 'ar',
          socialMedia: input.socialMedia ? JSON.stringify(input.socialMedia) : null,
          whatsapp: input.whatsapp || null,
          address: input.address || null,
          siteContent: JSON.stringify({
            ...DEFAULT_SITE_CONTENT,
            ...(input.communityConfig !== undefined ? { communityConfig: input.communityConfig } : {}),
            ...(input.pageBuilderConfig !== undefined ? { pageBuilderConfig: input.pageBuilderConfig } : {}),
          }),
          sectionConfig: JSON.stringify(input.sectionConfig || DEFAULT_SECTION_CONFIG),
          pageConfig: JSON.stringify(input.pageConfig || DEFAULT_PAGE_CONFIG),
          registrationConfig: JSON.stringify(input.registrationConfig || DEFAULT_REGISTRATION_CONFIG),
          loginConfig: JSON.stringify(input.loginConfig || DEFAULT_LOGIN_CONFIG),
          customFields: input.customFields ? JSON.stringify(input.customFields) : null,
          generalSettings: JSON.stringify(normalizeGeneralSettings(input.generalSettings, input.language || 'ar')),
        },
      });

      await tx.user.create({
        data: {
          email: input.adminEmail.toLowerCase(),
          password: hashedPassword,
          name: input.adminName,
          role: 'ADMIN',
          status: 'ACTIVE',
          tenantId: newTenant.id,
        },
      });

      const cats = normalizeCategories(input.categories);
      if (cats?.length) {
        await createCategoriesRecursive(tx, newTenant.id, cats, null);
      }

      return newTenant;
    });

    const features = input.features || DEFAULT_FEATURES;
    if (features.store === true) {
      await syncTenantStoreEnabled(tenantId, features);
    }

    resetDefaultTenantCache();
    scheduleTenantSubdomainSslRenewal('tenant-created', subdomain);

    return {
      tenant: enrichTenant(tenant),
      adminCredentials: {
        email: input.adminEmail.toLowerCase(),
        password: input.adminPassword,
      },
      accessUrl: `${BASE_PROTOCOL}://${subdomain}.${BASE_DOMAIN}`,
    };
  },

  async listTenants(params?: { page?: number; limit?: number; search?: string; status?: string }) {
    const page = params?.page || 1;
    const limit = params?.limit || 20;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (params?.search) {
      where.OR = [
        { name: { contains: params.search } },
        { subdomain: { contains: params.search } },
        { contactEmail: { contains: params.search } },
      ];
    }
    if (params?.status) {
      where.status = params.status;
    }

    const [tenants, total] = await Promise.all([
      prisma.tenant.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      prisma.tenant.count({ where }),
    ]);

    const enriched = await Promise.all(
      tenants.map(async (t) => {
        const userCount = await prisma.user.count({ where: { tenantId: t.id } });
        const courseCount = await prisma.course.count({ where: { tenantId: t.id } });
        return {
          ...enrichTenant(t),
          _count: { users: userCount, courses: courseCount },
        };
      })
    );

    return {
      tenants: enriched,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  async getTenant(id: string) {
    const tenant = await prisma.tenant.findUnique({ where: { id } });
    if (!tenant) throw new Error('Tenant not found');

    const [userCount, courseCount, enrollmentCount, adminUsers] = await Promise.all([
      prisma.user.count({ where: { tenantId: id } }),
      prisma.course.count({ where: { tenantId: id } }),
      prisma.enrollment.count({
        where: { user: { tenantId: id } },
      }),
      prisma.user.findMany({
        where: { tenantId: id, role: 'ADMIN' },
        select: { id: true, email: true, name: true, status: true, createdAt: true },
        orderBy: { createdAt: 'asc' },
      }),
    ]);

    return {
      ...enrichTenant(tenant),
      _count: { users: userCount, courses: courseCount, enrollments: enrollmentCount },
      adminUser: adminUsers[0] || null,
      adminUsers,
    };
  },

  async createTenantAdmin(tenantId: string, input: CreateTenantAdminInput) {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new Error('Tenant not found');

    const email = input.email.trim().toLowerCase();
    const existing = await prisma.user.findFirst({ where: { email } });
    if (existing) throw new Error('Email is already used by another account');

    const hashedPassword = await bcrypt.hash(input.password, SALT_ROUNDS);
    const admin = await prisma.user.create({
      data: {
        name: input.name.trim(),
        email,
        password: hashedPassword,
        role: 'ADMIN',
        status: 'ACTIVE',
        tenantId,
      },
      select: { id: true, name: true, email: true, role: true, status: true, createdAt: true },
    });

    return admin;
  },

  async updateTenant(id: string, input: UpdateTenantInput) {
    const tenant = await prisma.tenant.findUnique({ where: { id } });
    if (!tenant) throw new Error('Tenant not found');

    if (input.subdomain && input.subdomain !== tenant.subdomain) {
      const existing = await prisma.tenant.findUnique({ where: { subdomain: slugify(input.subdomain) } });
      if (existing && existing.id !== id) throw new Error('Subdomain already taken');
    }

    const currentSiteContent = parseJson(tenant.siteContent, DEFAULT_SITE_CONTENT);
    const mergedSiteContentBase =
      input.siteContent !== undefined ? input.siteContent : currentSiteContent;
    const mergedSiteContent =
      input.communityConfig !== undefined || input.pageBuilderConfig !== undefined
        ? {
          ...mergedSiteContentBase,
          ...(input.communityConfig !== undefined ? { communityConfig: input.communityConfig } : {}),
          ...(input.pageBuilderConfig !== undefined ? { pageBuilderConfig: input.pageBuilderConfig } : {}),
        }
        : input.siteContent !== undefined
          ? input.siteContent
          : undefined;

    let siteContentForUpdate: Record<string, unknown> | undefined =
      mergedSiteContent !== undefined
        ? { ...(mergedSiteContent as Record<string, unknown>) }
        : undefined;
    if (input.contactPhone !== undefined && String(input.contactPhone ?? '').trim()) {
      const base = {
        ...(siteContentForUpdate ?? currentSiteContent),
      };
      delete base.footer_phones_json;
      siteContentForUpdate = base;
    }

    const tenantLanguageFallback = input.language || tenant.language || 'ar';
    const normalizedGeneralSettings =
      input.generalSettings !== undefined
        ? normalizeGeneralSettings(input.generalSettings, tenantLanguageFallback)
        : undefined;

    const updated = await prisma.tenant.update({
      where: { id },
      data: {
        ...(input.name !== undefined && { name: input.name }),
        ...(input.subdomain !== undefined && { subdomain: slugify(input.subdomain) }),
        ...(input.domain !== undefined && { domain: input.domain || null }),
        ...(input.logo !== undefined && { logo: input.logo }),
        ...(input.contactEmail !== undefined && { contactEmail: input.contactEmail }),
        ...(input.contactPhone !== undefined && { contactPhone: input.contactPhone }),
        ...(input.plan !== undefined && { plan: input.plan }),
        ...(input.maxUsers !== undefined && { maxUsers: input.maxUsers }),
        ...(input.status !== undefined && { status: input.status }),
        ...(input.theme !== undefined && { theme: JSON.stringify(input.theme) }),
        ...(input.features !== undefined && { features: JSON.stringify(input.features) }),
        ...(input.description !== undefined && { description: input.description }),
        ...(input.language !== undefined && { language: input.language }),
        ...(input.socialMedia !== undefined && { socialMedia: JSON.stringify(input.socialMedia) }),
        ...(input.whatsapp !== undefined && { whatsapp: input.whatsapp }),
        ...(input.address !== undefined && { address: input.address }),
        ...(siteContentForUpdate !== undefined && { siteContent: JSON.stringify(siteContentForUpdate) }),
        ...(input.sectionConfig !== undefined && { sectionConfig: JSON.stringify(input.sectionConfig) }),
        ...(input.pageConfig !== undefined && { pageConfig: JSON.stringify(input.pageConfig) }),
        ...(input.registrationConfig !== undefined && { registrationConfig: JSON.stringify(input.registrationConfig) }),
        ...(input.loginConfig !== undefined && { loginConfig: JSON.stringify(input.loginConfig) }),
        ...(input.customFields !== undefined && { customFields: JSON.stringify(input.customFields) }),
        ...(normalizedGeneralSettings !== undefined && { generalSettings: JSON.stringify(normalizedGeneralSettings) }),
      },
    });

    if (input.features !== undefined) {
      await syncTenantStoreEnabled(id, input.features);
      const prevFeatures = parseJson(tenant.features, DEFAULT_FEATURES) as Record<string, boolean>;
      const nextFeatures = input.features as Record<string, boolean>;
      if (!prevFeatures.gamification && nextFeatures.gamification === true) {
        import('../gamification/gamification.service').then(({ seedDefaultBadges }) =>
          seedDefaultBadges(id).catch(() => {})
        ).catch(() => {});
      }
    }

    resetDefaultTenantCache();

    if (input.contactPhone !== undefined) {
      await upsertTenantBrandingContactPhone(
        id,
        String(input.contactPhone ?? '').trim() || null,
      );
    }
    if (input.contactEmail !== undefined) {
      await upsertTenantBrandingContactEmail(
        id,
        String(input.contactEmail ?? '').trim() || null,
      );
    }

    return enrichTenant(updated);
  },

  async toggleTenantStatus(id: string) {
    const tenant = await prisma.tenant.findUnique({ where: { id } });
    if (!tenant) throw new Error('Tenant not found');

    const newStatus = tenant.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    const updated = await prisma.tenant.update({
      where: { id },
      data: { status: newStatus },
    });

    resetDefaultTenantCache();
    if (newStatus === 'ACTIVE') {
      scheduleTenantSubdomainSslRenewal('tenant-activated', tenant.subdomain);
    }
    return updated;
  },

  async deleteTenant(id: string) {
    const tenant = await prisma.tenant.findUnique({ where: { id } });
    if (!tenant) throw new Error('Tenant not found');
    if (tenant.subdomain === 'default') throw new Error('Cannot delete the default tenant');

    await prisma.$transaction(async (tx) => {
      await tx.user.deleteMany({ where: { tenantId: id } });
      await tx.course.deleteMany({ where: { tenantId: id } });
      await tx.category.deleteMany({ where: { tenantId: id } });
      await tx.platformSetting.deleteMany({ where: { tenantId: id } });
      await tx.content.deleteMany({ where: { tenantId: id } });
      await tx.contactMessage.deleteMany({ where: { tenantId: id } });
      await tx.activityLog.deleteMany({ where: { tenantId: id } });
      await tx.tenant.delete({ where: { id } });
    });

    resetDefaultTenantCache();
  },

  async getDashboardStats() {
    const [totalTenants, activeTenants, totalUsers, totalCourses] = await Promise.all([
      prisma.tenant.count(),
      prisma.tenant.count({ where: { status: 'ACTIVE' } }),
      prisma.user.count(),
      prisma.course.count(),
    ]);

    const recentTenants = await prisma.tenant.findMany({
      take: 5,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        subdomain: true,
        slug: true,
        customDomain: true,
        domainStatus: true,
        status: true,
        createdAt: true,
      },
    });

    return {
      totalTenants,
      activeTenants,
      inactiveTenants: totalTenants - activeTenants,
      totalUsers,
      totalCourses,
      recentTenants,
    };
  },

  async getTenantConfig(tenantId: string) {
    const tenant = await prisma.tenant.findUnique({
      where: { id: tenantId },
    });
    if (!tenant) return null;

    const enriched = enrichTenant(tenant);

    return {
      business_name: tenant.name,
      logo_url: tenant.logo || '/medex-logo.png',
      primary_color: enriched.theme.primary_color || '#EB2D3C',
      enabled_features: enriched.features,
      theme: enriched.theme,
      language: tenant.language || 'ar',
      socialMedia: enriched.socialMedia,
      whatsapp: tenant.whatsapp,
      address: tenant.address,
      contactPhone: tenant.contactPhone,
      contactEmail: tenant.contactEmail,
      siteContent: enriched.siteContent,
      sectionConfig: enriched.sectionConfig,
      pageConfig: enriched.pageConfig,
      registrationConfig: enriched.registrationConfig,
      loginConfig: enriched.loginConfig,
      customFields: enriched.customFields,
      generalSettings: enriched.generalSettings,
      description: tenant.description,
    };
  },

  async getTenantPaymentSettings(tenantId: string) {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new Error('Tenant not found');

    const rows = await prisma.platformSetting.findMany({
      where: {
        tenantId,
        key: { in: [...FAWATERAK_PAYMENT_SETTING_KEYS] },
      },
      select: { key: true, value: true },
    });

    const values: Record<string, string> = {};
    for (const row of rows) values[row.key] = row.value;

    return {
      fawaterakEnabled: values.fawaterak_enabled === 'true',
      fawaterakApiKey: values.fawaterak_api_key || '',
      fawaterakSecretKey: values.fawaterak_secret_key || '',
      fawaterakMerchantCode: values.fawaterak_merchant_code || '',
    };
  },

  async updateTenantPaymentSettings(tenantId: string, input: UpdateTenantPaymentSettingsInput) {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new Error('Tenant not found');

    const fawaterakEnabled = input.fawaterakEnabled === true;
    const fawaterakApiKey = String(input.fawaterakApiKey || '').trim();
    const fawaterakSecretKey = String(input.fawaterakSecretKey || '').trim();
    const fawaterakMerchantCode = String(input.fawaterakMerchantCode || '').trim();

    if (fawaterakEnabled && (!fawaterakApiKey || !fawaterakSecretKey || !fawaterakMerchantCode)) {
      throw new Error('Fawaterak credentials are required when enabling Fawaterak');
    }

    const payload: Record<string, string> = {
      fawaterak_enabled: String(fawaterakEnabled),
      fawaterak_api_key: fawaterakApiKey,
      fawaterak_secret_key: fawaterakSecretKey,
      fawaterak_merchant_code: fawaterakMerchantCode,
    };

    await prisma.$transaction(
      Object.entries(payload).map(([key, value]) =>
        prisma.platformSetting.upsert({
          where: {
            key_tenantId: {
              key,
              tenantId,
            },
          },
          update: {
            value,
            group: 'payment',
          },
          create: {
            key,
            value,
            group: 'payment',
            tenantId,
          },
        })
      )
    );

    return this.getTenantPaymentSettings(tenantId);
  },

  async updateSiteContent(tenantId: string, content: Record<string, string>) {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new Error('Tenant not found');

    const currentContent = parseJson(tenant.siteContent, DEFAULT_SITE_CONTENT);
    const merged = { ...currentContent, ...content };

    const updated = await prisma.tenant.update({
      where: { id: tenantId },
      data: { siteContent: JSON.stringify(merged) },
    });

    resetDefaultTenantCache();
    return parseJson(updated.siteContent, DEFAULT_SITE_CONTENT);
  },

  async getSiteContent(tenantId: string) {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new Error('Tenant not found');
    return parseJson(tenant.siteContent, DEFAULT_SITE_CONTENT);
  },

  async generateAIContent(tenantId: string, openaiKey?: string) {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new Error('Tenant not found');
    if (!tenant.description) throw new Error('Platform description is required for AI generation');

    const apiKey = sanitizeApiKey(openaiKey) || sanitizeApiKey(process.env.OPENAI_API_KEY);
    if (!apiKey) throw new Error('OpenAI API key is required');

    const allKeys = Object.keys(DEFAULT_SITE_CONTENT);
    const textKeys = allKeys.filter(k => k !== 'categories_grid_json' && k !== 'partners_grid_json');
    const arTextKeys = textKeys.filter(k => !k.endsWith('_en'));
    const enTextKeys = textKeys.filter(k => k.endsWith('_en'));

    const platformBlock = `PLATFORM (SOURCE OF TRUTH — every line must match this niche, audience, and subject; use concrete terms from it: subject, institution, level, teacher name, etc.):
Name: ${JSON.stringify(tenant.name)}
Description: ${JSON.stringify(tenant.description)}`;

    const arKeyList = arTextKeys.map(k => `- "${k}"`).join('\n');
    const enKeyList = enTextKeys.map(k => `- "${k}"`).join('\n');

    const arPrompt = `${platformBlock}

You output ONE JSON object for the Arabic side of the website.

1) For EACH key below, add a property with the same name. Value = Arabic text only (Modern Standard Arabic). Length similar to typical marketing UI (hero one line; paragraphs 2-4 sentences; feature lines short).

2) BANNED unless tightly tied to the niche above: standalone cliches like "منصة تعليمية رائدة", "أفضل المحتوى التعليمي", "اكتشف آلاف الدورات" - always tie them to the exact subject/audience in the description (e.g. فيزياء لهندسة، جامعة القاهرة، د. كريم فاروق).

3) Do NOT mention dentistry, implants, dental products, B&B, Macros, Powerbone, or unrelated medical brands.

4) Include "categoriesGrid": { "groups": [ exactly 5 objects. Each: { "title": string (Arabic - learning track for THIS niche), "origin": string (short Arabic e.g. مستوى / مسار), "items": array of exactly 5 Arabic strings (concrete subtopics from the niche), "href": "/courses" or "/store" } ] }

5) Include "partnersGrid": { "partners": [ exactly 5 objects. Each: { "name": string (Arabic - programme, university, community, or publisher that fits the niche), "subtitle": string (Arabic one line), "initials": two uppercase Latin letters } ] }

Keys (all required):
${arKeyList}`;

    const enPrompt = `${platformBlock}

You output ONE JSON object for the English side of the website.

1) For EACH key below, add a property with the same name. Value = English only. Same niche-specific meaning as the Arabic site (not generic LMS boilerplate).

2) Avoid generic filler ("Leading Educational Platform", "best learning content", "thousands of courses") unless explicitly tied to the niche in the description.

3) No dentistry / implants / unrelated medical brands.

4) Include "categoriesGrid": { "groups": [ exactly 5 objects. Each: { "title": string (English), "origin": string (short e.g. Level / Track), "items": array of exactly 5 English strings (subtopics from the niche), "href": "/courses" or "/store" } ] }

5) Include "partnersGrid": { "partners": [ exactly 5 objects. Each: { "name": string (English), "subtitle": string (one line), "initials": two uppercase Latin letters } ] }

Keys (all required):
${enKeyList}`;

    console.log(`[AI] Starting parallel OpenAI calls for tenant ${tenantId}…`);
    console.log(`[AI] Arabic keys to generate: ${arTextKeys.length}, English keys: ${enTextKeys.length}`);

    const [arObj, enObj] = await Promise.all([
      openaiJsonObject(apiKey, arPrompt),
      openaiJsonObject(apiKey, enPrompt),
    ]);

    const arKeysReturned = Object.keys(arObj).filter(k => typeof arObj[k] === 'string');
    const enKeysReturned = Object.keys(enObj).filter(k => typeof enObj[k] === 'string');
    console.log(`[AI] Arabic response keys: ${arKeysReturned.length} string keys, has categoriesGrid: ${'categoriesGrid' in arObj}`);
    console.log(`[AI] English response keys: ${enKeysReturned.length} string keys, has categoriesGrid: ${'categoriesGrid' in enObj}`);

    const mergedGrid = mergeCategoryGrids(arObj, enObj);
    const mergedPartners = mergePartnerGrids(arObj, enObj);

    const finalContent: Record<string, string> = {};
    let aiFilledCount = 0;
    let defaultFallbackCount = 0;
    for (const key of textKeys) {
      const src = key.endsWith('_en') ? enObj : arObj;
      const val = pickString(src, key, '');
      if (val && val !== DEFAULT_SITE_CONTENT[key]) {
        finalContent[key] = val;
        aiFilledCount++;
      } else if (val) {
        finalContent[key] = val;
        aiFilledCount++;
      } else {
        finalContent[key] = DEFAULT_SITE_CONTENT[key];
        defaultFallbackCount++;
      }
    }
    const completedTextContent = completeBilingualPairs(finalContent, DEFAULT_SITE_CONTENT);
    Object.assign(finalContent, completedTextContent);
    finalContent.categories_grid_json = JSON.stringify(mergedGrid);
    finalContent.partners_grid_json = JSON.stringify(mergedPartners);

    console.log(`[AI] Final: ${aiFilledCount} keys from AI, ${defaultFallbackCount} used defaults. Grid groups: ${mergedGrid.groups?.length || 0}, Partners: ${mergedPartners.partners?.length || 0}`);

    await prisma.tenant.update({
      where: { id: tenantId },
      data: { siteContent: JSON.stringify(finalContent) },
    });

    resetDefaultTenantCache();
    return finalContent;
  },

  async generateAICourses(tenantId: string, openaiKey?: string) {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new Error('Tenant not found');
    if (!tenant.description) throw new Error('Platform description is required');

    const apiKey = sanitizeApiKey(openaiKey) || sanitizeApiKey(process.env.OPENAI_API_KEY);
    if (!apiKey) throw new Error('OpenAI API key is required');

    const lang = tenant.language || 'ar';

    const prompt = `You are an educational content planner.
Platform: "${tenant.name}"
Description: "${tenant.description}"
Language: "${lang}"

Create exactly 2 sample courses for this platform in JSON format:
1. One FREE course (price: 0)
2. One PAID course (price: a reasonable amount in USD, e.g. 49 or 99)

Each course object must have:
- title (string, in ${lang})
- description (string, 2-3 sentences in ${lang})
- price (number)
- level (string: "beginner" | "intermediate" | "advanced")
- chapters (array of 3 objects, each with: title, lessons array of 2 objects each with: title, duration in minutes)

Return ONLY a valid JSON array of 2 course objects. No explanation.`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        max_tokens: 3000,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`OpenAI API error: ${err}`);
    }

    const data = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const raw = data.choices?.[0]?.message?.content || '[]';
    const cleaned = raw.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();

    let courses: any[];
    try {
      courses = JSON.parse(cleaned);
    } catch {
      throw new Error('Failed to parse AI courses response');
    }

    const adminUser = await prisma.user.findFirst({
      where: { tenantId, role: 'ADMIN' },
      orderBy: { createdAt: 'asc' },
    });

    if (!adminUser) throw new Error('No admin user found for this tenant');

    const created = [];
    for (const course of courses) {
      const courseSlug = slugify(course.title || `course-${Date.now()}`);
      const existing = await prisma.course.findFirst({
        where: { slug: courseSlug, tenantId },
      });
      if (existing) continue;

      const newCourse = await prisma.course.create({
        data: {
          title: course.title,
          slug: courseSlug,
          description: course.description,
          price: course.price || 0,
          level: course.level || 'beginner',
          status: 'PUBLISHED',
          instructorId: adminUser.id,
          tenantId,
        },
      });

      if (course.chapters && Array.isArray(course.chapters)) {
        for (let ci = 0; ci < course.chapters.length; ci++) {
          const ch = course.chapters[ci];
          const chapter = await prisma.chapter.create({
            data: {
              title: ch.title || `Chapter ${ci + 1}`,
              order: ci + 1,
              courseId: newCourse.id,
            },
          });

          if (ch.lessons && Array.isArray(ch.lessons)) {
            for (let li = 0; li < ch.lessons.length; li++) {
              const les = ch.lessons[li];
              await prisma.lesson.create({
                data: {
                  title: les.title || `Lesson ${li + 1}`,
                  order: li + 1,
                  type: 'VIDEO',
                  duration: les.duration || 10,
                  chapterId: chapter.id,
                  isFree: course.price === 0,
                },
              });
            }
          }
        }
      }

      created.push(newCourse);
    }

    return created;
  },

  async getTenantCategories(tenantId: string) {
    return prisma.category.findMany({
      where: { tenantId },
      orderBy: [{ position: 'asc' }, { createdAt: 'desc' }],
      include: {
        parent: { select: { id: true, name: true, nameEn: true, slug: true } },
        children: {
          orderBy: [{ position: 'asc' }, { createdAt: 'asc' }],
          select: {
            id: true,
            name: true,
            nameEn: true,
            slug: true,
            service: true,
            icon: true,
            position: true,
            status: true,
            parentId: true,
          },
        },
      },
    });
  },

  async addTenantCategory(tenantId: string, name: string, parentId?: string | null, nameEn?: string) {
    let base = slugify(name) || slugify(nameEn || '') || 'category';
    let slug = base;
    let counter = 0;
    while (await prisma.category.findFirst({ where: { slug, tenantId } })) {
      counter += 1;
      slug = `${base}-${counter}`;
    }

    return prisma.category.create({
      data: {
        name,
        nameEn: nameEn || null,
        slug,
        tenantId,
        parentId: parentId || null,
      },
      include: {
        parent: { select: { id: true, name: true } },
        children: true,
      },
    });
  },

  async updateTenantCategory(categoryId: string, data: { name?: string; nameEn?: string; parentId?: string | null }) {
    const cat = await prisma.category.findUnique({ where: { id: categoryId } });
    if (!cat) throw new Error('Category not found');

    const updateData: any = {};
    if (data.name !== undefined) {
      updateData.name = data.name;
      let base = slugify(data.name) || 'category';
      let slug = base;
      let counter = 0;
      while (true) {
        const existing = await prisma.category.findFirst({ where: { slug, tenantId: cat.tenantId } });
        if (!existing || existing.id === categoryId) break;
        counter += 1;
        slug = `${base}-${counter}`;
      }
      updateData.slug = slug;
    }
    if (data.nameEn !== undefined) updateData.nameEn = data.nameEn || null;
    if (data.parentId !== undefined) updateData.parentId = data.parentId || null;

    return prisma.category.update({
      where: { id: categoryId },
      data: updateData,
      include: {
        parent: { select: { id: true, name: true } },
        children: true,
      },
    });
  },

  async deleteTenantCategory(categoryId: string) {
    await prisma.category.updateMany({
      where: { parentId: categoryId },
      data: { parentId: null },
    });
    return prisma.category.delete({ where: { id: categoryId } });
  },

  async setDefaultTenant(tenantId: string) {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new Error('Tenant not found');

    const currentDefault = await prisma.tenant.findFirst({
      where: { subdomain: 'default' },
    });

    if (currentDefault && currentDefault.id !== tenantId) {
      await prisma.tenant.update({
        where: { id: currentDefault.id },
        data: { subdomain: currentDefault.slug || `tenant-${currentDefault.id.slice(0, 8)}` },
      });
    }

    const oldSubdomain = tenant.subdomain;
    await prisma.tenant.update({
      where: { id: tenantId },
      data: { subdomain: 'default' },
    });

    resetDefaultTenantCache();
    return { previousSubdomain: oldSubdomain };
  },

  async addCustomDomain(tenantId: string, customDomain: string) {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new Error('Tenant not found');

    const domain = customDomain.trim().toLowerCase().replace(/^(https?:\/\/)/, '').replace(/\/+$/, '');
    if (!domain || !domain.includes('.')) {
      throw new Error('Invalid domain format');
    }

    const existing = await prisma.tenant.findFirst({
      where: { customDomain: domain, id: { not: tenantId } },
    });
    if (existing) throw new Error('This domain is already linked to another tenant');

    const updated = await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        customDomain: domain,
        domainStatus: 'pending_dns',
        domainVerifiedAt: null,
      },
    });

    const expectedCname = `${tenant.subdomain}.${BASE_DOMAIN}`;
    const verificationTxt = `medex-verify=${tenantId.slice(0, 12)}`;

    return {
      customDomain: domain,
      status: 'pending_dns',
      dnsRecords: [
        {
          type: 'CNAME',
          name: domain,
          value: expectedCname,
          description: `Point your domain to our servers`,
        },
        {
          type: 'TXT',
          name: domain,
          value: verificationTxt,
          description: `Verify domain ownership`,
        },
      ],
    };
  },

  async getCustomDomainInfo(tenantId: string) {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new Error('Tenant not found');

    if (!tenant.customDomain) {
      return { customDomain: null, status: 'none', dnsRecords: [] };
    }

    const expectedCname = `${tenant.subdomain}.${BASE_DOMAIN}`;
    const verificationTxt = `medex-verify=${tenantId.slice(0, 12)}`;

    return {
      customDomain: tenant.customDomain,
      status: tenant.domainStatus,
      verifiedAt: tenant.domainVerifiedAt,
      dnsRecords: [
        {
          type: 'CNAME',
          name: tenant.customDomain,
          value: expectedCname,
          description: `Point your domain to our servers`,
        },
        {
          type: 'TXT',
          name: tenant.customDomain,
          value: verificationTxt,
          description: `Verify domain ownership`,
        },
      ],
    };
  },

  async verifyCustomDomain(tenantId: string) {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new Error('Tenant not found');
    if (!tenant.customDomain) throw new Error('No custom domain configured');

    const domain = tenant.customDomain;
    const expectedCname = `${tenant.subdomain}.${BASE_DOMAIN}`.replace(/:\d+$/, '');
    const verificationTxt = `medex-verify=${tenantId.slice(0, 12)}`;

    const checks = { cname: false, txt: false, a: false };
    const errors: string[] = [];

    try {
      const cnameRecords = await resolveCname(domain);
      const matchedCname = cnameRecords.some(
        (r) => r.replace(/\.$/, '').toLowerCase() === expectedCname.toLowerCase()
      );
      checks.cname = matchedCname;
      if (!matchedCname) {
        errors.push(`CNAME record found but doesn't match. Expected: ${expectedCname}, Found: ${cnameRecords.join(', ')}`);
      }
    } catch (e: any) {
      if (e.code === 'ENODATA' || e.code === 'ENOTFOUND') {
        try {
          const aRecords = await resolve4(domain);
          if (aRecords.length > 0) {
            checks.a = true;
          }
        } catch {
          errors.push('No CNAME or A record found for the domain');
        }
      } else {
        errors.push(`DNS lookup failed: ${e.message}`);
      }
    }

    try {
      const txtRecords = await resolveTxt(domain);
      const flat = txtRecords.map((r) => r.join(''));
      checks.txt = flat.some((r) => r === verificationTxt);
      if (!checks.txt) {
        errors.push(`TXT verification record not found. Expected: ${verificationTxt}`);
      }
    } catch (e: any) {
      if (e.code !== 'ENODATA' && e.code !== 'ENOTFOUND') {
        errors.push(`TXT lookup failed: ${e.message}`);
      } else {
        errors.push('No TXT records found for the domain');
      }
    }

    const dnsConnected = (checks.cname || checks.a) && checks.txt;

    if (dnsConnected) {
      await prisma.tenant.update({
        where: { id: tenantId },
        data: {
          domainStatus: 'active',
          domainVerifiedAt: new Date(),
          domain: domain,
        },
      });

      resetDefaultTenantCache();

      // Auto-provision nginx + SSL in background
      let sslResult: { success: boolean; ssl?: boolean; error?: string } = { success: false };
      try {
        console.log(`[CustomDomain] Setting up nginx + SSL for ${domain}...`);
        const { stdout } = await execFileAsync('/usr/local/bin/setup-custom-domain.sh', [domain], { timeout: 120_000 });
        sslResult = JSON.parse(stdout.trim());
        console.log(`[CustomDomain] Setup result for ${domain}:`, sslResult);
      } catch (e: any) {
        console.error(`[CustomDomain] Setup script failed for ${domain}:`, e.message);
        sslResult = { success: false, error: e.message };
      }

      return {
        verified: true,
        status: 'active',
        checks,
        ssl: sslResult,
        message: sslResult.ssl
          ? 'Domain verified and HTTPS activated successfully!'
          : 'Domain verified! HTTPS setup may take a moment.',
      };
    }

    await prisma.tenant.update({
      where: { id: tenantId },
      data: { domainStatus: 'pending_dns' },
    });

    return {
      verified: false,
      status: 'pending_dns',
      checks,
      errors,
      message: 'DNS verification failed. Please check your DNS records.',
    };
  },

  async removeCustomDomain(tenantId: string) {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) throw new Error('Tenant not found');

    const domainToRemove = tenant.customDomain;

    await prisma.tenant.update({
      where: { id: tenantId },
      data: {
        customDomain: null,
        domainStatus: 'none',
        domainVerifiedAt: null,
        domain: null,
      },
    });

    // Auto-remove nginx config
    if (domainToRemove) {
      try {
        console.log(`[CustomDomain] Removing nginx config for ${domainToRemove}...`);
        await execFileAsync('/usr/local/bin/remove-custom-domain.sh', [domainToRemove], { timeout: 30_000 });
        console.log(`[CustomDomain] Removed config for ${domainToRemove}`);
      } catch (e: any) {
        console.error(`[CustomDomain] Cleanup failed for ${domainToRemove}:`, e.message);
      }
    }

    resetDefaultTenantCache();
    return { success: true };
  },

  async getPurchasePolicyForTenant(tenantId: string): Promise<PlatformPurchasePolicy> {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId }, select: { id: true } });
    if (!tenant) throw new Error('Tenant not found');
    return loadTenantPurchasePolicy(tenantId);
  },

  async updatePurchasePolicyForTenant(
    tenantId: string,
    input: Partial<PlatformPurchasePolicy>
  ): Promise<PlatformPurchasePolicy> {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId }, select: { id: true } });
    if (!tenant) throw new Error('Tenant not found');
    return saveTenantPurchasePolicy(tenantId, input);
  },

  async getSessionSecurityForTenant(tenantId: string): Promise<PlatformSessionSecurity> {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId }, select: { id: true } });
    if (!tenant) throw new Error('Tenant not found');
    return loadTenantSessionSecurity(tenantId);
  },

  async updateSessionSecurityForTenant(
    tenantId: string,
    input: Partial<PlatformSessionSecurity>
  ): Promise<PlatformSessionSecurity> {
    const tenant = await prisma.tenant.findUnique({ where: { id: tenantId }, select: { id: true } });
    if (!tenant) throw new Error('Tenant not found');
    return saveTenantSessionSecurity(tenantId, input);
  },
};
