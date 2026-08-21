import prisma from '../../config/database';
import bcrypt from 'bcryptjs';
import { syncCategoryBundleEnrollmentsForUser } from '../categories/category-bundle-enrollments';
import { buildWeeklyActivity, getSundayWeekStart } from './weekly-activity';
import { getCurrentMathapexTenant } from '../../lib/mathapex';

export const usersService = {
  async getDashboardStats(userId: string) {
    const [enrolled, completed, certificates, wishlist] = await Promise.all([
      prisma.enrollment.count({
        where: { userId, status: 'ACTIVE' },
      }),
      prisma.enrollment.count({
        where: { userId, status: 'COMPLETED' },
      }),
      prisma.certificate.count({
        where: { userId },
      }),
      prisma.wishlistItem.count({
        where: { userId },
      }),
    ]);

    const enrollments = await prisma.enrollment.findMany({
      where: { userId },
      include: {
        course: {
          select: { duration: true },
        },
      },
    });

    const totalMinutes = enrollments.reduce((sum, e) => sum + (e.course?.duration ?? 0), 0);
    const hours = Math.round(totalMinutes / 60 * 10) / 10;

    const base = {
      enrolledCourses: enrolled,
      completedCourses: completed,
      totalHours: hours,
      certificates,
      wishlistCount: wishlist,
    };

    const mathapexTenant = await getCurrentMathapexTenant();
    if (!mathapexTenant) return base;

    const courseIds = enrollments
      .filter((e) => e.status === 'ACTIVE' || e.status === 'COMPLETED')
      .map((e) => e.courseId);

    let pendingQuizzes = 0;
    if (courseIds.length > 0) {
      const quizLessons = await prisma.lesson.findMany({
        where: {
          type: 'QUIZ',
          isPublished: true,
          chapter: { courseId: { in: courseIds }, isPublished: true },
        },
        select: { id: true, content: true },
      });
      const quizIds: string[] = [];
      for (const lesson of quizLessons) {
        try {
          const parsed = lesson.content ? JSON.parse(lesson.content) : null;
          const questions = Array.isArray(parsed?.questions) ? parsed.questions : [];
          if (questions.length === 0) continue;
          const settings = parsed?.settings ?? {};
          if (settings.assignedOnly) {
            const ids = Array.isArray(settings.assigneeStudentIds) ? settings.assigneeStudentIds : [];
            if (!ids.includes(userId)) continue;
          }
          quizIds.push(lesson.id);
        } catch {
          /* skip */
        }
      }
      if (quizIds.length > 0) {
        const [attempts, progressRows] = await Promise.all([
          prisma.assessmentAttempt.findMany({
            where: {
              studentId: userId,
              assessmentType: 'QUIZ',
              assessmentId: { in: quizIds },
            },
            select: { assessmentId: true },
          }),
          prisma.lessonProgress.findMany({
            where: { userId, lessonId: { in: quizIds } },
            select: { lessonId: true, progressData: true, completed: true },
          }),
        ]);
        const started = new Set(attempts.map((a) => a.assessmentId));
        for (const row of progressRows) {
          if (row.completed) {
            started.add(row.lessonId);
            continue;
          }
          try {
            const data = row.progressData ? JSON.parse(row.progressData) : null;
            const quizWrap = data?.quiz && typeof data.quiz === 'object' ? data.quiz : null;
            const attemptsCount = Number(
              quizWrap?.attempts ?? data?.quizAttempts ?? data?.attempts ?? 0,
            );
            if (attemptsCount > 0) started.add(row.lessonId);
          } catch {
            /* ignore */
          }
        }
        pendingQuizzes = quizIds.filter((id) => !started.has(id)).length;
      }
    }

    const gamification = await prisma.userGamificationProfile.findUnique({
      where: { userId_tenantId: { userId, tenantId: mathapexTenant.id } },
      select: {
        lifetimePoints: true,
        availablePoints: true,
        totalXp: true,
        currentStreak: true,
        level: true,
      },
    });

    return {
      ...base,
      pendingQuizzes,
      points: gamification?.lifetimePoints ?? 0,
      availablePoints: gamification?.availablePoints ?? 0,
      totalXp: gamification?.totalXp ?? 0,
      currentStreak: gamification?.currentStreak ?? 0,
      level: gamification?.level ?? 1,
    };
  },

  async getWeeklyActivity(userId: string, tenantId: string, requestedStart?: string) {
    const requestedDate = requestedStart ? new Date(requestedStart) : new Date();
    const weekStart = getSundayWeekStart(
      Number.isNaN(requestedDate.getTime()) ? new Date() : requestedDate
    );
    const weekEnd = new Date(weekStart);
    weekEnd.setUTCDate(weekEnd.getUTCDate() + 7);

    const events = await prisma.studentActivityEvent.findMany({
      where: {
        tenantId,
        studentId: userId,
        occurredAt: { gte: weekStart, lt: weekEnd },
      },
      select: {
        eventType: true,
        occurredAt: true,
        numericValue: true,
      },
      orderBy: { occurredAt: 'asc' },
    });

    return buildWeeklyActivity(weekStart, events);
  },

  async getAssessmentResults(userId: string, tenantId: string) {
    const attempts = await prisma.assessmentAttempt.findMany({
      where: { tenantId, studentId: userId },
      orderBy: [{ submittedAt: 'desc' }, { attemptNumber: 'desc' }],
    });
    const grouped = new Map<string, typeof attempts>();

    for (const attempt of attempts) {
      const key = `${attempt.assessmentType}:${attempt.assessmentId}`;
      const group = grouped.get(key) ?? [];
      group.push(attempt);
      grouped.set(key, group);
    }

    const mapGroup = (type: 'QUIZ' | 'EXAM') =>
      [...grouped.values()]
        .filter((group) => group[0]?.assessmentType === type)
        .map((group) => ({
          assessmentId: group[0].assessmentId,
          title: group[0].titleSnapshot,
          courseId: group[0].courseId,
          totalAttempts: group.length,
          bestAttempt:
            group.find((attempt) => attempt.isBest) ??
            [...group].sort((a, b) => b.scorePercent - a.scorePercent)[0],
          attempts: [...group].sort((a, b) => b.attemptNumber - a.attemptNumber),
        }));

    return {
      quizzes: mapGroup('QUIZ'),
      exams: mapGroup('EXAM'),
    };
  },

  async getEnrolledCourses(userId: string) {
    await syncCategoryBundleEnrollmentsForUser(userId, { listMode: true });

    const enrollments = await prisma.enrollment.findMany({
      where: { userId, status: { in: ['ACTIVE', 'COMPLETED'] } },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            titleAr: true,
            slug: true,
            thumbnail: true,
            duration: true,
            instructor: {
              select: { id: true, name: true, avatar: true },
            },
          },
        },
      },
    });

    // If user has an active global subscription, grant dashboard visibility
    // to all published courses even without explicit enrollment rows.
    const now = new Date();
    const globalSub = await prisma.globalSubscription.findFirst({
      where: { studentId: userId, status: 'ACTIVE', endDate: { gte: now } },
      select: { id: true },
    });

    if (!globalSub) return enrollments;

    const enrolledCourseIds = new Set(enrollments.map((e) => e.courseId));
    const notEnrolledIds = Array.from(enrolledCourseIds);
    const publishedCourses = await prisma.course.findMany({
      where: {
        status: 'PUBLISHED',
        ...(notEnrolledIds.length > 0 ? { id: { notIn: notEnrolledIds } } : {}),
      },
      select: {
        id: true,
        title: true,
        titleAr: true,
        slug: true,
        thumbnail: true,
        duration: true,
        instructor: {
          select: { id: true, name: true, avatar: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 96,
    });

    const synthetic = publishedCourses.map((course) => ({
      id: `global-sub-${userId}-${course.id}`,
      userId,
      courseId: course.id,
      status: 'ACTIVE',
      progress: 0,
      source: 'global_subscription',
      assignedBy: null,
      createdAt: now,
      updatedAt: now,
      completedAt: null,
      expiresAt: null,
      course,
    }));

    return [...enrollments, ...synthetic];
  },

  async getCourseProgress(userId: string, courseId: string) {
    const enrollment = await prisma.enrollment.findUnique({
      where: {
        userId_courseId: { userId, courseId },
      },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            chapters: {
              include: {
                lessons: {
                  select: { id: true, title: true, duration: true },
                },
              },
            },
          },
        },
      },
    });

    if (!enrollment) return null;

    const lessonIds = enrollment.course.chapters.flatMap((c) => c.lessons.map((l) => l.id));
    const progress = await prisma.lessonProgress.findMany({
      where: { userId, lessonId: { in: lessonIds } },
      select: { lessonId: true, completed: true, watchTime: true },
    });

    const totalLessons = lessonIds.length;
    const completedLessons = progress.filter((p) => p.completed).length;

    return {
      enrollment,
      progress: progress.map((p) => ({ lessonId: p.lessonId, completed: p.completed, watchTime: p.watchTime })),
      totalLessons,
      completedLessons,
      progressPercent: totalLessons > 0 ? (completedLessons / totalLessons) * 100 : 0,
    };
  },

  async getBillingSummary(userId: string) {
    const [orders, paymentRequests] = await Promise.all([
      prisma.order.findMany({
        where: { userId },
        include: { items: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.paymentRequest.findMany({
        where: { userId, status: 'APPROVED' },
        include: { course: { select: { title: true, titleAr: true } } },
      }),
    ]);

    const completedOrders = orders.filter((o) => o.status === 'COMPLETED');
    const totalSpent =
      completedOrders.reduce((sum, o) => sum + o.total, 0) +
      paymentRequests.reduce((sum, p) => sum + Number(p.amount), 0);
    const totalOrders = completedOrders.length + paymentRequests.length;

    const lastOrder = completedOrders[0];
    const lastPayment = paymentRequests[0];
    let lastPurchaseDate = '';
    if (lastOrder?.createdAt && lastPayment?.createdAt) {
      lastPurchaseDate =
        lastOrder.createdAt > lastPayment.createdAt
          ? lastOrder.createdAt.toISOString().split('T')[0]
          : lastPayment.createdAt.toISOString().split('T')[0];
    } else if (lastOrder?.createdAt) {
      lastPurchaseDate = lastOrder.createdAt.toISOString().split('T')[0];
    } else if (lastPayment?.createdAt) {
      lastPurchaseDate = lastPayment.createdAt.toISOString().split('T')[0];
    }

    return {
      totalOrders,
      totalSpent,
      currency: 'USD',
      lastPurchaseDate: lastPurchaseDate || null,
    };
  },

  async getPurchaseHistory(userId: string) {
    const [enrollments, orders, paymentRequests] = await Promise.all([
      prisma.enrollment.findMany({
        where: { userId },
        include: {
          course: {
            select: {
              id: true,
              title: true,
              titleAr: true,
              slug: true,
              price: true,
              discountPrice: true,
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.order.findMany({
        where: { userId, status: 'COMPLETED' },
        include: { items: true },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.paymentRequest.findMany({
        where: { userId, status: 'APPROVED' },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return enrollments.map((enrollment) => {
      const paidOrder = orders.find((order) =>
        order.items.some((item) => item.courseId === enrollment.courseId)
      );
      const orderItem = paidOrder?.items.find((item) => item.courseId === enrollment.courseId);
      const paymentRequest = paymentRequests.find(
        (request) => request.courseId === enrollment.courseId
      );
      const assigned = Boolean(enrollment.assignedBy) || enrollment.source === 'assigned';
      const paid = Boolean(orderItem || paymentRequest);
      const amountPaid = orderItem
        ? orderItem.price * (orderItem.quantity ?? 1)
        : paymentRequest
          ? Number(paymentRequest.amount)
          : 0;

      return {
        id: enrollment.id,
        course: enrollment.course,
        enrollmentStatus: enrollment.status,
        paymentStatus: paid ? 'PAID' : assigned ? 'ASSIGNED' : 'FREE',
        amountPaid,
        currency: paidOrder?.currency ?? 'USD',
        source: paid
          ? orderItem ? 'ORDER' : 'PAYMENT_REQUEST'
          : assigned ? 'ASSIGNED' : enrollment.source ?? 'FREE',
        enrolledAt: enrollment.createdAt,
        paidAt: paidOrder?.createdAt ?? paymentRequest?.createdAt ?? null,
      };
    });
  },

  async getTransactions(userId: string, query: Record<string, unknown>) {
    const { parsePagination } = await import('../../utils/helpers');
    const { page, limit, skip } = parsePagination(query);

    const [orders, paymentRequests] = await Promise.all([
      prisma.order.findMany({
        where: { userId, status: 'COMPLETED' },
        orderBy: { createdAt: 'desc' },
        include: { items: { include: { course: { select: { title: true, titleAr: true } } } } },
      }),
      prisma.paymentRequest.findMany({
        where: { userId, status: 'APPROVED' },
        orderBy: { createdAt: 'desc' },
        include: { course: { select: { title: true, titleAr: true } } },
      }),
    ]);

    const orderItems = orders.map((o) => {
      const displayTotal =
        o.total !== 0
          ? o.total
          : (o.subtotal ?? o.items.reduce((s, i) => s + i.price * (i.quantity ?? 1), 0));
      return {
        id: o.id,
        total: displayTotal,
        status: o.status,
        createdAt: o.createdAt,
        items: o.items,
        source: 'order' as const,
      };
    });
    const paymentItems = paymentRequests.map((p) => ({
      id: p.id,
      total: Number(p.amount),
      status: 'COMPLETED',
      createdAt: p.createdAt,
      items: [{ title: p.course?.title ?? p.course?.titleAr ?? 'Course', course: p.course }],
      source: 'payment_request' as const,
    }));
    const combined = [...orderItems, ...paymentItems].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
    const paginated = combined.slice(skip, skip + limit);

    return { data: paginated, total: combined.length, page, limit };
  },

  async getWishlist(userId: string) {
    return prisma.wishlistItem.findMany({
      where: { userId },
      include: {
        course: {
          select: {
            id: true,
            title: true,
            slug: true,
            thumbnail: true,
            price: true,
            discountPrice: true,
            instructor: { select: { name: true } },
          },
        },
      },
    });
  },

  async toggleWishlist(userId: string, courseId: string) {
    const course = await prisma.course.findUnique({
      where: { id: courseId },
      select: { id: true },
    });
    if (!course) return null;

    const existing = await prisma.wishlistItem.findUnique({
      where: { userId_courseId: { userId, courseId } },
    });

    if (existing) {
      await prisma.wishlistItem.delete({
        where: { userId_courseId: { userId, courseId } },
      });
      return { added: false };
    }

    await prisma.wishlistItem.create({
      data: { userId, courseId },
    });
    return { added: true };
  },

  async getProfile(userId: string) {
    return prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        phone: true,
        city: true,
        country: true,
        bio: true,
        studentProfile: true,
      },
    });
  },

  async updateProfile(
    userId: string,
    data: { name?: string; phone?: string; city?: string; country?: string; bio?: string }
  ) {
    return prisma.user.update({
      where: { id: userId },
      data,
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        phone: true,
        city: true,
        country: true,
        bio: true,
      },
    });
  },

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { password: true },
    });
    if (!user) return null;

    const valid = await bcrypt.compare(currentPassword, user.password);
    if (!valid) return false;

    const hashed = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashed },
    });
    return true;
  },

  async getComprehensiveExamsForStudent(userId: string) {
    const enrollments = await prisma.enrollment.findMany({
      where: { userId, status: 'ACTIVE' },
      include: { course: { select: { id: true, title: true, titleAr: true } } },
    });
    const courseIds = enrollments.map((e) => e.courseId);
    const enrollmentCourseMap = new Map(
      enrollments.map((e) => [e.courseId, e.course]),
    );
    const exams = await prisma.comprehensiveExam.findMany({
      where: {
        courseId: { in: courseIds },
        status: 'active',
        OR: [
          { assignedOnly: false },
          { assignedOnly: true, assignments: { some: { studentId: userId } } },
        ],
      },
      include: {
        course: { select: { id: true, title: true, titleAr: true } },
        _count: { select: { questions: true } },
      },
    });
    const results = await prisma.comprehensiveExamResult.findMany({
      where: { studentId: userId, comprehensiveExamId: { in: exams.map((e) => e.id) } },
    });
    const resultMap = new Map(results.map((r) => [r.comprehensiveExamId, r]));
    const comprehensiveItems = exams.map((e) => {
      const r = resultMap.get(e.id);
      const course =
        e.course ??
        enrollmentCourseMap.get(e.courseId) ??
        null;
      return {
        id: e.id,
        kind: 'comprehensive_exam' as const,
        title: e.title,
        titleAr: e.titleAr,
        course,
        courseId: e.courseId,
        questionsCount: e._count.questions,
        duration: e.duration,
        passingScore: e.passingScore,
        maxAttempts: e.maxAttempts,
        retakeUntilPass: Boolean((e as { retakeUntilPass?: boolean }).retakeUntilPass),
        myResult: r
          ? {
              score: r.score,
              passed: Boolean(r.passed),
              attempts: r.attempts ?? 1,
            }
          : null,
      };
    });

    const mathapexTenant = await getCurrentMathapexTenant();
    if (!mathapexTenant) {
      return comprehensiveItems;
    }

    // Past Trials only: top-level parents without course-quiz sync / moduleSlot.
    // Homework quizzes stay as course_quiz rows (linear assessment, no M1/M2).
    const mathapexTests = await prisma.mathApexTest.findMany({
      where: {
        tenantId: mathapexTenant.id,
        status: 'active',
        parentId: null,
        moduleSlot: null,
        sourceLessonId: null,
        OR: [
          { sourceCourseId: null },
          ...(courseIds.length > 0 ? [{ sourceCourseId: { in: courseIds } }] : []),
          // Also include parents whose modules are course-linked
          {
            modules: {
              some: {
                OR: [
                  { sourceCourseId: null },
                  ...(courseIds.length > 0 ? [{ sourceCourseId: { in: courseIds } }] : []),
                ],
              },
            },
          },
        ],
      },
      include: {
        _count: { select: { questions: true } },
        modules: {
          where: { status: 'active' },
          orderBy: { moduleSlot: 'asc' },
          include: { _count: { select: { questions: true } } },
        },
      },
      orderBy: [{ examYear: 'desc' }, { examMonth: 'desc' }, { position: 'asc' }],
    });

    const sourceCourseIds = [
      ...new Set(
        [
          ...mathapexTests.map((t) => t.sourceCourseId),
          ...mathapexTests.flatMap((t) => t.modules.map((m: { sourceCourseId?: string | null }) => m.sourceCourseId)),
        ].filter(Boolean),
      ),
    ] as string[];
    const courses =
      sourceCourseIds.length > 0
        ? await prisma.course.findMany({
            where: { id: { in: sourceCourseIds } },
            select: { id: true, title: true, titleAr: true },
          })
        : [];
    const courseMap = new Map(courses.map((c) => [c.id, c]));

    const allModuleIds = mathapexTests.flatMap((t) => t.modules.map((m) => m.id));
    const mathapexTestIds = [...mathapexTests.map((t) => t.id), ...allModuleIds];
    const mathapexAttempts =
      mathapexTestIds.length > 0
        ? await prisma.assessmentAttempt.findMany({
            where: {
              studentId: userId,
              assessmentType: 'EXAM',
              assessmentId: { in: mathapexTestIds },
            },
            select: {
              assessmentId: true,
              attemptNumber: true,
              scorePercent: true,
              earnedScore: true,
              totalScore: true,
              isBest: true,
            },
          })
        : [];
    const mathapexResultById = new Map<
      string,
      { score: number; passed: boolean; attempts: number; earnedScore: number; totalScore: number }
    >();
    for (const attempt of mathapexAttempts) {
      const prev = mathapexResultById.get(attempt.assessmentId);
      const attempts = Math.max(prev?.attempts ?? 0, attempt.attemptNumber);
      const score = Math.max(prev?.score ?? 0, attempt.scorePercent);
      const useThis = !prev || attempt.scorePercent >= prev.score;
      mathapexResultById.set(attempt.assessmentId, {
        score,
        attempts,
        earnedScore: useThis ? Number(attempt.earnedScore) || 0 : prev.earnedScore,
        totalScore: useThis ? Number(attempt.totalScore) || 0 : prev.totalScore,
        passed: false,
      });
    }

    const mathapexItems = mathapexTests.map((t) => {
      const resolvedCourse = t.sourceCourseId
        ? enrollmentCourseMap.get(t.sourceCourseId) ??
          courseMap.get(t.sourceCourseId) ??
          null
        : null;
      const modules = t.modules.map((m) => {
        const raw = mathapexResultById.get(m.id);
        const passing = m.passingScore ?? t.passingScore ?? 70;
        return {
          id: m.id,
          title: m.title,
          titleAr: m.titleAr,
          moduleSlot: m.moduleSlot,
          questionsCount: m._count.questions,
          duration: m.duration,
          passingScore: m.passingScore,
          maxAttempts: m.maxAttempts,
          retakeUntilPass: m.retakeUntilPass,
          myResult: raw
            ? {
                score: raw.score,
                attempts: raw.attempts,
                passed: raw.score >= passing,
              }
            : null,
        };
      });
      const module1 = modules.find((m) => m.moduleSlot === 1) || null;
      const module2 = modules.find((m) => m.moduleSlot === 2) || null;

      // Combined result: prefer parent attempt, else weighted module scores
      const parentRaw = mathapexResultById.get(t.id);
      let myResult: { score: number; passed: boolean; attempts: number } | null = null;
      if (parentRaw) {
        myResult = {
          score: parentRaw.score,
          attempts: parentRaw.attempts,
          passed: parentRaw.score >= (t.passingScore ?? 70),
        };
      } else {
        const completed = modules.filter((m) => m.myResult);
        if (completed.length) {
          let earned = 0;
          let max = 0;
          let attempts = 0;
          for (const m of completed) {
            const raw = mathapexResultById.get(m.id)!;
            earned += raw.earnedScore;
            max += raw.totalScore;
            attempts = Math.max(attempts, raw.attempts);
          }
          const score =
            max > 0
              ? (earned / max) * 100
              : completed.reduce((s, m) => s + (m.myResult?.score ?? 0), 0) / completed.length;
          myResult = {
            score,
            attempts,
            passed: score >= (t.passingScore ?? 70),
          };
        }
      }

      return {
        id: t.id,
        kind: 'mathapex_test' as const,
        isPastTrial: true,
        title: t.title,
        titleAr: t.titleAr,
        course: resolvedCourse,
        questionsCount:
          modules.reduce((n, m) => n + (m.questionsCount || 0), 0) || t._count.questions,
        duration: t.duration,
        passingScore: t.passingScore,
        maxAttempts: t.maxAttempts,
        retakeUntilPass: t.retakeUntilPass,
        examMonth: t.examMonth,
        examYear: t.examYear,
        region: t.region,
        coverUrl: t.coverUrl,
        module1,
        module2,
        modules,
        myResult,
        sourceLessonId: t.sourceLessonId,
        sourceCourseId: t.sourceCourseId,
        courseId: t.sourceCourseId ?? resolvedCourse?.id ?? null,
      };
    });

    // Course homework/quizzes live under /dashboard/quizzes and the course session view —
    // never on Past Trials (/dashboard/comprehensive-exams).
    return [...comprehensiveItems, ...mathapexItems];
  },

  async getComprehensiveExamForStudent(userId: string, examId: string) {
    const exam = await prisma.comprehensiveExam.findUnique({
      where: { id: examId },
      include: {
        course: { select: { id: true, title: true, titleAr: true } },
        questions: { orderBy: { order: 'asc' } },
      },
    });
    if (!exam) return null;
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId: exam.courseId }, status: 'ACTIVE' },
    });
    if (!enrollment) return null;
    if (exam.assignedOnly) {
      const assignment = await prisma.comprehensiveExamAssignment.findUnique({
        where: { comprehensiveExamId_studentId: { comprehensiveExamId: examId, studentId: userId } },
      });
      if (!assignment) return null;
    }
    const existing = await prisma.comprehensiveExamResult.findUnique({
      where: { comprehensiveExamId_studentId: { comprehensiveExamId: examId, studentId: userId } },
    });
    return { ...exam, existingResult: existing };
  },

  async completeComprehensiveExam(
    userId: string,
    examId: string,
    answers: Array<{ questionId: string; answer: string }>,
    extras?: { startedAt?: string | number | null; questionTimings?: Record<string, number> },
  ) {
    const exam = await prisma.comprehensiveExam.findUnique({
      where: { id: examId },
      include: {
        questions: true,
        course: { select: { tenantId: true, instructorId: true } },
      },
    });
    if (!exam) return null;
    const enrollment = await prisma.enrollment.findUnique({
      where: { userId_courseId: { userId, courseId: exam.courseId }, status: 'ACTIVE' },
    });
    if (!enrollment) return null;
    if (exam.assignedOnly) {
      const assignment = await prisma.comprehensiveExamAssignment.findUnique({
        where: { comprehensiveExamId_studentId: { comprehensiveExamId: examId, studentId: userId } },
      });
      if (!assignment) return null;
    }
    const existing = await prisma.comprehensiveExamResult.findUnique({
      where: { comprehensiveExamId_studentId: { comprehensiveExamId: examId, studentId: userId } },
    });
    // Comprehensive exams: retakeUntilPass locks after pass; otherwise only maxAttempts applies.
    const { canStartComprehensiveExamAttempt } = await import('../../utils/comprehensive-exam-attempt-policy');
    const gate = canStartComprehensiveExamAttempt(
      {
        maxAttempts: exam.maxAttempts,
        retakeUntilPass: Boolean((exam as { retakeUntilPass?: boolean }).retakeUntilPass),
      },
      existing
        ? {
            attempts: existing.attempts,
            passed: existing.passed,
          }
        : null,
    );
    if (!gate.allowed) {
      return {
        error: gate.reason === 'passed' ? 'Already passed' : 'Max attempts reached',
      };
    }

    const answerMap = new Map(answers.map((a) => [a.questionId, a.answer]));
    let totalScore = 0;
    let maxScore = 0;
    let correctCount = 0;
    let wrongCount = 0;
    let unansweredCount = 0;
    const graded: Record<string, { answer: string | null; correct: boolean; timeSpentSec?: number }> = {};
    const timings = extras?.questionTimings && typeof extras.questionTimings === 'object' ? extras.questionTimings : {};
    for (const q of exam.questions) {
      maxScore += q.points;
      const userAnswer = answerMap.get(q.id);
      if (!userAnswer) {
        unansweredCount += 1;
        graded[q.id] = { answer: null, correct: false };
        continue;
      }
      let correct = false;
      if (userAnswer) {
        if (q.correctAnswer) {
          correct = userAnswer.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
        }
        if (!correct && q.options) {
          try {
            const opts = JSON.parse(q.options) as Array<{ id?: string; isCorrect?: boolean; text?: string }>;
            const byId = opts.find((o) => String(o.id ?? "").toLowerCase() === userAnswer.trim().toLowerCase());
            if (byId?.isCorrect) {
              correct = true;
            } else {
              const correctOpt = opts.find((o) => o.isCorrect);
              if (correctOpt) {
                correct =
                  userAnswer === String(correctOpt.id) ||
                  userAnswer.trim().toLowerCase() === String(correctOpt.text ?? "").trim().toLowerCase();
              }
            }
          } catch {}
        }
      }
      if (correct) {
        totalScore += q.points;
        correctCount += 1;
      } else {
        wrongCount += 1;
      }
      const timeSpentSec =
        timings[q.id] != null && Number.isFinite(Number(timings[q.id]))
          ? Math.max(0, Math.round(Number(timings[q.id])))
          : undefined;
      graded[q.id] = {
        answer: userAnswer,
        correct,
        ...(timeSpentSec != null ? { timeSpentSec } : {}),
      };
    }
    const scorePercent = maxScore > 0 ? (totalScore / maxScore) * 100 : 0;
    const passingThreshold = (exam as { passingScoreForCertificate?: number | null }).passingScoreForCertificate ?? exam.passingScore;
    const passed = scorePercent >= exam.passingScore;
    const certEligible = passed && scorePercent >= passingThreshold;

    let startedAt: Date | null = null;
    if (extras?.startedAt != null) {
      const parsed =
        typeof extras.startedAt === 'number'
          ? new Date(extras.startedAt)
          : new Date(String(extras.startedAt));
      if (!Number.isNaN(parsed.getTime())) startedAt = parsed;
    }
    const submittedAt = new Date();
    const timeTaken =
      startedAt != null
        ? Math.max(0, Math.round((submittedAt.getTime() - startedAt.getTime()) / 1000))
        : null;

    const answersJson = JSON.stringify({
      answers: Object.fromEntries(answers.map((a) => [a.questionId, a.answer])),
      graded,
      ...(Object.keys(timings).length ? { questionTimings: timings } : {}),
      ...(startedAt ? { startedAt: startedAt.toISOString() } : {}),
    });

    const result = await prisma.comprehensiveExamResult.upsert({
      where: { comprehensiveExamId_studentId: { comprehensiveExamId: examId, studentId: userId } },
      create: {
        comprehensiveExamId: examId,
        studentId: userId,
        score: scorePercent,
        passed,
        attempts: 1,
        answersJson,
        startedAt,
        timeTaken: timeTaken ?? undefined,
        correctCount,
        wrongCount,
        answeredCount: correctCount + wrongCount,
      },
      update: {
        score: Math.max(existing?.score ?? 0, scorePercent),
        passed: Boolean(existing?.passed) || passed,
        attempts: { increment: 1 },
        answersJson,
        startedAt: startedAt ?? undefined,
        timeTaken: timeTaken ?? undefined,
        correctCount,
        wrongCount,
        answeredCount: correctCount + wrongCount,
      },
    });

    let mathapexPointsRecorded = false;
    if (exam.course.tenantId) {
      const { recordAssessmentAttemptAndPoints } = await import('../../lib/assessment-points.service');
      const recorded = await recordAssessmentAttemptAndPoints({
        tenantId: exam.course.tenantId,
        studentId: userId,
        assessmentType: 'EXAM',
        assessmentId: examId,
        courseId: exam.courseId,
        title: exam.title,
        attemptNumber: (existing?.attempts ?? 0) + 1,
        startedAt,
        scorePercent,
        earnedScore: totalScore,
        totalScore: maxScore,
        correctCount,
        wrongCount,
        unansweredCount,
        answers: { answers: Object.fromEntries(answers.map((a) => [a.questionId, a.answer])), graded },
      });
      mathapexPointsRecorded = recorded !== null;
    }

    const examWithCert = exam as { hasCertificate?: boolean; certificateTemplateId?: string | null };
    let certificate: { id: string } | null = null;
    if (certEligible && examWithCert.hasCertificate && examWithCert.certificateTemplateId) {
      const { certificatesService } = await import('../certificates/certificates.service');
      certificate = await certificatesService.issue(userId, exam.courseId, scorePercent, examWithCert.certificateTemplateId, { skipEnrollmentCheck: true });
    }

    if (passed) {
      import('../gamification/gamification-engine.service').then(({ triggerGamificationEvent }) => {
        triggerGamificationEvent(userId, 'EXAM_PASS', {
          tenantId: exam.course.tenantId,
          courseId: exam.courseId,
          examId,
        });
      }).catch(() => {});
      if (!mathapexPointsRecorded) {
        import('../../lib/content-points.service').then(({ awardComprehensiveExamPoints }) => {
          awardComprehensiveExamPoints(userId, examId).catch(() => {});
        }).catch(() => {});
      }
    }

    import('../../lib/quiz-xp.helpers').then(({ awardComprehensiveExamQuizXp }) => {
      awardComprehensiveExamQuizXp(userId, examId, exam.courseId, scorePercent, result.attempts).catch(() => {});
    }).catch(() => {});

    Promise.resolve()
      .then(() => import('../../services/notification.service'))
      .then(async (notification) => {
        const studentName = await notification.resolveStudentDisplayName(userId);
        await notification.notifyAdminsAndInstructorOnSubmission({
          tenantId: exam.course.tenantId,
          instructorId: exam.course.instructorId,
          studentId: userId,
          studentName,
          title: exam.titleAr || exam.title,
          score: scorePercent,
          kind: 'comprehensive_exam',
          adminLink: '/admin/student-results',
          instructorLink: '/instructor-dashboard/student-results',
          teacherLink: '/teacher-dashboard/student-results',
        });
      })
      .catch((err) => {
        console.error('[submitComprehensiveExam] notify staff failed', err);
      });

    return { result, score: scorePercent, passed, certificateId: certificate?.id ?? null };
  },

  async getMyComprehensiveExamResults(userId: string) {
    return prisma.comprehensiveExamResult.findMany({
      where: { studentId: userId },
      orderBy: { createdAt: 'desc' },
      include: {
        comprehensiveExam: {
          select: { id: true, title: true, titleAr: true, courseId: true, course: { select: { title: true, titleAr: true } } },
        },
      },
    });
  },
};
