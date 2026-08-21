import type { PrismaClient } from '@prisma/client';

/**
 * Deletes all data scoped to a demo tenant without touching other tenants.
 * Order respects foreign-key dependencies.
 */
export async function wipeDemoTenant(prisma: PrismaClient, tenantId: string): Promise<void> {
  const users = await prisma.user.findMany({ where: { tenantId }, select: { id: true } });
  const userIds = users.map((u) => u.id);
  const courses = await prisma.course.findMany({ where: { tenantId }, select: { id: true } });
  const courseIds = courses.map((c) => c.id);
  const products = await prisma.product.findMany({
    where: { sellerId: { in: userIds } },
    select: { id: true },
  });
  const productIds = products.map((p) => p.id);
  const posts = userIds.length
    ? await prisma.communityPost.findMany({
        where: { authorId: { in: userIds } },
        select: { id: true },
      })
    : [];
  const postIds = posts.map((p) => p.id);

  if (postIds.length) {
    await prisma.communityLike.deleteMany({ where: { postId: { in: postIds } } });
    await prisma.communityComment.deleteMany({ where: { postId: { in: postIds } } });
    await prisma.communityPost.deleteMany({ where: { id: { in: postIds } } });
  }

  await prisma.gamificationActivityLog.deleteMany({ where: { tenantId } });
  await prisma.userRewardClaim.deleteMany({
    where: { userId: { in: userIds } },
  });
  await prisma.userChallengeProgress.deleteMany({
    where: { userId: { in: userIds } },
  });
  await prisma.userBadge.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.userGamificationProfile.deleteMany({ where: { tenantId } });
  await prisma.gamificationReward.deleteMany({ where: { tenantId } });
  await prisma.gamificationChallenge.deleteMany({ where: { tenantId } });
  await prisma.gamificationBadge.deleteMany({ where: { tenantId } });

  await prisma.platformEventRegistration.deleteMany({ where: { tenantId } });
  await prisma.platformEvent.deleteMany({ where: { tenantId } });

  await prisma.studentProject.deleteMany({ where: { tenantId } });
  await prisma.activityLog.deleteMany({ where: { tenantId } });
  await prisma.inquirySubmission.deleteMany({ where: { tenantId } });
  await prisma.contactMessage.deleteMany({ where: { tenantId } });
  await prisma.brochureLead.deleteMany({ where: { tenantId } });
  await prisma.consultationLead.deleteMany({ where: { tenantId } });
  await prisma.instructorApplication.deleteMany({ where: { tenantId } });

  const mathTests = await prisma.mathApexTest.findMany({
    where: { tenantId },
    select: { id: true },
  });
  const mathTestIds = mathTests.map((t) => t.id);
  if (mathTestIds.length) {
    await prisma.mathApexTestQuestion.deleteMany({
      where: { mathApexTestId: { in: mathTestIds } },
    });
  }
  await prisma.mathApexTest.deleteMany({ where: { tenantId } });
  await prisma.mathApexBook.deleteMany({ where: { tenantId } });

  await prisma.freeWorkshopBooking.deleteMany({ where: { tenantId } });
  await prisma.freeWorkshopSlot.deleteMany({ where: { tenantId } });
  await prisma.accessLoginCode.deleteMany({ where: { tenantId } });

  await prisma.courseDiscussion.deleteMany({
    where: { courseId: { in: courseIds } },
  });

  await prisma.review.deleteMany({ where: { tenantId } });
  await prisma.certificate.deleteMany({ where: { tenantId } });
  await prisma.wishlistItem.deleteMany({ where: { userId: { in: userIds } } });
  await prisma.cartItem.deleteMany({ where: { userId: { in: userIds } } });

  if (userIds.length) {
    await prisma.notification.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.paymentRequest.deleteMany({
      where: { OR: [{ tenantId }, { userId: { in: userIds } }] },
    });
  }

  await prisma.productOrder.deleteMany({
    where: { OR: [{ productId: { in: productIds } }, { userId: { in: userIds } }] },
  });

  const orders = userIds.length
    ? await prisma.order.findMany({ where: { userId: { in: userIds } }, select: { id: true } })
    : [];
  const orderIds = orders.map((o) => o.id);
  if (orderIds.length) {
    await prisma.chapterAccess.deleteMany({ where: { orderId: { in: orderIds } } });
    await prisma.lessonAccess.deleteMany({ where: { orderId: { in: orderIds } } });
    await prisma.orderItem.deleteMany({ where: { orderId: { in: orderIds } } });
    await prisma.order.deleteMany({ where: { id: { in: orderIds } } });
  }

  await prisma.enrollment.deleteMany({ where: { courseId: { in: courseIds } } });

  const couponIds = (
    await prisma.coupon.findMany({ where: { tenantId }, select: { id: true } })
  ).map((c) => c.id);
  if (couponIds.length) {
    await prisma.couponCourse.deleteMany({ where: { couponId: { in: couponIds } } });
    await prisma.coupon.deleteMany({ where: { id: { in: couponIds } } });
  }

  await prisma.demoClassBooking.deleteMany({ where: { tenantId } });
  await prisma.demoClassSlot.deleteMany({ where: { courseId: { in: courseIds } } });

  const chapters = courseIds.length
    ? await prisma.chapter.findMany({ where: { courseId: { in: courseIds } }, select: { id: true } })
    : [];
  const chapterIds = chapters.map((c) => c.id);
  const lessons = chapterIds.length
    ? await prisma.lesson.findMany({ where: { chapterId: { in: chapterIds } }, select: { id: true } })
    : [];
  const lessonIds = lessons.map((l) => l.id);

  await prisma.file.deleteMany({
    where: {
      OR: [{ tenantId }, { courseId: { in: courseIds } }, { lessonId: { in: lessonIds } }],
    },
  });

  if (lessonIds.length) {
    await prisma.lessonProgress.deleteMany({ where: { lessonId: { in: lessonIds } } });
    await prisma.lessonNote.deleteMany({ where: { lessonId: { in: lessonIds } } });
    await prisma.lessonAttachment.deleteMany({ where: { lessonId: { in: lessonIds } } });
    await prisma.lesson.deleteMany({ where: { id: { in: lessonIds } } });
  }
  if (chapterIds.length) {
    await prisma.chapter.deleteMany({ where: { id: { in: chapterIds } } });
  }

  await prisma.content.deleteMany({ where: { tenantId } });
  await prisma.platformSetting.deleteMany({ where: { tenantId } });
  await prisma.category.deleteMany({ where: { tenantId } });
  await prisma.courseLevel.deleteMany({ where: { tenantId } });
  await prisma.globalSubscription.deleteMany({ where: { tenantId } });
  await prisma.globalPlan.deleteMany({ where: { tenantId } });
  await prisma.courseSubscription.deleteMany({
    where: { plan: { tenantId } },
  });
  await prisma.coursePlan.deleteMany({ where: { tenantId } });

  await prisma.product.deleteMany({ where: { id: { in: productIds } } });
  await prisma.course.deleteMany({ where: { tenantId } });

  if (userIds.length) {
    await prisma.instructorProfile.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.teacherProfile.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.studentProfile.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.parentProfile.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.refreshToken.deleteMany({ where: { userId: { in: userIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
  }

  await prisma.tenant.delete({ where: { id: tenantId } });
}

export async function demoTenantHasData(
  prisma: PrismaClient,
  tenantId: string,
): Promise<boolean> {
  const [users, courses] = await Promise.all([
    prisma.user.count({ where: { tenantId } }),
    prisma.course.count({ where: { tenantId } }),
  ]);
  return users > 0 || courses > 0;
}
