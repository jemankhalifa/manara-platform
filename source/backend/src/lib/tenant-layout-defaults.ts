import { isGoalsTargetsTenantRecord } from './goals-targets';
import { isTmceduTenantRecord } from './tmcedu';

export function applyBooleanDefaults<T extends Record<string, boolean | undefined>>(
  controls: T,
  defaults: Record<string, boolean>
): T {
  const next = { ...controls };
  for (const [key, value] of Object.entries(defaults)) {
    if (next[key] === undefined) next[key as keyof T] = value as T[keyof T];
  }
  return next;
}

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

const GOALS_TARGETS_PAGE_DEFAULTS: Record<string, boolean> = {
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

export const TMCEDU_SECTION_DEFAULTS: Record<string, boolean> = {
  hero: true,
  about: true,
  services: true,
  personal_partners: true,
  corporate_partners: true,
  student_projects: true,
  categories: false,
  latest_products: false,
  partners: false,
  features: false,
  courses: false,
  instructors: false,
  testimonials: true,
  cta: true,
  why_embryobloom: false,
  embryobloom_support: false,
  dr_sera_learning_experience: false,
  faq_home: true,
};

export const TMCEDU_PAGE_DEFAULTS: Record<string, boolean> = {
  home: true,
  courses: false,
  store: false,
  about: false,
  contact: true,
  community: false,
  instructors: false,
  blog: true,
  recommendations: false,
  plans: false,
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

const SPEAKORA_PAGE_DEFAULTS: Record<string, boolean> = {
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

function isSpeakoraTenantRecord(tenant: {
  subdomain?: string | null;
  name?: string | null;
  customDomain?: string | null;
} | null | undefined): boolean {
  if (!tenant) return false;
  const blob = `${tenant.subdomain || ''} ${tenant.name || ''} ${tenant.customDomain || ''}`
    .toLowerCase()
    .replace(/[\s_.]/g, '-');
  return blob.includes('speakora');
}

type TenantLike = {
  subdomain?: string | null;
  name?: string | null;
  customDomain?: string | null;
};

export function resolveSectionConfigForTenant(
  tenant: TenantLike,
  sectionConfig: Record<string, boolean>
): Record<string, boolean> {
  if (isGoalsTargetsTenantRecord(tenant)) {
    return applyBooleanDefaults(sectionConfig, GOALS_TARGETS_SECTION_DEFAULTS);
  }
  if (isSpeakoraTenantRecord(tenant)) {
    return applyBooleanDefaults(sectionConfig, SPEAKORA_SECTION_DEFAULTS);
  }
  if (isTmceduTenantRecord(tenant)) {
    return applyBooleanDefaults(sectionConfig, TMCEDU_SECTION_DEFAULTS);
  }
  return sectionConfig;
}

export function resolvePageConfigForTenant(
  tenant: TenantLike,
  pageConfig: Record<string, boolean>
): Record<string, boolean> {
  if (isGoalsTargetsTenantRecord(tenant)) {
    return applyBooleanDefaults(pageConfig, GOALS_TARGETS_PAGE_DEFAULTS);
  }
  if (isSpeakoraTenantRecord(tenant)) {
    return applyBooleanDefaults(pageConfig, SPEAKORA_PAGE_DEFAULTS);
  }
  if (isTmceduTenantRecord(tenant)) {
    return applyBooleanDefaults(pageConfig, TMCEDU_PAGE_DEFAULTS);
  }
  return pageConfig;
}
