import {
  getCourseFieldControlsForTenant,
  type CourseFieldControls,
} from './course-field-controls';
import { courseLevelsService } from '../modules/course-levels/course-levels.service';

const OUTCOMES_MAX_ITEMS = 20;
const OUTCOMES_MAX_ITEM_LEN = 500;

export function parseLearningOutcomesJson(raw: unknown): string | null {
  if (raw == null || raw === '') return null;
  if (Array.isArray(raw)) {
    const items = raw
      .map((x) => String(x ?? '').trim())
      .filter(Boolean)
      .slice(0, OUTCOMES_MAX_ITEMS)
      .map((x) => x.slice(0, OUTCOMES_MAX_ITEM_LEN));
    return items.length > 0 ? JSON.stringify(items) : null;
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return null;
    try {
      const parsed = JSON.parse(trimmed);
      return parseLearningOutcomesJson(parsed);
    } catch {
      const items = trimmed
        .split('\n')
        .map((x) => x.trim())
        .filter(Boolean)
        .slice(0, OUTCOMES_MAX_ITEMS)
        .map((x) => x.slice(0, OUTCOMES_MAX_ITEM_LEN));
      return items.length > 0 ? JSON.stringify(items) : null;
    }
  }
  return null;
}

export function parseLearningOutcomesForResponse(raw: string | null | undefined): string[] {
  if (!raw?.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((x) => String(x ?? '').trim()).filter(Boolean);
  } catch {
    return [];
  }
}

type CoursePayload = Record<string, unknown>;

const FIELD_CONTROL_MAP: Array<{
  control: keyof CourseFieldControls;
  keys: string[];
}> = [
  { control: 'age', keys: ['minAge', 'maxAge', 'ageLabel'] },
  { control: 'level', keys: ['level'] },
  { control: 'details', keys: ['courseDetails', 'courseDetailsAr'] },
  { control: 'learning_outcomes', keys: ['learningOutcomes', 'learningOutcomesAr'] },
  { control: 'duration', keys: ['duration'] },
];

/** Remove course fields that are disabled for this tenant (avoids blocking saves). */
export async function stripDisabledCourseFields(
  payload: CoursePayload,
  tenantId?: string | null
): Promise<CoursePayload> {
  const controls = await getCourseFieldControlsForTenant(tenantId);
  const out = { ...payload };
  for (const { control, keys } of FIELD_CONTROL_MAP) {
    if (controls[control] === true) continue;
    for (const key of keys) {
      if (Object.prototype.hasOwnProperty.call(out, key)) {
        delete out[key];
      }
    }
  }
  return out;
}

export async function assertCourseFieldWritesAllowed(
  payload: CoursePayload,
  tenantId?: string | null
): Promise<void> {
  const controls = await getCourseFieldControlsForTenant(tenantId);
  for (const { control, keys } of FIELD_CONTROL_MAP) {
    if (controls[control] === true) continue;
    for (const key of keys) {
      if (Object.prototype.hasOwnProperty.call(payload, key) && payload[key] !== undefined) {
        throw Object.assign(new Error(`${key} is not enabled for this tenant`), { statusCode: 403 });
      }
    }
  }
}

export async function sanitizeCourseWritePayload(
  payload: CoursePayload,
  tenantId?: string | null
): Promise<CoursePayload> {
  const out = await stripDisabledCourseFields(payload, tenantId);

  if (Object.prototype.hasOwnProperty.call(out, 'learningOutcomes')) {
    out.learningOutcomes = parseLearningOutcomesJson(out.learningOutcomes);
  }
  if (Object.prototype.hasOwnProperty.call(out, 'learningOutcomesAr')) {
    out.learningOutcomesAr = parseLearningOutcomesJson(out.learningOutcomesAr);
  }
  if (Object.prototype.hasOwnProperty.call(out, 'minAge') || Object.prototype.hasOwnProperty.call(out, 'maxAge')) {
    const minAge = out.minAge != null ? Number(out.minAge) : null;
    const maxAge = out.maxAge != null ? Number(out.maxAge) : null;
    if (minAge != null && maxAge != null && minAge > maxAge) {
      throw Object.assign(new Error('minAge must be less than or equal to maxAge'), { statusCode: 400 });
    }
  }
  if (Object.prototype.hasOwnProperty.call(out, 'duration')) {
    out.duration = Math.max(0, Math.floor(Number(out.duration) || 0));
  }
  if (Object.prototype.hasOwnProperty.call(out, 'level') && out.level != null && out.level !== '') {
    const levelSlug = String(out.level).trim();
    const valid = await courseLevelsService.isValidLevelSlug(levelSlug);
    if (!valid) {
      throw Object.assign(new Error('Invalid course level'), { statusCode: 400 });
    }
    out.level = levelSlug;
  }

  return out;
}

export function filterCourseForPublicControls<T extends Record<string, unknown>>(
  course: T,
  controls: CourseFieldControls
): T {
  const out = { ...course };
  if (controls.age !== true) {
    delete out.minAge;
    delete out.maxAge;
    delete out.ageLabel;
  }
  if (controls.level !== true) delete out.level;
  if (controls.details !== true) {
    delete out.courseDetails;
    delete out.courseDetailsAr;
  }
  if (controls.learning_outcomes !== true) {
    delete out.learningOutcomes;
    delete out.learningOutcomesAr;
  }
  if (controls.duration !== true) delete out.duration;
  // MathApex course card extras — always available on public API when set
  return out;
}

export function enrichCourseResponseFields<T extends Record<string, unknown>>(course: T): T {
  const out = { ...course } as T & {
    learningOutcomesList?: string[];
    learningOutcomesListAr?: string[];
    durationMinutes?: number;
  };
  out.learningOutcomesList = parseLearningOutcomesForResponse(
    course.learningOutcomes as string | null | undefined
  );
  out.learningOutcomesListAr = parseLearningOutcomesForResponse(
    course.learningOutcomesAr as string | null | undefined
  );
  const durationMinutes = Number(course.duration ?? 0) || 0;
  out.durationMinutes = durationMinutes;
  return out as T;
}
