import { Request, Response } from 'express';
import prisma from '../../config/database';
import { isStudentOnlyRegistrationSubdomain } from '../../config/registration-restrictions';
import { getTenantId, getTenantStatus } from '../../config/tenant-context';
import {
  policyFromTenantRecord,
  purchasePolicyToGeneralSettings,
} from '../../lib/platform-purchase-policy';
import { isTmceduTenantRecord } from '../../lib/tmcedu';
import { isMathapexTenantRecord } from '../../lib/mathapex';
import {
  applyBooleanDefaults,
  resolvePageConfigForTenant,
  resolveSectionConfigForTenant,
} from '../../lib/tenant-layout-defaults';
import {
  COURSE_CONTROL_FEATURE_KEYS,
  resolveCourseFieldControls,
  DEFAULT_COURSE_FIELD_CONTROLS,
} from '../../lib/course-field-controls';
import { courseLevelsService } from '../course-levels/course-levels.service';
import {
  getPublicInquiryForms,
  parseInquiryFormsJson,
} from '../../lib/inquiry-forms';
import {
  getTenantOwnedBrandingContactFields,
  resolveTenantContactField,
} from '../../lib/tenant-branding-contact';
import { isRegistrationEnabledForTenant } from '../../lib/access-codes-feature';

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
  contact_inquiry_forms: false,
  events_workshops: false,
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
  student_portfolio: false,
  recorded_sessions: true,
  ai_chat: false,
  /** InstaPay / Vodafone Cash / bank transfer request-based checkout. Default off per tenant. */
  manual_payment_methods: false,
  /** Passwordless login with admin-generated access codes. Default off per tenant. */
  access_codes: false,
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

const DEFAULT_SITE_CONTENT: Record<string, string> = {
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
  navbar_tagline: 'منصة تعليمية رائدة',
  navbar_tagline_en: 'Leading Educational Platform',
  navbar_logo_subtitle: 'منصة تعليمية',
  navbar_logo_subtitle_en: 'Educational Platform',
  about_page_badge: 'من نحن',
  about_page_badge_en: 'About Us',
  about_page_hero_title: 'منصة تعليمية رائدة',
  about_page_hero_title_en: 'Leading Educational Platform',
  about_page_hero_subtitle: 'نقدم أفضل المحتوى التعليمي للمتعلمين',
  about_page_hero_subtitle_en: 'We offer the best educational content for learners',
  about_story_title: 'قصتنا',
  about_story_title_en: 'Our Story',
  about_story_text: 'نحن منصة تعليمية رائدة تهدف إلى تقديم أفضل المحتوى التعليمي.',
  about_story_text_en: 'We are a leading educational platform dedicated to providing the best learning content.',
  about_mission_title: 'رسالتنا',
  about_mission_title_en: 'Our Mission',
  about_mission_desc: 'نهدف إلى تقديم تعليم عالي الجودة متاح للجميع',
  about_mission_desc_en: 'To provide high-quality education accessible to everyone',
  about_vision_title: 'رؤيتنا',
  about_vision_title_en: 'Our Vision',
  about_vision_desc: 'أن نصبح المنصة التعليمية الرائدة في المنطقة',
  about_vision_desc_en: 'To become the leading educational platform in the region',
  about_values_title: 'قيمنا',
  about_values_title_en: 'Our Values',
  about_values_desc: 'الجودة والابتكار والتميز في كل ما نقدمه',
  about_values_desc_en: 'Quality, innovation, and excellence in everything we offer',
  about_goals_title: 'أهدافنا',
  about_goals_title_en: 'Our Goals',
  about_goals_desc: 'توفير تعليم متميز وبأسعار معقولة للجميع',
  about_goals_desc_en: 'To provide outstanding and affordable education for everyone',
  about_why_title: 'لماذا تختارنا؟',
  about_why_title_en: 'Why Choose Us?',
  contact_page_title: 'تواصل معنا',
  contact_page_title_en: 'Contact Us',
  contact_page_subtitle: 'نحن هنا لمساعدتك والإجابة على استفساراتك',
  contact_page_subtitle_en: 'We are here to help and answer your questions',
  hero_badge: 'منصة تعليمية متميزة',
  hero_badge_en: 'Distinguished Educational Platform',
  hero_cta_primary: 'ابدأ التعلم الآن',
  hero_cta_primary_en: 'Start Learning Now',
  hero_cta_secondary: 'تصفح الدورات',
  hero_cta_secondary_en: 'Browse Courses',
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
  cta_badge: 'منصتك التعليمية',
  cta_badge_en: 'Your Educational Platform',
  newsletter_title: 'ابق على اطلاع',
  newsletter_title_en: 'Stay Updated',
  newsletter_subtitle: 'اشترك لتحصل على أحدث الدورات والعروض الحصرية',
  newsletter_subtitle_en: 'Subscribe for the latest courses and exclusive offers',
  copyright_text: 'جميع الحقوق محفوظة',
  copyright_text_en: 'All rights reserved',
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

const DEFAULT_SECTION_CONFIG = {
  hero: true, categories: true, latest_products: true, partners: true,
  services: true, personal_partners: true, corporate_partners: true,
  features: true, courses: true, instructors: true, about: true,
  why_embryobloom: false,
  embryobloom_support: false,
  dr_sera_learning_experience: false,
  testimonials: true, cta: true,
};

const DEFAULT_PAGE_CONFIG = {
  home: true, courses: true, store: true, about: true,
  contact: true, community: true, instructors: true,
  blog: true, recommendations: true, plans: true,
  events: false,
};

const DEFAULT_REGISTRATION_CONFIG = { student: true, instructor: true, teacher: true, parent: true };
const DEFAULT_LOGIN_CONFIG = { method: 'both' };
const DEFAULT_GENERAL_SETTINGS = {
  multi_trainer: true,
  show_categories_in_header: true,
  navbar_top_bar_enabled: true,
  enabled_languages: { ar: true, en: true, fr: false, tr: false },
  default_language: 'ar',
};

const DEFAULT_PAGE_BUILDER_CONFIG = { version: 1, pages: {} };
const DEFAULT_COMMUNITY_CONFIG = {
  version: 1,
  theme: {
    pageBackground: '#f9fafb',
    containerMaxWidth: 'max-w-2xl',
    cardRadius: '1rem',
    accentColor: '#EB2D3C',
  },
  blocks: [
    { id: 'hero', type: 'hero', enabled: true },
    { id: 'stats', type: 'stats', enabled: true },
    { id: 'composer', type: 'composer', enabled: true },
    { id: 'feed', type: 'feed', enabled: true },
  ],
};

function isGoalsTargetsTenantRecord(tenant: { subdomain?: string | null; name?: string | null; customDomain?: string | null }): boolean {
  const blob = `${tenant.subdomain || ''} ${tenant.name || ''} ${tenant.customDomain || ''}`
    .toLowerCase()
    .replace(/[\s_.]/g, '-');
  return blob.includes('goals-targets') || blob.includes('goalstargets');
}

function isSpeakoraTenantRecord(tenant: { subdomain?: string | null; name?: string | null; customDomain?: string | null }): boolean {
  const blob = `${tenant.subdomain || ''} ${tenant.name || ''} ${tenant.customDomain || ''}`
    .toLowerCase()
    .replace(/[\s_.]/g, '');
  return blob.includes('speakora');
}

const GOALS_TARGETS_FEATURE_DEFAULTS = {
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
  ai_chat: true,
};

const GOALS_TARGETS_FEATURE_STRING_DEFAULTS: Record<string, string> = {
  trial_policy: 'registration',
};

const GOALS_TARGETS_PAGE_DEFAULTS = {
  courses: true,
  store: false,
  about: false,
  contact: false,
  community: false,
  instructors: false,
  blog: true,
  recommendations: true,
  plans: true,
};

const GOALS_TARGETS_SECTION_DEFAULTS: Record<string, boolean> = {
  hero: true,
  categories: false,
  latest_products: false,
  partners: false,
  features: false,
  courses: true,
  instructors: false,
  about: false,
  testimonials: false,
  cta: false,
  why_embryobloom: false,
  embryobloom_support: false,
  dr_sera_learning_experience: false,
};

const GOALS_TARGETS_THEME = {
  primary_color: '#102D44',
  secondary_color: '#6F8293',
  header_bg: '#ffffff',
  header_text: '#081827',
  footer_bg: '#081827',
  footer_text: '#D8E4EC',
  body_bg: '#F5F8FA',
  body_text: '#081827',
  accent_color: '#38BDF8',
  button_bg: '#102D44',
  button_text: '#ffffff',
  link_color: '#0EA5E9',
  sidebar_bg: '#081827',
  sidebar_text: '#D8E4EC',
  arabic_font: 'Cairo',
  english_font: 'Inter',
};

const TMCEDU_FEATURE_DEFAULTS = {
  courses: false,
  store: false,
  community: false,
  instructors: false,
  exams: false,
  certificates: false,
  assignments: false,
  live_sessions: false,
  blog: true,
  recommendations: false,
  subscriptions: false,
  messages: true,
};

const TMCEDU_SITE_CONTENT: Record<string, string> = {
  site_name: 'TMC Edu',
  navbar_logo_subtitle: 'التعليم والتدريب',
  navbar_logo_subtitle_en: 'Education & Training',
  footer_description: 'منصة TMC للبرامج التعليمية، شراكات المدارس، وبوابة أولياء الأمور.',
  footer_description_en: 'TMC platform for programs, school partnerships, and parent resources.',
};

const SPEAKORA_THEME = {
  primary_color: '#28A745',
  secondary_color: '#042C24',
  header_bg: '#ffffff',
  header_text: '#042C24',
  footer_bg: '#021A15',
  footer_text: '#ffffff',
  body_bg: '#ffffff',
  body_text: '#042C24',
  accent_color: '#FFC107',
  button_bg: '#28A745',
  button_text: '#ffffff',
  link_color: '#28A745',
  sidebar_bg: '#042C24',
  sidebar_text: '#ffffff',
  arabic_font: 'Cairo',
  english_font: 'Inter',
};

const SPEAKORA_SECTION_DEFAULTS: Record<string, boolean> = {
  hero: false,
  categories: false,
  latest_products: false,
  partners: false,
  services: false,
  personal_partners: false,
  corporate_partners: false,
  features: false,
  courses: false,
  instructors: false,
  about: false,
  testimonials: false,
  cta: false,
  why_embryobloom: false,
  embryobloom_support: false,
  dr_sera_learning_experience: false,
};

const SPEAKORA_PAGE_DEFAULTS = {
  home: true,
  courses: true,
  store: false,
  about: true,
  contact: true,
  community: false,
  instructors: false,
  blog: false,
  recommendations: false,
  plans: false,
};

const SPEAKORA_SITE_CONTENT: Record<string, string> = {
  site_name: 'Speakora',
  hero_badge: 'تعلّم أونلاين مع مدرسة معتمدة',
  hero_badge_en: 'Learn online with a certified school',
  hero_title: 'طوّر لغتك الإنجليزية وتحدّث بثقة',
  hero_title_en: 'Develop your English and speak with confidence',
  hero_title_highlight: 'ثقة',
  hero_title_highlight_en: 'confidence',
  hero_subtitle: 'كورسات أونلاين تفاعلية تناسب جميع المستويات، من الصفر إلى الاحتراف.',
  hero_subtitle_en: 'Interactive online courses for all levels, from zero to professional.',
  hero_cta_primary: 'احجز أول درس لك',
  hero_cta_primary_en: 'Book your first lesson',
  hero_cta_secondary: 'تعرّف على الكورسات',
  hero_cta_secondary_en: 'Learn about courses',
  courses_title: 'الكورسات المتاحة',
  courses_title_en: 'Available Courses',
  speakora_why_title: 'لماذا تختار Speakora؟',
  speakora_why_title_en: 'Why choose Speakora?',
  cta_title: 'ابدأ رحلتك الآن',
  cta_title_en: 'Start your journey now',
  cta_subtitle: 'احجز حصتك الأولى وابدأ في تطوير لغتك الإنجليزية بثقة.',
  cta_subtitle_en: 'Book your first session and start building your English with confidence.',
  cta_button: 'احجز الآن',
  cta_button_en: 'Book now',
  speakora_cta_trial_ar: 'حصة تجريبية متاحة',
  speakora_cta_trial_en: 'Trial session available',
  speakora_cta_image_url: '/speakora-cta.webp',
  footer_description:
    'Speakora منصة عربية لتعليم اللغة الإنجليزية بثقة — كورسات تفاعلية، متابعة شخصية، ومنهج معتمد.',
  footer_description_en:
    'Speakora is your trusted English learning platform — interactive courses, personal follow-up, and certified curriculum.',
  speakora_cambridge_label_ar: 'معتمد من',
  speakora_cambridge_label_en: 'Certified by',
  copyright_text: '© 2024 Speakora. جميع الحقوق محفوظة.',
  copyright_text_en: '© 2024 Speakora. All rights reserved.',
};

const GOALS_TARGETS_SITE_CONTENT: Record<string, string> = {
  site_name: 'Goals Targets',
  navbar_tagline: 'تعلّم البورصة. تابع التوصيات. قرّر بثقة.',
  navbar_tagline_en: 'Learn the market. Follow recommendations. Trade with confidence.',
  navbar_logo_subtitle: 'منصة البورصة والتوصيات',
  navbar_logo_subtitle_en: 'Bourse & recommendations platform',
  hero_badge: 'Goals Targets',
  hero_badge_en: 'Goals Targets',
  hero_title: 'منصتك العربية للبورصة والتوصيات',
  hero_title_en: 'Your Arabic bourse & recommendations platform',
  hero_subtitle:
    'دورات تعليمية في الأسواق، مدونة للجميع، وتوصيات حصرية للمشتركين — مع تجربة مجانية 3 أيام للأعضاء الجدد.',
  hero_subtitle_en:
    'Market courses, public blog, and member-only trade recommendations — plus a 3-day free trial for new members.',
  hero_cta_primary: 'ابدأ التجربة المجانية',
  hero_cta_primary_en: 'Start free trial',
  hero_cta_secondary: 'تصفح الدورات',
  hero_cta_secondary_en: 'Browse courses',
  courses_title: 'دورات البورصة',
  courses_title_en: 'Market courses',
  courses_subtitle: 'محتوى فيديو منظم يشرح التحليل والتداول خطوة بخطوة.',
  courses_subtitle_en: 'Structured video lessons on analysis and trading, step by step.',
  footer_description: 'منصة عربية للتعليم في البورصة، التوصيات، والدردشة مع الفريق.',
  footer_description_en: 'An Arabic-first bourse education platform with recommendations and member chat.',
};

function parseJson(val: string | null, fallback: any): any {
  if (!val) return fallback;
  try { return JSON.parse(val); } catch { return fallback; }
}

/** Tenant CMS only — defaults apply when siteContent is missing, not when fields are cleared to "". */
function parseSiteContent(val: string | null): Record<string, string> {
  if (!val || !String(val).trim()) return { ...DEFAULT_SITE_CONTENT };
  try {
    const parsed = JSON.parse(val);
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
      return parsed as Record<string, string>;
    }
  } catch {
    // fall through
  }
  return { ...DEFAULT_SITE_CONTENT };
}

export const tenantConfigController = {
  async getConfig(_req: Request, res: Response) {
    const tenantId = getTenantId();
    const tenantStatus = getTenantStatus();

    if (!tenantId) {
      return res.json({
        business_name: 'Medex',
        logo_url: '/medex-logo.png',
        primary_color: '#EB2D3C',
        enabled_features: DEFAULT_FEATURES,
        theme: DEFAULT_THEME,
        language: 'ar',
        socialMedia: [],
        siteContent: DEFAULT_SITE_CONTENT,
        communityConfig: DEFAULT_COMMUNITY_CONFIG,
        pageBuilderConfig: DEFAULT_PAGE_BUILDER_CONFIG,
        sectionConfig: DEFAULT_SECTION_CONFIG,
        pageConfig: DEFAULT_PAGE_CONFIG,
        registrationConfig: DEFAULT_REGISTRATION_CONFIG,
        loginConfig: DEFAULT_LOGIN_CONFIG,
        registration_enabled: true,
        customFields: [],
        generalSettings: DEFAULT_GENERAL_SETTINGS,
        status: 'ACTIVE',
      });
    }

    try {
      const tenant = await prisma.tenant.findUnique({
        where: { id: tenantId },
      });

      if (!tenant) {
        return res.json({
          business_name: 'Medex',
          logo_url: '/medex-logo.png',
          primary_color: '#EB2D3C',
          enabled_features: DEFAULT_FEATURES,
          theme: DEFAULT_THEME,
          language: 'ar',
          socialMedia: [],
          siteContent: DEFAULT_SITE_CONTENT,
          communityConfig: DEFAULT_COMMUNITY_CONFIG,
          pageBuilderConfig: DEFAULT_PAGE_BUILDER_CONFIG,
          sectionConfig: DEFAULT_SECTION_CONFIG,
          pageConfig: DEFAULT_PAGE_CONFIG,
          registrationConfig: DEFAULT_REGISTRATION_CONFIG,
          loginConfig: DEFAULT_LOGIN_CONFIG,
          customFields: [],
          generalSettings: DEFAULT_GENERAL_SETTINGS,
        });
      }

      const goalsTargets = isGoalsTargetsTenantRecord(tenant);
      const speakora = isSpeakoraTenantRecord(tenant);
      const tmcedu = isTmceduTenantRecord(tenant);
      const mathapex = isMathapexTenantRecord(tenant);
      const theme = goalsTargets
        ? { ...parseJson(tenant.theme, DEFAULT_THEME), ...GOALS_TARGETS_THEME }
        : speakora
          ? { ...parseJson(tenant.theme, DEFAULT_THEME), ...SPEAKORA_THEME }
          : parseJson(tenant.theme, DEFAULT_THEME);
      const parsedFeatures = parseJson(tenant.features, DEFAULT_FEATURES);
      const features = goalsTargets
        ? {
            ...applyBooleanDefaults(parsedFeatures, GOALS_TARGETS_FEATURE_DEFAULTS),
            ...GOALS_TARGETS_FEATURE_STRING_DEFAULTS,
            ...(typeof parsedFeatures.trial_policy === 'string'
              ? { trial_policy: parsedFeatures.trial_policy }
              : {}),
          }
        : tmcedu
          ? applyBooleanDefaults(parsedFeatures, TMCEDU_FEATURE_DEFAULTS)
          : parsedFeatures;

      const siteContent = {
        ...parseSiteContent(tenant.siteContent),
        ...(goalsTargets ? GOALS_TARGETS_SITE_CONTENT : {}),
        ...(speakora && !goalsTargets ? SPEAKORA_SITE_CONTENT : {}),
        ...(tmcedu && !goalsTargets && !speakora ? TMCEDU_SITE_CONTENT : {}),
      };

      const purchasePolicy = policyFromTenantRecord(tenant);
      const mergedGeneralSettings = {
        ...parseJson(tenant.generalSettings, DEFAULT_GENERAL_SETTINGS),
        ...(goalsTargets || tmcedu
          ? { default_language: 'ar', enabled_languages: { ar: true, en: true, fr: false, tr: false } }
          : {}),
        ...(mathapex && !goalsTargets && !tmcedu
          ? { default_language: 'en', enabled_languages: { ar: true, en: true, fr: false, tr: false } }
          : {}),
        ...(tmcedu && !goalsTargets ? { show_categories_in_header: false } : {}),
        ...purchasePolicyToGeneralSettings(purchasePolicy),
      };
      const mergedFeatures = {
        ...DEFAULT_FEATURES,
        ...features,
        subscriptions: purchasePolicy.subscriptions_purchase_enabled,
      };

      const courseControlSettingsRows = tenant.id
        ? await prisma.platformSetting.findMany({
            where: { tenantId: tenant.id, group: 'course_controls' },
            select: { key: true, value: true },
          })
        : [];
      const courseControlSettings: Record<string, string> = {};
      for (const row of courseControlSettingsRows) {
        courseControlSettings[row.key] = row.value;
      }
      const courseFieldControls = resolveCourseFieldControls(
        tenant.features,
        courseControlSettings
      );
      const courseControlsAllowed: Record<string, boolean> = {};
      for (const key of COURSE_CONTROL_FEATURE_KEYS) {
        courseControlsAllowed[key] = mergedFeatures[key as keyof typeof mergedFeatures] === true;
      }

      const courseLevels =
        courseFieldControls.level === true ? await courseLevelsService.listPublic() : [];

      const contactInquiryForms =
        mergedFeatures.contact_inquiry_forms === true
          ? getPublicInquiryForms(parseInquiryFormsJson(siteContent?.contact_inquiry_forms_json))
          : [];

      const registrationEnabled = tenant.id
        ? await isRegistrationEnabledForTenant(tenant.id)
        : true;

      const ownedBrandingContact = await getTenantOwnedBrandingContactFields(tenant.id);
      const resolvedContactPhone = resolveTenantContactField(
        tenant.contactPhone,
        ownedBrandingContact.contactPhone,
      );
      const resolvedContactEmail = resolveTenantContactField(
        tenant.contactEmail,
        ownedBrandingContact.contactEmail,
      );

      return res.json({
        business_name: tenant.name,
        logo_url: tenant.logo || '/medex-logo.png',
        primary_color: theme.primary_color || '#EB2D3C',
        enabled_features: mergedFeatures,
        theme: { ...DEFAULT_THEME, ...theme },
        language: mathapex ? (tenant.language || 'en') : (tenant.language || 'ar'),
        socialMedia: parseJson(tenant.socialMedia, []),
        whatsapp: tenant.whatsapp,
        address: tenant.address,
        contactPhone: resolvedContactPhone || null,
        contactEmail: resolvedContactEmail || null,
        siteContent,
        communityConfig: siteContent?.communityConfig || DEFAULT_COMMUNITY_CONFIG,
        pageBuilderConfig: siteContent?.pageBuilderConfig || DEFAULT_PAGE_BUILDER_CONFIG,
        sectionConfig: resolveSectionConfigForTenant(
          tenant,
          parseJson(tenant.sectionConfig, DEFAULT_SECTION_CONFIG)
        ),
        pageConfig: resolvePageConfigForTenant(
          tenant,
          parseJson(tenant.pageConfig, DEFAULT_PAGE_CONFIG)
        ),
        registrationConfig: (() => {
          const parsed = parseJson(tenant.registrationConfig, DEFAULT_REGISTRATION_CONFIG);
          if (isStudentOnlyRegistrationSubdomain(tenant.subdomain)) {
            return {
              student: true,
              instructor: false,
              teacher: false,
              parent: false,
            };
          }
          return parsed;
        })(),
        loginConfig: parseJson(tenant.loginConfig, DEFAULT_LOGIN_CONFIG),
        registration_enabled: registrationEnabled,
        customFields: parseJson(tenant.customFields, []),
        generalSettings: mergedGeneralSettings,
        course_field_controls: courseFieldControls,
        course_controls_allowed: courseControlsAllowed,
        course_levels: courseLevels,
        contactInquiryForms,
        description: tenant.description,
        status: tenantStatus || tenant.status || 'ACTIVE',
      });
    } catch (error) {
      console.error('Error fetching tenant config:', error);
      return res.json({
        business_name: 'Medex',
        logo_url: '/medex-logo.png',
        primary_color: '#EB2D3C',
        enabled_features: DEFAULT_FEATURES,
        theme: DEFAULT_THEME,
        language: 'ar',
        socialMedia: [],
        siteContent: DEFAULT_SITE_CONTENT,
        communityConfig: DEFAULT_COMMUNITY_CONFIG,
        pageBuilderConfig: DEFAULT_PAGE_BUILDER_CONFIG,
        sectionConfig: DEFAULT_SECTION_CONFIG,
        pageConfig: DEFAULT_PAGE_CONFIG,
        registrationConfig: DEFAULT_REGISTRATION_CONFIG,
        loginConfig: DEFAULT_LOGIN_CONFIG,
        registration_enabled: true,
        customFields: [],
        generalSettings: DEFAULT_GENERAL_SETTINGS,
        course_field_controls: DEFAULT_COURSE_FIELD_CONTROLS,
        course_levels: [],
      });
    }
  },
};
