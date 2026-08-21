import prisma from '../config/database';
import { getTenantId } from '../config/tenant-context';

export const INTERACTIVE_LESSON_TYPES = [
  'INTERACTIVE_FLOW',
  'FLASHCARDS',
  'INTERACTIVE_IMAGE',
] as const;

export function isInteractiveLessonType(type: string): boolean {
  return (INTERACTIVE_LESSON_TYPES as readonly string[]).includes(type);
}

export async function isInteractiveLessonsEnabledForTenant(
  tenantId?: string | null
): Promise<boolean> {
  const id = tenantId ?? getTenantId();
  if (!id) return false;
  const tenant = await prisma.tenant.findUnique({
    where: { id },
    select: { features: true },
  });
  if (!tenant?.features) return false;
  try {
    const parsed = JSON.parse(tenant.features) as Record<string, unknown>;
    return parsed.interactive_lessons === true;
  } catch {
    return false;
  }
}
