import prisma from '../config/database';
import { getTenantId } from '../config/tenant-context';

const DEFAULT_FREE_PREVIEW = false;

function isFreePreviewFlag(features: Record<string, boolean>): boolean {
  if (features.free_preview_lessons === undefined) return DEFAULT_FREE_PREVIEW;
  return features.free_preview_lessons === true;
}

function parseFeatures(raw: string | null | undefined): Record<string, boolean> {
  if (!raw) return {};
  try {
    return JSON.parse(raw) as Record<string, boolean>;
  } catch {
    return {};
  }
}

/** Super-admin feature: allow free/preview lessons before course purchase. */
export async function isFreePreviewLessonsEnabled(
  tenantId?: string | null,
): Promise<boolean> {
  const id = tenantId ?? getTenantId();
  if (!id) return DEFAULT_FREE_PREVIEW;
  const tenant = await prisma.tenant.findUnique({
    where: { id },
    select: { features: true },
  });
  const features = parseFeatures(tenant?.features ?? null);
  return isFreePreviewFlag(features);
}

export function lessonCountsAsFreePreview(
  lesson: { isFree?: boolean | null; isPreview?: boolean | null },
  freePreviewEnabled: boolean,
): boolean {
  return freePreviewEnabled && (lesson.isFree === true || lesson.isPreview === true);
}
