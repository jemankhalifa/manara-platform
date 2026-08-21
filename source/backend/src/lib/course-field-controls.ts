import prisma from '../config/database';
import { getTenantId } from '../config/tenant-context';

/** Super-admin feature keys on Tenant.features JSON */
export const COURSE_CONTROL_FEATURE_KEYS = [
  'course_age',
  'course_level',
  'course_details',
  'course_learning_outcomes',
  'course_duration',
  'demo_class_booking',
] as const;

export type CourseControlFeatureKey = (typeof COURSE_CONTROL_FEATURE_KEYS)[number];

/** Resolved keys exposed on tenant config */
export type CourseFieldControlKey =
  | 'age'
  | 'level'
  | 'details'
  | 'learning_outcomes'
  | 'duration'
  | 'demo_class_booking';

export type CourseFieldControls = Record<CourseFieldControlKey, boolean>;

const FEATURE_TO_CONTROL: Record<CourseControlFeatureKey, CourseFieldControlKey> = {
  course_age: 'age',
  course_level: 'level',
  course_details: 'details',
  course_learning_outcomes: 'learning_outcomes',
  course_duration: 'duration',
  demo_class_booking: 'demo_class_booking',
};

export const DEFAULT_COURSE_FIELD_CONTROLS: CourseFieldControls = {
  age: false,
  level: false,
  details: false,
  learning_outcomes: false,
  duration: false,
  demo_class_booking: false,
};

function parseFeatures(raw: string | null | undefined): Record<string, boolean> {
  if (!raw?.trim()) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const out: Record<string, boolean> = {};
    for (const key of COURSE_CONTROL_FEATURE_KEYS) {
      out[key] = parsed[key] === true;
    }
    return out;
  } catch {
    return {};
  }
}

async function loadTenantCourseControlSettings(tenantId: string): Promise<Record<string, string>> {
  const rows = await prisma.platformSetting.findMany({
    where: { tenantId, group: 'course_controls' },
    select: { key: true, value: true },
  });
  const out: Record<string, string> = {};
  for (const row of rows) {
    out[row.key] = row.value;
  }
  return out;
}

export function resolveCourseFieldControls(
  featuresRaw: string | null | undefined,
  tenantSettings: Record<string, string>
): CourseFieldControls {
  const features = parseFeatures(featuresRaw);
  const result = { ...DEFAULT_COURSE_FIELD_CONTROLS };

  for (const featureKey of COURSE_CONTROL_FEATURE_KEYS) {
    const controlKey = FEATURE_TO_CONTROL[featureKey];
    const superOn = features[featureKey] === true;
    const tenantOn = tenantSettings[featureKey] === 'true';
    result[controlKey] = superOn && tenantOn;
  }

  return result;
}

export async function getCourseFieldControlsForTenant(
  tenantId?: string | null
): Promise<CourseFieldControls> {
  const id = tenantId ?? getTenantId();
  if (!id) return { ...DEFAULT_COURSE_FIELD_CONTROLS };

  const tenant = await prisma.tenant.findUnique({
    where: { id },
    select: { features: true },
  });
  const tenantSettings = await loadTenantCourseControlSettings(id);
  return resolveCourseFieldControls(tenant?.features ?? null, tenantSettings);
}

export async function isCourseFieldEnabledForTenant(
  controlKey: CourseFieldControlKey,
  tenantId?: string | null
): Promise<boolean> {
  const controls = await getCourseFieldControlsForTenant(tenantId);
  return controls[controlKey] === true;
}

/** Super-admin only: is this control allowed for the tenant (ignores tenant admin toggle). */
export async function isCourseControlAllowedBySuperAdmin(
  featureKey: CourseControlFeatureKey,
  tenantId?: string | null
): Promise<boolean> {
  const id = tenantId ?? getTenantId();
  if (!id) return false;
  const tenant = await prisma.tenant.findUnique({
    where: { id },
    select: { features: true },
  });
  const features = parseFeatures(tenant?.features ?? null);
  return features[featureKey] === true;
}

export function controlKeyToFeatureKey(controlKey: CourseFieldControlKey): CourseControlFeatureKey {
  const entry = Object.entries(FEATURE_TO_CONTROL).find(([, v]) => v === controlKey);
  return (entry?.[0] ?? 'course_age') as CourseControlFeatureKey;
}
