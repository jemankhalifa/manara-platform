/** Student XP action keys — configurable per tenant in gamification settings. */
export type XpActionKey =
  | 'VIEW_RECAP_VIDEO'
  | 'FINISH_PROFILE'
  | 'UPLOAD_SOCIAL_PROFILES'
  | 'COMPLETED_LEVEL'
  | 'COMPLETED_GRADE'
  | 'UPLOAD_PHOTO'
  | 'UPLOAD_PASSWORD'
  | 'SUBMIT_PROJECT'
  | 'UPLOAD_PROJECT_PRESENTATION'
  | 'SESSION_JOIN_ON_TIME'
  | 'COMMUNITY_ANNOUNCEMENT'
  | 'SUBSCRIPTION_RENEWAL_3M'
  | 'SUBSCRIPTION_RENEWAL_6M'
  | 'SUBSCRIPTION_RENEWAL_12M'
  | 'QUIZ_24H_SCORE_5_6'
  | 'QUIZ_24H_SCORE_7_9'
  | 'SESSION_QUIZ_24H_1_3'
  | 'SESSION_QUIZ_24H_2_3';

export const XP_ACTION_SETTING_KEY: Record<XpActionKey, string> = {
  VIEW_RECAP_VIDEO: 'xp_view_recap_video',
  FINISH_PROFILE: 'xp_finish_profile',
  UPLOAD_SOCIAL_PROFILES: 'xp_upload_social_profiles',
  COMPLETED_LEVEL: 'xp_completed_level',
  COMPLETED_GRADE: 'xp_completed_grade',
  UPLOAD_PHOTO: 'xp_upload_photo',
  UPLOAD_PASSWORD: 'xp_upload_password',
  SUBMIT_PROJECT: 'xp_submit_project',
  UPLOAD_PROJECT_PRESENTATION: 'xp_upload_project_presentation',
  SESSION_JOIN_ON_TIME: 'xp_session_join_on_time',
  COMMUNITY_ANNOUNCEMENT: 'xp_community_announcement',
  SUBSCRIPTION_RENEWAL_3M: 'xp_subscription_renewal_3m',
  SUBSCRIPTION_RENEWAL_6M: 'xp_subscription_renewal_6m',
  SUBSCRIPTION_RENEWAL_12M: 'xp_subscription_renewal_12m',
  QUIZ_24H_SCORE_5_6: 'xp_quiz_24h_score_5_6',
  QUIZ_24H_SCORE_7_9: 'xp_quiz_24h_score_7_9',
  SESSION_QUIZ_24H_1_3: 'xp_session_quiz_24h_1_3',
  SESSION_QUIZ_24H_2_3: 'xp_session_quiz_24h_2_3',
};

export const DEFAULT_XP_ACTION_VALUES: Record<string, string> = {
  xp_view_recap_video: '25',
  xp_finish_profile: '25',
  xp_upload_social_profiles: '25',
  xp_completed_level: '50',
  xp_completed_grade: '200',
  xp_upload_photo: '25',
  xp_upload_password: '25',
  xp_submit_project: '50',
  xp_upload_project_presentation: '100',
  xp_session_join_on_time: '50',
  xp_community_announcement: '5',
  xp_subscription_renewal_3m: '1000',
  xp_subscription_renewal_6m: '4000',
  xp_subscription_renewal_12m: '10000',
  xp_quiz_24h_score_5_6: '20',
  xp_quiz_24h_score_7_9: '30',
  xp_session_quiz_24h_1_3: '30',
  xp_session_quiz_24h_2_3: '50',
};

/** Actions that can only be earned once per user (no referenceId). */
export const XP_ONCE_PER_USER: XpActionKey[] = [
  'FINISH_PROFILE',
  'UPLOAD_SOCIAL_PROFILES',
  'UPLOAD_PHOTO',
  'UPLOAD_PASSWORD',
  'COMPLETED_GRADE',
];

export type XpActionCategory =
  | 'learning'
  | 'sessions'
  | 'community'
  | 'renewal'
  | 'quiz';

export const XP_ACTION_META: Record<
  XpActionKey,
  { category: XpActionCategory; labelEn: string; labelAr: string }
> = {
  VIEW_RECAP_VIDEO: {
    category: 'learning',
    labelEn: 'View recap video',
    labelAr: 'مشاهدة فيديو recap',
  },
  FINISH_PROFILE: {
    category: 'learning',
    labelEn: 'Finish profile',
    labelAr: 'إكمال الملف الشخصي',
  },
  UPLOAD_SOCIAL_PROFILES: {
    category: 'learning',
    labelEn: 'Upload social profiles',
    labelAr: 'رفع حسابات التواصل',
  },
  COMPLETED_LEVEL: {
    category: 'learning',
    labelEn: 'Completed level',
    labelAr: 'إكمال مستوى',
  },
  COMPLETED_GRADE: {
    category: 'learning',
    labelEn: 'Completed grade',
    labelAr: 'إكمال الصف الدراسي',
  },
  UPLOAD_PHOTO: {
    category: 'learning',
    labelEn: 'Upload profile photo',
    labelAr: 'رفع صورة الملف',
  },
  UPLOAD_PASSWORD: {
    category: 'learning',
    labelEn: 'Update password',
    labelAr: 'تحديث كلمة المرور',
  },
  SUBMIT_PROJECT: {
    category: 'learning',
    labelEn: 'Submit project',
    labelAr: 'تسليم مشروع',
  },
  UPLOAD_PROJECT_PRESENTATION: {
    category: 'learning',
    labelEn: 'Upload project presentation',
    labelAr: 'رفع عرض المشروع',
  },
  SESSION_JOIN_ON_TIME: {
    category: 'sessions',
    labelEn: 'Join session on time',
    labelAr: 'حضور الجلسة في الموعد',
  },
  COMMUNITY_ANNOUNCEMENT: {
    category: 'community',
    labelEn: 'Interact in announcement channel',
    labelAr: 'التفاعل في قنوات الإعلانات',
  },
  SUBSCRIPTION_RENEWAL_3M: {
    category: 'renewal',
    labelEn: 'Subscription renewal (3 months)',
    labelAr: 'تجديد اشتراك (3 أشهر)',
  },
  SUBSCRIPTION_RENEWAL_6M: {
    category: 'renewal',
    labelEn: 'Subscription renewal (6 months)',
    labelAr: 'تجديد اشتراك (6 أشهر)',
  },
  SUBSCRIPTION_RENEWAL_12M: {
    category: 'renewal',
    labelEn: 'Subscription renewal (12 months)',
    labelAr: 'تجديد اشتراك (12 شهر)',
  },
  QUIZ_24H_SCORE_5_6: {
    category: 'quiz',
    labelEn: 'Quiz within 24h (50–60% score)',
    labelAr: 'اختبار خلال 24 ساعة (50–60%)',
  },
  QUIZ_24H_SCORE_7_9: {
    category: 'quiz',
    labelEn: 'Quiz within 24h (70–90% score)',
    labelAr: 'اختبار خلال 24 ساعة (70–90%)',
  },
  SESSION_QUIZ_24H_1_3: {
    category: 'quiz',
    labelEn: 'Session quiz within 24h (1/3 correct)',
    labelAr: 'اختبار الجلسة خلال 24 ساعة (1/3)',
  },
  SESSION_QUIZ_24H_2_3: {
    category: 'quiz',
    labelEn: 'Session quiz within 24h (2/3 correct)',
    labelAr: 'اختبار الجلسة خلال 24 ساعة (2/3)',
  },
};

export const XP_ACTION_CLAIMABLE_BY_CLIENT: XpActionKey[] = [
  'VIEW_RECAP_VIDEO',
  'SESSION_JOIN_ON_TIME',
];

export function subscriptionRenewalActionForDays(days: number): XpActionKey | null {
  if (days >= 330) return 'SUBSCRIPTION_RENEWAL_12M';
  if (days >= 150) return 'SUBSCRIPTION_RENEWAL_6M';
  if (days >= 80) return 'SUBSCRIPTION_RENEWAL_3M';
  return null;
}

export function comprehensiveExamQuizAction(scorePercent: number): XpActionKey | null {
  if (scorePercent >= 70 && scorePercent < 100) return 'QUIZ_24H_SCORE_7_9';
  if (scorePercent >= 50 && scorePercent < 70) return 'QUIZ_24H_SCORE_5_6';
  return null;
}

export function sessionQuizAction(correct: number, total: number): XpActionKey | null {
  if (total < 2) return null;
  if (correct >= 2) return 'SESSION_QUIZ_24H_2_3';
  if (correct >= 1) return 'SESSION_QUIZ_24H_1_3';
  return null;
}
