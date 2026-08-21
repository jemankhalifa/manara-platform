import prisma from '../config/database';
import { triggerGamificationAction } from '../modules/gamification/gamification-engine.service';

function hasSocialLink(text: string | null | undefined): boolean {
  if (!text?.trim()) return false;
  return /https?:\/\//i.test(text);
}

export async function checkStudentProfileXp(userId: string, tenantId?: string | null) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      tenantId: true,
      name: true,
      phone: true,
      avatar: true,
      bio: true,
      studentProfile: { select: { grade: true, interests: true } },
    },
  });
  if (!user) return;

  const tid = tenantId ?? user.tenantId;
  if (!tid) return;

  const profileComplete =
    Boolean(user.name?.trim()) &&
    Boolean(user.phone?.trim()) &&
    Boolean(user.avatar?.trim()) &&
    Boolean(user.bio?.trim());

  if (profileComplete) {
    triggerGamificationAction(userId, 'FINISH_PROFILE', { tenantId: tid });
  }

  if (hasSocialLink(user.bio) || hasSocialLink(user.studentProfile?.interests)) {
    triggerGamificationAction(userId, 'UPLOAD_SOCIAL_PROFILES', { tenantId: tid });
  }

  if (user.studentProfile?.grade?.trim()) {
    triggerGamificationAction(userId, 'COMPLETED_GRADE', { tenantId: tid });
  }
}
