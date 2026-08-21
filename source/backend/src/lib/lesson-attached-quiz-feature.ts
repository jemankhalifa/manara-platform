import prisma from '../config/database';
import { getTenantId } from '../config/tenant-context';

export const LESSON_TYPES_WITH_ATTACHED_QUIZ = [
  'VIDEO',
  'TEXT',
  'PDF',
  'LIVE_SESSION',
  'SCORM',
] as const;

export function lessonTypeSupportsAttachedQuiz(type: string): boolean {
  return (LESSON_TYPES_WITH_ATTACHED_QUIZ as readonly string[]).includes(type.toUpperCase());
}

export async function isLessonAttachedQuizEnabledForTenant(tenantId?: string | null): Promise<boolean> {
  const id = tenantId ?? getTenantId();
  if (!id) return false;
  const tenant = await prisma.tenant.findUnique({
    where: { id },
    select: { features: true },
  });
  if (!tenant?.features) return false;
  try {
    const parsed = JSON.parse(tenant.features) as { lesson_attached_quiz?: boolean };
    return parsed.lesson_attached_quiz === true;
  } catch {
    return false;
  }
}
