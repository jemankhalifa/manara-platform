import prisma from '../../config/database';
import { parsePagination } from '../../utils/helpers';

export const parentService = {
  async listChildren(parentId: string) {
    const links = await prisma.parentChild.findMany({
      where: { parentId },
      include: {
        child: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
            studentProfile: true,
          },
        },
      },
    });
    return links.map((l) => l.child);
  },

  async listChildrenWithStats(parentId: string) {
    const links = await prisma.parentChild.findMany({
      where: { parentId },
      include: {
        child: {
          select: {
            id: true,
            name: true,
            email: true,
            avatar: true,
            studentProfile: true,
          },
        },
      },
    });
    const children = links.map((l) => l.child);
    const childIds = children.map((c) => c.id);

    const [gradeAggByChild, attendanceByChild, enrollmentsByChild, lastActivityByChild] = await Promise.all([
      prisma.assignmentSubmission.groupBy({
        by: ['studentId'],
        where: { studentId: { in: childIds }, grade: { not: null } },
        _avg: { grade: true },
      }),
      (async () => {
        const classStudents = await prisma.classStudent.findMany({
          where: { studentId: { in: childIds } },
          select: { id: true, studentId: true },
        });
        const csIds = classStudents.map((cs) => cs.id);
        const byStudent: Record<string, { present: number; total: number }> = {};
        for (const cs of classStudents) {
          byStudent[cs.studentId] = { present: 0, total: 0 };
        }
        const records = await prisma.attendanceRecord.groupBy({
          by: ['classStudentId', 'status'],
          where: { classStudentId: { in: csIds } },
          _count: true,
        });
        const csToStudent = Object.fromEntries(classStudents.map((cs) => [cs.id, cs.studentId]));
        for (const r of records) {
          const sid = csToStudent[r.classStudentId];
          if (sid && byStudent[sid]) {
            byStudent[sid].total += r._count;
            if (r.status === 'present') byStudent[sid].present += r._count;
          }
        }
        return byStudent;
      })(),
      prisma.enrollment.groupBy({
        by: ['userId'],
        where: { userId: { in: childIds }, status: 'ACTIVE' },
        _count: true,
      }),
      (async () => {
        const lessonProgress = await prisma.lessonProgress.findMany({
          where: { userId: { in: childIds }, completed: true },
          orderBy: { completedAt: 'desc' },
          take: childIds.length * 3,
          include: {
            lesson: { select: { title: true } },
            user: { select: { id: true } },
          },
        });
        const byChild: Record<string, string> = {};
        for (const p of lessonProgress) {
          if (!byChild[p.userId]) {
            byChild[p.userId] = p.lesson?.title || 'Lesson completed';
          }
        }
        const examResults = await prisma.examResult.findMany({
          where: { studentId: { in: childIds } },
          orderBy: { createdAt: 'desc' },
          take: childIds.length * 2,
          include: { exam: { select: { title: true } } },
        });
        for (const e of examResults) {
          if (!byChild[e.studentId]) {
            byChild[e.studentId] = `Scored ${e.score}% on ${e.exam?.title || 'Exam'}`;
          }
        }
        return byChild;
      })(),
    ]);

    const gradeMap = Object.fromEntries(gradeAggByChild.map((g) => [g.studentId, Math.round(g._avg.grade ?? 0)]));
    const enrollMap = Object.fromEntries(enrollmentsByChild.map((e) => [e.userId, e._count]));

    return children.map((c) => {
      const att = attendanceByChild[c.id];
      const rate = att && att.total > 0 ? Math.round((att.present / att.total) * 100) : 0;
      const avgGrade = gradeMap[c.id] ?? 0;
      const status = avgGrade >= 90 ? 'Excellent' : avgGrade >= 80 ? 'Good' : '—';
      return {
        ...c,
        avgGrade,
        attendance: rate,
        courses: enrollMap[c.id] ?? 0,
        statusEn: status,
        statusAr: status === 'Excellent' ? 'ممتاز' : status === 'Good' ? 'جيد' : '—',
        recentEn: lastActivityByChild[c.id] || 'No recent activity',
        recentAr: lastActivityByChild[c.id] || 'لا يوجد نشاط حديث',
      };
    });
  },

  async getChildrenInstructors(parentId: string) {
    const links = await prisma.parentChild.findMany({
      where: { parentId },
      include: { child: { select: { id: true, name: true } } },
    });
    const childIds = links.map((l) => l.childId);
    const childMap = Object.fromEntries(links.map((l) => [l.childId, l.child]));

    const [courseInstructors, classTeachers] = await Promise.all([
      prisma.enrollment.findMany({
        where: { userId: { in: childIds }, status: 'ACTIVE' },
        include: {
          course: {
            select: {
              instructorId: true,
              instructor: { select: { id: true, name: true, avatar: true, email: true } },
            },
          },
        },
      }),
      prisma.classStudent.findMany({
        where: { studentId: { in: childIds } },
        include: {
          class: {
            select: {
              teacherId: true,
              teacher: { select: { id: true, name: true, avatar: true, email: true } },
            },
          },
        },
      }),
    ]);

    const seen = new Set<string>();
    const result: { id: string; name: string; avatar: string | null; email: string | null; children: { id: string; name: string }[] }[] = [];

    for (const e of courseInstructors) {
      const inst = e.course?.instructor;
      if (inst && !seen.has(inst.id)) {
        seen.add(inst.id);
        const children = courseInstructors
          .filter((x) => x.course?.instructorId === inst.id && childIds.includes(x.userId))
          .map((x) => childMap[x.userId])
          .filter(Boolean);
        const uniqueChildren = Array.from(new Map(children.map((c) => [c!.id, c])).values());
        result.push({
          id: inst.id,
          name: inst.name,
          avatar: inst.avatar,
          email: inst.email,
          children: uniqueChildren.map((c) => ({ id: c!.id, name: c!.name })),
        });
      }
    }
    for (const cs of classTeachers) {
      const teacher = cs.class?.teacher;
      if (teacher && !seen.has(teacher.id)) {
        seen.add(teacher.id);
        const children = classTeachers
          .filter((x) => x.class?.teacherId === teacher.id)
          .map((x) => childMap[x.studentId])
          .filter(Boolean);
        const uniqueChildren = Array.from(new Map(children.map((c) => [c!.id, c])).values());
        result.push({
          id: teacher.id,
          name: teacher.name,
          avatar: teacher.avatar,
          email: teacher.email,
          children: uniqueChildren.map((c) => ({ id: c!.id, name: c!.name })),
        });
      }
    }
    return result;
  },

  async createConversationWithInstructor(parentId: string, instructorId: string, childId?: string) {
    const instructorIds = (await this.getChildrenInstructors(parentId)).map((i) => i.id);
    if (!instructorIds.includes(instructorId)) return null;

    const existing = await prisma.conversation.findFirst({
      where: {
        isGroup: false,
        AND: [
          { members: { some: { userId: parentId } } },
          { members: { some: { userId: instructorId } } },
        ],
      },
      include: { members: { include: { user: { select: { id: true, name: true, avatar: true } } } } },
    });
    if (existing) return existing;

    const title = childId ? `Parent-Instructor (Child: ${childId})` : null;
    return prisma.conversation.create({
      data: {
        title,
        isGroup: false,
        members: {
          create: [{ userId: parentId }, { userId: instructorId }],
        },
      },
      include: {
        members: {
          include: {
            user: { select: { id: true, name: true, avatar: true } },
          },
        },
      },
    });
  },

  async linkChild(parentId: string, email?: string, code?: string, categoryId?: string) {
    if (!email && !code) return null;

    let child: { id: string } | null = null;

    if (email) {
      child = await prisma.user.findFirst({
        where: { email, role: 'STUDENT' },
        select: { id: true },
      });
    }

    if (!child && code) {
      const student = await prisma.user.findFirst({
        where: { id: code, role: 'STUDENT' },
        select: { id: true },
      });
      if (student) child = student;
    }

    if (!child) return null;

    const childInclude = { child: { select: { id: true, name: true, email: true } } };

    const existing = await prisma.parentChild.findUnique({
      where: { parentId_childId: { parentId, childId: child.id } },
      include: childInclude,
    });

    const link =
      existing ??
      (await prisma.parentChild.create({
        data: { parentId, childId: child.id },
        include: childInclude,
      }));

    const grade = categoryId?.trim();
    if (grade) {
      await prisma.studentProfile.upsert({
        where: { userId: child.id },
        create: { userId: child.id, grade },
        update: { grade },
      });
    }

    return link;
  },

  async getChildProgress(parentId: string, childId: string) {
    const link = await prisma.parentChild.findUnique({
      where: { parentId_childId: { parentId, childId } },
    });
    if (!link) return null;

    const enrollments = await prisma.enrollment.findMany({
      where: { userId: childId, status: 'ACTIVE' },
      include: {
        course: {
          select: { id: true, title: true, slug: true, thumbnail: true },
        },
      },
    });

    const progressList = await Promise.all(
      enrollments.map(async (e) => {
        const totalLessons = await prisma.lesson.count({
          where: { chapter: { courseId: e.courseId } },
        });
        const completed = await prisma.lessonProgress.count({
          where: {
            userId: childId,
            completed: true,
            lesson: { chapter: { courseId: e.courseId } },
          },
        });
        return {
          ...e,
          totalLessons,
          completedLessons: completed,
          progressPercent: totalLessons > 0 ? (completed / totalLessons) * 100 : 0,
        };
      })
    );

    return progressList;
  },

  async getChildGrades(parentId: string, childId: string) {
    const link = await prisma.parentChild.findUnique({
      where: { parentId_childId: { parentId, childId } },
    });
    if (!link) return null;

    const [examResults, assignmentSubmissions] = await Promise.all([
      prisma.examResult.findMany({
        where: { studentId: childId },
        include: {
          exam: { select: { id: true, title: true } },
        },
      }),
      prisma.assignmentSubmission.findMany({
        where: { studentId: childId },
        include: {
          assignment: { select: { id: true, title: true } },
        },
      }),
    ]);

    return { examResults, assignmentSubmissions };
  },

  async getChildAttendance(parentId: string, childId: string, query: Record<string, unknown>) {
    const link = await prisma.parentChild.findUnique({
      where: { parentId_childId: { parentId, childId } },
    });
    if (!link) return null;

    const classStudent = await prisma.classStudent.findFirst({
      where: { studentId: childId },
      include: { class: true },
    });
    if (!classStudent) return { records: [], class: null };

    const { page, limit, skip } = parsePagination(query);

    const [records, total] = await Promise.all([
      prisma.attendanceRecord.findMany({
        where: { classStudentId: classStudent.id },
        skip,
        take: limit,
        orderBy: { date: 'desc' },
      }),
      prisma.attendanceRecord.count({ where: { classStudentId: classStudent.id } }),
    ]);

    return { data: records, total, page, limit, class: classStudent.class };
  },

  async getChildAchievements(parentId: string, childId: string) {
    const link = await prisma.parentChild.findUnique({
      where: { parentId_childId: { parentId, childId } },
    });
    if (!link) return null;

    const [certificates, completedEnrollments] = await Promise.all([
      prisma.certificate.findMany({
        where: { userId: childId },
        include: {
          course: { select: { id: true, title: true } },
        },
      }),
      prisma.enrollment.findMany({
        where: { userId: childId, status: 'COMPLETED' },
        include: {
          course: { select: { id: true, title: true } },
        },
      }),
    ]);

    return { certificates, completedCourses: completedEnrollments };
  },

  async getChildRecentCompletedLessons(parentId: string, childId: string, limit = 10) {
    const link = await prisma.parentChild.findUnique({
      where: { parentId_childId: { parentId, childId } },
    });
    if (!link) return null;

    const progress = await prisma.lessonProgress.findMany({
      where: { userId: childId, completed: true },
      orderBy: { completedAt: 'desc' },
      take: limit,
      include: {
        lesson: {
          include: {
            chapter: { include: { course: { select: { title: true } } } },
          },
        },
      },
    });

    return progress.map((p) => ({
      lesson: p.lesson,
      course: p.lesson?.chapter?.course,
      completedAt: p.completedAt,
      score: null,
    }));
  },

  async getChildWeeklyStudyTime(parentId: string, childId: string) {
    const link = await prisma.parentChild.findUnique({
      where: { parentId_childId: { parentId, childId } },
    });
    if (!link) return null;

    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const progress = await prisma.lessonProgress.findMany({
      where: { userId: childId, completed: true, completedAt: { gte: weekAgo } },
      include: { lesson: { select: { duration: true } } },
    });

    const byDay: Record<number, number> = { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 0, 6: 0 };
    for (const p of progress) {
      const day = new Date(p.completedAt!).getDay();
      const mins = (p.lesson?.duration ?? 30) / 60;
      byDay[day] = (byDay[day] ?? 0) + mins;
    }
    return [
      { day: 0, hours: Math.round(byDay[0] * 10) / 10 },
      { day: 1, hours: Math.round(byDay[1] * 10) / 10 },
      { day: 2, hours: Math.round(byDay[2] * 10) / 10 },
      { day: 3, hours: Math.round(byDay[3] * 10) / 10 },
      { day: 4, hours: Math.round(byDay[4] * 10) / 10 },
      { day: 5, hours: Math.round(byDay[5] * 10) / 10 },
      { day: 6, hours: Math.round(byDay[6] * 10) / 10 },
    ];
  },

  async getDashboardStats(parentId: string) {
    const children = await prisma.parentChild.findMany({
      where: { parentId },
      include: { child: { select: { id: true } } },
    });
    const childIds = children.map((c) => c.child.id);

    const [enrollments, certificates, attendance] = await Promise.all([
      prisma.enrollment.count({
        where: { userId: { in: childIds }, status: 'ACTIVE' },
      }),
      prisma.certificate.count({
        where: { userId: { in: childIds } },
      }),
      (async () => {
        const classStudents = await prisma.classStudent.findMany({
          where: { studentId: { in: childIds } },
          select: { id: true },
        });
        const csIds = classStudents.map((cs) => cs.id);
        const total = await prisma.attendanceRecord.count({
          where: { classStudentId: { in: csIds } },
        });
        const present = await prisma.attendanceRecord.count({
          where: { classStudentId: { in: csIds }, status: 'present' },
        });
        return total > 0 ? (present / total) * 100 : 0;
      })(),
    ]);

    const gradeAgg = await prisma.assignmentSubmission.aggregate({
      where: { studentId: { in: childIds }, grade: { not: null } },
      _avg: { grade: true },
    });

    return {
      childrenCount: children.length,
      enrolledCourses: enrollments,
      certificates,
      avgAttendance: attendance,
      avgGrade: gradeAgg._avg.grade ?? 0,
    };
  },

  async getRecentActivity(parentId: string, query: Record<string, unknown>) {
    const children = await prisma.parentChild.findMany({
      where: { parentId },
      select: { childId: true },
    });
    const childIds = children.map((c) => c.childId);

    const { limit = 20 } = parsePagination(query);

    const [lessonProgress, examResults] = await Promise.all([
      prisma.lessonProgress.findMany({
        where: { userId: { in: childIds }, completed: true },
        take: limit,
        orderBy: { completedAt: 'desc' },
        include: {
          user: { select: { id: true, name: true } },
          lesson: {
            include: { chapter: { include: { course: { select: { title: true } } } } },
          },
        },
      }),
      prisma.examResult.findMany({
        where: { studentId: { in: childIds } },
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          exam: { select: { title: true } },
        },
      }),
    ]);

    const activities = [
      ...lessonProgress.map((p) => ({
        type: 'lesson_complete',
        user: p.user,
        lesson: p.lesson,
        course: p.lesson?.chapter?.course,
        date: p.completedAt,
      })),
      ...examResults.map((e) => ({
        type: 'exam_result',
        exam: e.exam,
        score: e.score,
        passed: e.passed,
        date: e.createdAt,
      })),
    ]
      .sort((a, b) => (b.date ? new Date(b.date).getTime() : 0) - (a.date ? new Date(a.date).getTime() : 0))
      .slice(0, limit);

    return activities;
  },

  async getUpcomingEvents(parentId: string) {
    const children = await prisma.parentChild.findMany({
      where: { parentId },
      select: { childId: true },
    });
    const childIds = children.map((c) => c.childId);

    const classStudents = await prisma.classStudent.findMany({
      where: { studentId: { in: childIds } },
      include: { class: true },
    });

    const assignments = await prisma.assignment.findMany({
      where: {
        classId: { in: classStudents.map((cs) => cs.classId) },
        dueDate: { gte: new Date() },
      },
      orderBy: { dueDate: 'asc' },
      take: 10,
    });

    const exams = await prisma.exam.findMany({
      where: {
        startDate: { gte: new Date() },
        classId: { in: classStudents.map((cs) => cs.classId) },
      },
      orderBy: { startDate: 'asc' },
      take: 10,
    });

    return { assignments, exams };
  },

  async listConversations(parentId: string, query: Record<string, unknown>) {
    const { page, limit, skip } = parsePagination(query);

    const [conversations, total] = await Promise.all([
      prisma.conversation.findMany({
        where: { members: { some: { userId: parentId } } },
        skip,
        take: limit,
        orderBy: { updatedAt: 'desc' },
        include: {
          members: {
            include: {
              user: { select: { id: true, name: true, avatar: true } },
            },
          },
          messages: {
            take: 1,
            orderBy: { createdAt: 'desc' },
            select: { content: true, createdAt: true },
          },
        },
      }),
      prisma.conversation.count({
        where: { members: { some: { userId: parentId } } },
      }),
    ]);

    return { data: conversations, total, page, limit };
  },

  async getConversationMessages(conversationId: string, parentId: string, query: Record<string, unknown>) {
    const member = await prisma.conversationMember.findUnique({
      where: { conversationId_userId: { conversationId, userId: parentId } },
    });
    if (!member) return null;

    const { page, limit, skip } = parsePagination(query);

    const [messages, total] = await Promise.all([
      prisma.message.findMany({
        where: { conversationId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          sender: { select: { id: true, name: true, avatar: true } },
        },
      }),
      prisma.message.count({ where: { conversationId } }),
    ]);

    await prisma.conversationMember.update({
      where: { conversationId_userId: { conversationId, userId: parentId } },
      data: { unreadCount: 0 },
    });

    return { data: messages.reverse(), total, page, limit };
  },

  async sendMessage(conversationId: string, parentId: string, content: string, attachmentUrl?: string) {
    const member = await prisma.conversationMember.findUnique({
      where: { conversationId_userId: { conversationId, userId: parentId } },
      include: { conversation: { include: { members: true } } },
    });
    if (!member) return null;

    const otherMember = member.conversation.members.find((m) => m.userId !== parentId);
    const receiverId = otherMember?.userId ?? null;

    const message = await prisma.message.create({
      data: {
        conversationId,
        senderId: parentId,
        receiverId,
        content,
        attachmentUrl: attachmentUrl ?? null,
      },
      include: {
        sender: { select: { id: true, name: true, avatar: true } },
      },
    });

    if (otherMember) {
      await prisma.conversationMember.update({
        where: { conversationId_userId: { conversationId, userId: otherMember.userId } },
        data: { unreadCount: { increment: 1 } },
      });
    }

    return message;
  },

  async getProfile(parentId: string) {
    return prisma.user.findUnique({
      where: { id: parentId },
      select: {
        id: true,
        name: true,
        email: true,
        avatar: true,
        phone: true,
        city: true,
        country: true,
        parentProfile: true,
      },
    });
  },

  async updateProfile(
    parentId: string,
    data: { name?: string; phone?: string; city?: string; country?: string; relationship?: string; address?: string }
  ) {
    const { relationship, address, ...userData } = data;

    await prisma.$transaction([
      prisma.user.update({
        where: { id: parentId },
        data: userData,
      }),
      prisma.parentProfile.upsert({
        where: { userId: parentId },
        create: {
          userId: parentId,
          relationship: relationship ?? null,
          address: address ?? null,
        },
        update: {
          ...(relationship !== undefined && { relationship }),
          ...(address !== undefined && { address }),
        },
      }),
    ]);

    return parentService.getProfile(parentId);
  },

  async updateNotificationSettings(
    parentId: string,
    data: { email?: boolean; push?: boolean; inApp?: boolean; settings?: Record<string, unknown> }
  ) {
    return prisma.notificationSetting.upsert({
      where: { userId: parentId },
      create: {
        userId: parentId,
        email: data.email ?? true,
        push: data.push ?? true,
        inApp: data.inApp ?? true,
        settings: data.settings ? JSON.stringify(data.settings) : undefined,
      },
      update: {
        ...(data.email !== undefined && { email: data.email }),
        ...(data.push !== undefined && { push: data.push }),
        ...(data.inApp !== undefined && { inApp: data.inApp }),
        ...(data.settings !== undefined && { settings: JSON.stringify(data.settings) }),
      },
    });
  },

  async getNotificationSettings(parentId: string) {
    let settings = await prisma.notificationSetting.findUnique({
      where: { userId: parentId },
    });
    if (!settings) {
      settings = await prisma.notificationSetting.create({
        data: { userId: parentId, email: true, push: true, inApp: true },
      });
    }
    let parsedSettings: Record<string, unknown> = {};
    if (settings.settings) {
      try {
        parsedSettings = JSON.parse(settings.settings) as Record<string, unknown>;
      } catch {
        parsedSettings = {};
      }
    }
    return { ...settings, parsedSettings };
  },

  async verifyChildLink(parentId: string, childId: string) {
    return prisma.parentChild.findUnique({
      where: { parentId_childId: { parentId, childId } },
    });
  },

  async getChildPayments(parentId: string, childId: string, query: Record<string, unknown>) {
    const link = await this.verifyChildLink(parentId, childId);
    if (!link) return null;

    const { page, limit, skip } = parsePagination(query);
    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where: { userId: childId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          items: {
            select: {
              id: true,
              title: true,
              price: true,
              quantity: true,
              course: { select: { id: true, title: true, slug: true } },
            },
          },
        },
      }),
      prisma.order.count({ where: { userId: childId } }),
    ]);

    return { data: orders, total, page, limit };
  },

  async getUpcomingClasses(parentId: string) {
    const children = await prisma.parentChild.findMany({
      where: { parentId },
      include: { child: { select: { id: true, name: true } } },
    });
    const childIds = children.map((c) => c.childId);
    const childMap = Object.fromEntries(children.map((c) => [c.childId, c.child]));

    const classStudents = await prisma.classStudent.findMany({
      where: { studentId: { in: childIds } },
      include: {
        class: {
          select: {
            id: true,
            name: true,
            nameAr: true,
            subject: true,
            schedule: true,
            teacherId: true,
            teacher: { select: { id: true, name: true } },
          },
        },
      },
    });

    const classIds = [...new Set(classStudents.map((cs) => cs.classId))];
    const teacherIds = [...new Set(classStudents.map((cs) => cs.class.teacherId))];

    const scheduleSlots = await prisma.schedule.findMany({
      where: {
        OR: [
          ...(classIds.length ? [{ classId: { in: classIds } }] : []),
          ...(teacherIds.length ? [{ teacherId: { in: teacherIds } }] : []),
        ],
      },
      orderBy: [{ day: 'asc' }, { startTime: 'asc' }],
    });

    const dayOrder = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const todayIdx = new Date().getDay();

    const classes = classStudents.flatMap((cs) => {
      const cls = cs.class;
      const child = childMap[cs.studentId];
      const slots = scheduleSlots.filter(
        (s) => s.classId === cls.id || (s.teacherId === cls.teacherId && !s.classId)
      );

      if (slots.length === 0 && cls.schedule) {
        try {
          const parsed = JSON.parse(cls.schedule) as Array<{
            day?: string;
            startTime?: string;
            endTime?: string;
            subject?: string;
          }>;
          if (Array.isArray(parsed)) {
            return parsed.map((slot) => ({
              type: 'class' as const,
              classId: cls.id,
              className: cls.name,
              classNameAr: cls.nameAr,
              subject: slot.subject || cls.subject,
              day: slot.day || '',
              startTime: slot.startTime || '',
              endTime: slot.endTime || '',
              teacher: cls.teacher,
              child: child ? { id: child.id, name: child.name } : null,
            }));
          }
        } catch {
          /* ignore invalid schedule JSON */
        }
      }

      return slots.map((slot) => ({
        type: 'class' as const,
        classId: cls.id,
        className: cls.name,
        classNameAr: cls.nameAr,
        subject: slot.subject || cls.subject,
        day: slot.day,
        startTime: slot.startTime,
        endTime: slot.endTime,
        room: slot.room,
        teacher: cls.teacher,
        child: child ? { id: child.id, name: child.name } : null,
        dayIndex: dayOrder.indexOf(String(slot.day).toLowerCase()),
      }));
    });

    const sorted = classes.sort((a, b) => {
      const aIdx = 'dayIndex' in a && typeof a.dayIndex === 'number' ? a.dayIndex : dayOrder.indexOf(String(a.day).toLowerCase());
      const bIdx = 'dayIndex' in b && typeof b.dayIndex === 'number' ? b.dayIndex : dayOrder.indexOf(String(b.day).toLowerCase());
      const aDist = aIdx >= todayIdx ? aIdx - todayIdx : aIdx + 7 - todayIdx;
      const bDist = bIdx >= todayIdx ? bIdx - todayIdx : bIdx + 7 - todayIdx;
      if (aDist !== bDist) return aDist - bDist;
      return String(a.startTime).localeCompare(String(b.startTime));
    });

    return sorted;
  },

  async getWhatsAppSupport(parentId: string) {
    const user = await prisma.user.findUnique({
      where: { id: parentId },
      select: { tenantId: true },
    });
    if (!user?.tenantId) return { whatsapp: null, stickyEnabled: false };

    const tenant = await prisma.tenant.findUnique({
      where: { id: user.tenantId },
      select: { whatsapp: true, generalSettings: true },
    });

    let stickyEnabled = false;
    if (tenant?.generalSettings) {
      try {
        const gs = JSON.parse(tenant.generalSettings) as { sticky_whatsapp_enabled?: boolean };
        stickyEnabled = gs.sticky_whatsapp_enabled === true;
      } catch {
        stickyEnabled = false;
      }
    }

    return { whatsapp: tenant?.whatsapp ?? null, stickyEnabled };
  },

  async getChildFullReport(parentId: string, childId: string) {
    const link = await this.verifyChildLink(parentId, childId);
    if (!link) return null;

    const child = await prisma.user.findUnique({
      where: { id: childId },
      select: { id: true, name: true, email: true, avatar: true },
    });

    const [examResults, comprehensiveExamResults, courseExamSubs, classStudents, enrollments] =
      await Promise.all([
        prisma.examResult.findMany({
          where: { studentId: childId },
          orderBy: { createdAt: 'desc' },
          include: {
            exam: {
              select: {
                id: true,
                title: true,
                titleAr: true,
                passingScore: true,
                course: { select: { id: true, title: true, titleAr: true } },
                class: { select: { id: true, name: true, nameAr: true } },
              },
            },
          },
        }),
        prisma.comprehensiveExamResult.findMany({
          where: { studentId: childId },
          orderBy: { createdAt: 'desc' },
          include: {
            comprehensiveExam: {
              select: {
                id: true,
                title: true,
                titleAr: true,
                passingScore: true,
                course: { select: { id: true, title: true, titleAr: true } },
              },
            },
          },
        }),
        prisma.courseAssignmentSubmission.findMany({
          where: { studentId: childId, assignment: { kind: 'exam' } },
          orderBy: { submittedAt: 'desc' },
          include: {
            assignment: {
              select: {
                id: true,
                title: true,
                titleAr: true,
                totalPoints: true,
                passingScore: true,
                course: { select: { id: true, title: true, titleAr: true } },
              },
            },
          },
        }),
        prisma.classStudent.findMany({
          where: { studentId: childId },
          select: {
            id: true,
            classId: true,
            class: { select: { id: true, name: true, nameAr: true } },
          },
        }),
        prisma.enrollment.findMany({
          where: { userId: childId, status: { in: ['ACTIVE', 'COMPLETED'] } },
          select: { courseId: true },
        }),
      ]);

    const exams = [
      ...examResults.map((r) => ({
        id: r.id,
        type: 'exam' as const,
        title: r.exam?.titleAr || r.exam?.title || '',
        titleEn: r.exam?.title || '',
        context:
          r.exam?.course?.titleAr ||
          r.exam?.course?.title ||
          r.exam?.class?.nameAr ||
          r.exam?.class?.name ||
          '',
        score: Number(r.score),
        maxScore: 100,
        passed: r.passed,
        submittedAt: r.createdAt,
      })),
      ...comprehensiveExamResults.map((r) => ({
        id: r.id,
        type: 'comprehensive' as const,
        title: r.comprehensiveExam?.titleAr || r.comprehensiveExam?.title || '',
        titleEn: r.comprehensiveExam?.title || '',
        context:
          r.comprehensiveExam?.course?.titleAr || r.comprehensiveExam?.course?.title || '',
        score: Number(r.score),
        maxScore: 100,
        passed: r.passed,
        submittedAt: r.createdAt,
      })),
      ...courseExamSubs.map((s) => {
        const maxScore = Number(s.assignment?.totalPoints ?? 100);
        const score = s.grade != null ? Number(s.grade) : null;
        const passing = s.assignment?.passingScore != null ? Number(s.assignment.passingScore) : null;
        return {
          id: s.id,
          type: 'course-exam' as const,
          title: s.assignment?.titleAr || s.assignment?.title || '',
          titleEn: s.assignment?.title || '',
          context: s.assignment?.course?.titleAr || s.assignment?.course?.title || '',
          score,
          maxScore,
          passed: score != null && passing != null ? score >= passing : null,
          submittedAt: s.submittedAt,
        };
      }),
    ].sort(
      (a, b) => new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime()
    );

    const courseIds = enrollments.map((e) => e.courseId);
    const videoLessons =
      courseIds.length === 0
        ? []
        : await prisma.lesson.findMany({
            where: {
              chapter: { courseId: { in: courseIds } },
              type: 'VIDEO',
              isPublished: true,
            },
            orderBy: [{ chapter: { order: 'asc' } }, { order: 'asc' }],
            select: {
              id: true,
              title: true,
              titleAr: true,
              duration: true,
              chapter: {
                select: {
                  id: true,
                  title: true,
                  titleAr: true,
                  course: { select: { id: true, title: true, titleAr: true } },
                },
              },
            },
          });

    const lessonIds = videoLessons.map((l) => l.id);
    const progressRows =
      lessonIds.length === 0
        ? []
        : await prisma.lessonProgress.findMany({
            where: { userId: childId, lessonId: { in: lessonIds } },
            select: {
              lessonId: true,
              completed: true,
              watchTime: true,
              completedAt: true,
            },
          });
    const progressMap = new Map(progressRows.map((p) => [p.lessonId, p]));

    const videos = videoLessons.map((l) => {
      const p = progressMap.get(l.id);
      const watched = Boolean(p?.completed) || (p?.watchTime ?? 0) > 0;
      return {
        id: l.id,
        title: l.titleAr || l.title,
        titleEn: l.title,
        course: l.chapter?.course?.titleAr || l.chapter?.course?.title || '',
        chapter: l.chapter?.titleAr || l.chapter?.title || '',
        duration: l.duration,
        watched,
        completed: Boolean(p?.completed),
        watchTime: p?.watchTime ?? 0,
        completedAt: p?.completedAt ?? null,
      };
    });

    const csIds = classStudents.map((cs) => cs.id);
    const attendanceRecords =
      csIds.length === 0
        ? []
        : await prisma.attendanceRecord.findMany({
            where: { classStudentId: { in: csIds } },
            orderBy: { date: 'desc' },
            take: 200,
          });
    const csToClass = Object.fromEntries(
      classStudents.map((cs) => [cs.id, cs.class])
    );
    const attendance = attendanceRecords.map((r) => ({
      id: r.id,
      date: r.date,
      status: r.status,
      className:
        csToClass[r.classStudentId]?.nameAr ||
        csToClass[r.classStudentId]?.name ||
        '',
    }));
    const presentCount = attendance.filter((a) => a.status === 'present').length;
    const lateCount = attendance.filter((a) => a.status === 'late').length;
    const absentCount = attendance.filter((a) => a.status === 'absent').length;
    const attendanceSummary = {
      total: attendance.length,
      present: presentCount,
      late: lateCount,
      absent: absentCount,
      rate:
        attendance.length > 0
          ? Math.round(((presentCount + lateCount) / attendance.length) * 100)
          : 0,
    };

    const classIds = [...new Set(classStudents.map((c) => c.classId))];
    const homeworkCourseIds = courseIds;

    const [classHw, courseHw, classHwSubs, courseHwSubs] = await Promise.all([
      classIds.length
        ? prisma.assignment.findMany({
            where: { classId: { in: classIds }, status: 'active' },
            orderBy: { dueDate: 'desc' },
            select: {
              id: true,
              title: true,
              dueDate: true,
              totalPoints: true,
              class: { select: { name: true, nameAr: true } },
            },
          })
        : Promise.resolve([]),
      homeworkCourseIds.length
        ? prisma.courseAssignment.findMany({
            where: {
              courseId: { in: homeworkCourseIds },
              kind: 'assignment',
              status: 'active',
            },
            orderBy: { dueDate: 'desc' },
            select: {
              id: true,
              title: true,
              titleAr: true,
              dueDate: true,
              totalPoints: true,
              course: { select: { title: true, titleAr: true } },
            },
          })
        : Promise.resolve([]),
      prisma.assignmentSubmission.findMany({
        where: { studentId: childId },
        select: {
          assignmentId: true,
          submittedAt: true,
          grade: true,
          feedback: true,
        },
      }),
      prisma.courseAssignmentSubmission.findMany({
        where: { studentId: childId, assignment: { kind: 'assignment' } },
        select: {
          assignmentId: true,
          submittedAt: true,
          grade: true,
          feedback: true,
        },
      }),
    ]);

    const classSubMap = new Map(classHwSubs.map((s) => [s.assignmentId, s]));
    const courseSubMap = new Map(courseHwSubs.map((s) => [s.assignmentId, s]));

    const homework = [
      ...classHw.map((a) => {
        const sub = classSubMap.get(a.id);
        return {
          id: a.id,
          type: 'class' as const,
          title: a.title,
          titleEn: a.title,
          context: a.class?.nameAr || a.class?.name || '',
          dueDate: a.dueDate,
          totalPoints: Number(a.totalPoints ?? 100),
          submitted: Boolean(sub),
          submittedAt: sub?.submittedAt ?? null,
          grade: sub?.grade != null ? Number(sub.grade) : null,
          feedback: sub?.feedback ?? null,
        };
      }),
      ...courseHw.map((a) => {
        const sub = courseSubMap.get(a.id);
        return {
          id: a.id,
          type: 'course' as const,
          title: a.titleAr || a.title,
          titleEn: a.title,
          context: a.course?.titleAr || a.course?.title || '',
          dueDate: a.dueDate,
          totalPoints: Number(a.totalPoints ?? 100),
          submitted: Boolean(sub),
          submittedAt: sub?.submittedAt ?? null,
          grade: sub?.grade != null ? Number(sub.grade) : null,
          feedback: sub?.feedback ?? null,
        };
      }),
    ].sort((a, b) => {
      const ad = a.dueDate ? new Date(a.dueDate).getTime() : 0;
      const bd = b.dueDate ? new Date(b.dueDate).getTime() : 0;
      return bd - ad;
    });

    const videosWatched = videos.filter((v) => v.watched).length;
    const homeworkDone = homework.filter((h) => h.submitted).length;

    return {
      child,
      summary: {
        examsCount: exams.length,
        examsPassed: exams.filter((e) => e.passed === true).length,
        avgExamScore:
          exams.filter((e) => e.score != null).length > 0
            ? Math.round(
                exams
                  .filter((e) => e.score != null)
                  .reduce((sum, e) => {
                    const pct =
                      e.maxScore && e.maxScore !== 100
                        ? ((e.score as number) / e.maxScore) * 100
                        : (e.score as number);
                    return sum + pct;
                  }, 0) / exams.filter((e) => e.score != null).length
              )
            : null,
        videosTotal: videos.length,
        videosWatched,
        attendanceRate: attendanceSummary.rate,
        homeworkTotal: homework.length,
        homeworkDone,
      },
      exams,
      videos,
      attendance: { summary: attendanceSummary, records: attendance },
      homework,
    };
  },

  async exportChildReport(
    parentId: string,
    childId: string,
    type: 'progress' | 'attendance' | 'grades' | 'summary'
  ) {
    const link = await this.verifyChildLink(parentId, childId);
    if (!link) return null;

    const child = await prisma.user.findUnique({
      where: { id: childId },
      select: { name: true, email: true },
    });

    const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines: string[] = [];

    if (type === 'progress' || type === 'summary') {
      const progress = await this.getChildProgress(parentId, childId);
      lines.push('Course,Completed Lessons,Total Lessons,Progress %');
      for (const p of progress || []) {
        lines.push(
          [escape(p.course?.title), p.completedLessons, p.totalLessons, Math.round(p.progressPercent ?? 0)].join(',')
        );
      }
      if (type === 'progress') return { csv: lines.join('\n'), filename: `progress-${childId}.csv` };
      lines.push('');
    }

    if (type === 'attendance' || type === 'summary') {
      const att = await this.getChildAttendance(parentId, childId, { limit: '500', page: '1' });
      lines.push('Date,Status');
      for (const r of att?.data || []) {
        lines.push([escape(new Date(r.date).toISOString().slice(0, 10)), escape(r.status)].join(','));
      }
      if (type === 'attendance') return { csv: lines.join('\n'), filename: `attendance-${childId}.csv` };
      lines.push('');
    }

    if (type === 'grades' || type === 'summary') {
      const grades = await this.getChildGrades(parentId, childId);
      lines.push('Type,Title,Score,Feedback');
      for (const e of grades?.examResults || []) {
        lines.push(['Exam', escape(e.exam?.title), e.score, ''].join(','));
      }
      for (const a of grades?.assignmentSubmissions || []) {
        lines.push(['Assignment', escape(a.assignment?.title), a.grade ?? '', escape(a.feedback)].join(','));
      }
      if (type === 'grades') return { csv: lines.join('\n'), filename: `grades-${childId}.csv` };
    }

    const header = [`Student: ${child?.name ?? childId}`, `Email: ${child?.email ?? ''}`, `Generated: ${new Date().toISOString()}`, ''];
    return { csv: [...header, ...lines].join('\n'), filename: `summary-${childId}.csv` };
  },

  async getChildCertificateForDownload(parentId: string, childId: string, certId: string) {
    const link = await this.verifyChildLink(parentId, childId);
    if (!link) return null;

    const cert = await prisma.certificate.findUnique({
      where: { id: certId },
      include: {
        user: { select: { id: true, name: true, email: true } },
        course: {
          select: { id: true, title: true, titleAr: true, instructor: { select: { name: true } } },
        },
        template: true,
      },
    });

    if (!cert || cert.userId !== childId) return null;
    if (!cert.template?.imageUrl) {
      const defaultTemplate = await prisma.certificateTemplate.findFirst({ where: { isDefault: true } });
      if (defaultTemplate?.imageUrl) {
        return { ...cert, template: defaultTemplate, templateId: defaultTemplate.id };
      }
    }
    return cert;
  },
};
