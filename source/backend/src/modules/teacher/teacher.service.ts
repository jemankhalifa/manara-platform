import prisma from '../../config/database';
import { parsePagination } from '../../utils/helpers';

export interface CreateClassInput {
  name: string;
  nameAr?: string;
  subject?: string;
  maxStudents?: number;
  schedule?: Record<string, unknown>;
  status?: string;
}

export interface UpdateClassInput extends Partial<CreateClassInput> {}

export interface CreateAssignmentInput {
  title: string;
  description?: string;
  classId: string;
  dueDate?: string;
  totalPoints?: number;
  status?: string;
}

export interface UpdateAssignmentInput extends Partial<Omit<CreateAssignmentInput, 'classId'>> {}

export interface CreateExamInput {
  title: string;
  titleAr?: string;
  classId?: string;
  instructions?: string;
  duration?: number;
  maxAttempts?: number;
  passingScore?: number;
  status?: string;
  startDate?: string;
  endDate?: string;
}

export interface UpdateExamInput extends Partial<CreateExamInput> {}

export interface CreateScheduleInput {
  day: string;
  startTime: string;
  endTime: string;
  subject?: string;
  room?: string;
  classId?: string;
}

export interface UpdateScheduleInput extends Partial<CreateScheduleInput> {}

export interface GradeSubmissionInput {
  grade?: number;
  feedback?: string;
}

export interface CreateEvaluationInput {
  studentId: string;
  classId?: string;
  courseId?: string;
  title: string;
  criteria?: Record<string, unknown>;
  score?: number;
  comments?: string;
  period?: string;
}

export interface UpdateEvaluationInput extends Partial<Omit<CreateEvaluationInput, 'studentId'>> {}

export interface RecordAttendanceInput {
  classStudentId: string;
  date: string;
  status: string;
}

export interface UpdateTeacherProfileInput {
  name?: string;
  email?: string;
  phone?: string;
  bio?: string;
  specialty?: string;
  subject?: string;
  experience?: string;
  maxStudents?: number;
  website?: string;
  twitter?: string;
}

export interface UpdateNotificationSettingsInput {
  email?: boolean;
  push?: boolean;
  inApp?: boolean;
  settings?: Record<string, unknown>;
}

async function getStudentUserMap(studentIds: string[]) {
  if (studentIds.length === 0) return new Map();
  const users = await prisma.user.findMany({
    where: { id: { in: studentIds } },
    select: { id: true, name: true, email: true, avatar: true },
  });
  return new Map(users.map((u) => [u.id, u]));
}

async function recordTeacherStudentSnapshot(teacherId: string, studentCount: number) {
  const profile = await prisma.teacherProfile.findUnique({
    where: { userId: teacherId },
  });
  if (!profile) return;

  await prisma.teacherStudentSnapshot.create({
    data: {
      teacherProfileId: profile.id,
      studentCount,
    },
  });

  if (studentCount > profile.peakStudents) {
    await prisma.teacherProfile.update({
      where: { id: profile.id },
      data: { peakStudents: studentCount },
    });
  }
}

export const teacherService = {
  async getDashboardStats(teacherId: string) {
    const [classesCount, studentsCount, assignmentsDue, submissions] = await Promise.all([
      prisma.class.count({ where: { teacherId } }),
      prisma.classStudent.count({
        where: { class: { teacherId } },
      }),
      prisma.assignment.count({
        where: {
          creatorId: teacherId,
          dueDate: { gte: new Date(), not: null },
          status: 'active',
        },
      }),
      prisma.assignmentSubmission.findMany({
        where: { assignment: { creatorId: teacherId } },
        select: { grade: true },
        take: 1000,
      }),
    ]);

    const grades = submissions.filter((s) => s.grade != null).map((s) => s.grade!);
    const averageScore =
      grades.length > 0 ? grades.reduce((a, b) => a + b, 0) / grades.length : 0;

    return {
      classesCount,
      studentsCount,
      assignmentsDue,
      averageScore: Math.round(averageScore * 100) / 100,
    };
  },

  async getTodaySchedule(teacherId: string) {
    const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const today = days[new Date().getDay()];

    return prisma.schedule.findMany({
      where: { teacherId, day: today },
      orderBy: { startTime: 'asc' },
    });
  },

  async getRecentSubmissions(teacherId: string, limit = 10) {
    const submissions = await prisma.assignmentSubmission.findMany({
      where: { assignment: { creatorId: teacherId } },
      orderBy: { submittedAt: 'desc' },
      take: limit,
      include: {
        assignment: {
          select: { id: true, title: true, classId: true },
        },
      },
    });

    const studentIds = [...new Set(submissions.map((s) => s.studentId))];
    const userMap = await getStudentUserMap(studentIds);

    return submissions.map((s) => ({
      ...s,
      student: userMap.get(s.studentId) ?? null,
    }));
  },

  async listClasses(teacherId: string, query: Record<string, unknown>) {
    const { page, limit, skip } = parsePagination(query);

    const [classes, total] = await Promise.all([
      prisma.class.findMany({
        where: { teacherId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: {
            select: { students: true, assignments: true },
          },
        },
      }),
      prisma.class.count({ where: { teacherId } }),
    ]);

    return { data: classes, total, page, limit };
  },

  async createClass(teacherId: string, input: CreateClassInput) {
    return prisma.class.create({
      data: {
        name: input.name,
        nameAr: input.nameAr,
        subject: input.subject,
        teacherId,
        maxStudents: input.maxStudents ?? 30,
        status: input.status ?? 'active',
        schedule: input.schedule !== undefined ? JSON.stringify(input.schedule) : undefined,
      },
    });
  },

  async getClassById(id: string, teacherId: string) {
    const cls = await prisma.class.findFirst({
      where: { id, teacherId },
      include: {
        students: true,
        assignments: {
          orderBy: { createdAt: 'desc' },
          take: 20,
        },
        _count: { select: { students: true, assignments: true } },
      },
    });
    if (!cls) return null;

    const studentIds = cls.students.map((s) => s.studentId);
    const userMap = await getStudentUserMap(studentIds);

    const studentsWithUser = cls.students.map((s) => ({
      ...s,
      student: userMap.get(s.studentId) ?? null,
    }));

    const schedule = await prisma.schedule.findMany({
      where: { teacherId, classId: id },
    });

    return {
      ...cls,
      students: studentsWithUser,
      schedule,
    };
  },

  async updateClass(id: string, teacherId: string, input: UpdateClassInput) {
    const cls = await prisma.class.findFirst({
      where: { id, teacherId },
    });
    if (!cls) return null;

    const { schedule, ...rest } = input;
    return prisma.class.update({
      where: { id },
      data: {
        ...rest,
        ...(schedule !== undefined && { schedule: JSON.stringify(schedule) }),
      },
    });
  },

  async deleteClass(id: string, teacherId: string) {
    const cls = await prisma.class.findFirst({
      where: { id, teacherId },
    });
    if (!cls) return null;

    await prisma.class.delete({ where: { id } });
    return true;
  },

  async addStudentToClass(classId: string, studentId: string, teacherId: string) {
    const cls = await prisma.class.findFirst({
      where: { id: classId, teacherId },
    });
    if (!cls) return null;

    const existing = await prisma.classStudent.findUnique({
      where: { classId_studentId: { classId, studentId } },
    });
    if (existing) return existing;

    const classStudent = await prisma.classStudent.create({
      data: { classId, studentId },
    });

    const studentCount = await prisma.classStudent.count({
      where: { class: { teacherId } },
    });
    await recordTeacherStudentSnapshot(teacherId, studentCount);

    return classStudent;
  },

  async removeStudentFromClass(classId: string, studentId: string, teacherId: string) {
    const cls = await prisma.class.findFirst({
      where: { id: classId, teacherId },
    });
    if (!cls) return null;

    await prisma.classStudent.deleteMany({
      where: { classId, studentId },
    });

    const studentCount = await prisma.classStudent.count({
      where: { class: { teacherId } },
    });
    await recordTeacherStudentSnapshot(teacherId, studentCount);

    return true;
  },

  async listStudents(teacherId: string, query: Record<string, unknown>) {
    const { page, limit, skip } = parsePagination(query);

    const classStudents = await prisma.classStudent.findMany({
      where: { class: { teacherId } },
      include: { class: { select: { id: true, name: true } } },
    });

    const uniqueStudentIds = [...new Set(classStudents.map((cs) => cs.studentId))];
    const userMap = await getStudentUserMap(uniqueStudentIds);

    const studentMap = new Map<
      string,
      { user: (typeof userMap extends Map<string, infer V> ? V : never); classes: { id: string; name: string | null }[] }
    >();

    for (const cs of classStudents) {
      const user = userMap.get(cs.studentId);
      if (!user) continue;
      if (!studentMap.has(cs.studentId)) {
        studentMap.set(cs.studentId, { user, classes: [] });
      }
      const entry = studentMap.get(cs.studentId)!;
      if (cs.class && !entry.classes.some((c) => c.id === cs.class.id)) {
        entry.classes.push({ id: cs.class.id, name: cs.class.name });
      }
    }

    const students = Array.from(studentMap.values());
    const total = students.length;
    const paginated = students.slice(skip, skip + limit);

    return { data: paginated, total, page, limit };
  },

  async listAssignments(teacherId: string, query: Record<string, unknown>) {
    const { page, limit, skip } = parsePagination(query);

    const [assignments, total] = await Promise.all([
      prisma.assignment.findMany({
        where: { creatorId: teacherId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          class: { select: { id: true, name: true, nameAr: true, maxStudents: true } },
          _count: { select: { submissions: true } },
        },
      }),
      prisma.assignment.count({ where: { creatorId: teacherId } }),
    ]);

    return { data: assignments, total, page, limit };
  },

  async createAssignment(teacherId: string, input: CreateAssignmentInput) {
    const cls = await prisma.class.findFirst({
      where: { id: input.classId, teacherId },
    });
    if (!cls) return null;

    return prisma.assignment.create({
      data: {
        title: input.title,
        description: input.description,
        classId: input.classId,
        creatorId: teacherId,
        dueDate: input.dueDate ? new Date(input.dueDate) : null,
        totalPoints: input.totalPoints ?? 100,
        status: input.status ?? 'active',
      },
    });
  },

  async getAssignmentById(id: string, teacherId: string) {
    const assignment = await prisma.assignment.findFirst({
      where: { id, creatorId: teacherId },
      include: {
        class: { select: { id: true, name: true } },
        submissions: {
          include: {},
        },
      },
    });
    if (!assignment) return null;

    const studentIds = assignment.submissions.map((s) => s.studentId);
    const userMap = await getStudentUserMap(studentIds);

    const submissionsWithStudent = assignment.submissions.map((s) => ({
      ...s,
      student: userMap.get(s.studentId) ?? null,
    }));

    return {
      ...assignment,
      submissions: submissionsWithStudent,
    };
  },

  async updateAssignment(id: string, teacherId: string, input: UpdateAssignmentInput) {
    const assignment = await prisma.assignment.findFirst({
      where: { id, creatorId: teacherId },
    });
    if (!assignment) return null;

    return prisma.assignment.update({
      where: { id },
      data: {
        ...input,
        dueDate: input.dueDate !== undefined ? (input.dueDate ? new Date(input.dueDate) : null) : undefined,
      },
    });
  },

  async deleteAssignment(id: string, teacherId: string) {
    const assignment = await prisma.assignment.findFirst({
      where: { id, creatorId: teacherId },
    });
    if (!assignment) return null;

    await prisma.assignment.delete({ where: { id } });
    return true;
  },

  async gradeSubmission(
    assignmentId: string,
    studentId: string,
    educatorId: string,
    input: GradeSubmissionInput,
  ) {
    const assignment = await prisma.assignment.findFirst({
      where: { id: assignmentId, creatorId: educatorId },
    });
    if (!assignment) return null;

    const result = await prisma.assignmentSubmission.upsert({
      where: { assignmentId_studentId: { assignmentId, studentId } },
      create: {
        assignmentId,
        studentId,
        grade: input.grade ?? null,
        feedback: input.feedback ?? null,
        gradedAt: new Date(),
      },
      update: {
        grade: input.grade ?? undefined,
        feedback: input.feedback ?? undefined,
        gradedAt: new Date(),
      },
    });

    const grade = input.grade ?? result.grade;
    if (grade != null) {
      import('../../services/notification.service').then(({ notifyAssignmentGraded, notifyParentChildGrade }) => {
        notifyAssignmentGraded(studentId, assignment.title, grade, 'ar').catch(() => {});
        prisma.parentChild.findMany({
          where: { childId: studentId },
          include: { child: { select: { name: true } } },
        }).then((pcs) => {
          for (const pc of pcs) {
            notifyParentChildGrade(pc.parentId, pc.child.name, assignment.title, grade, 'ar').catch(() => {});
          }
        }).catch(() => {});
      }).catch(() => {});
    }

    return result;
  },

  async listExams(teacherId: string, query: Record<string, unknown>) {
    const { page, limit, skip } = parsePagination(query);

    const [exams, total] = await Promise.all([
      prisma.exam.findMany({
        where: { creatorId: teacherId },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          class: { select: { id: true, name: true } },
          _count: { select: { results: true } },
        },
      }),
      prisma.exam.count({ where: { creatorId: teacherId } }),
    ]);

    return { data: exams, total, page, limit };
  },

  async createExam(teacherId: string, input: CreateExamInput) {
    if (input.classId) {
      const cls = await prisma.class.findFirst({
        where: { id: input.classId, teacherId },
      });
      if (!cls) return null;
    }

    return prisma.exam.create({
      data: {
        title: input.title,
        titleAr: input.titleAr,
        classId: input.classId ?? null,
        creatorId: teacherId,
        instructions: input.instructions,
        duration: input.duration ?? 60,
        maxAttempts: input.maxAttempts ?? 1,
        passingScore: input.passingScore ?? 60,
        status: input.status ?? 'draft',
        startDate: input.startDate ? new Date(input.startDate) : null,
        endDate: input.endDate ? new Date(input.endDate) : null,
      },
    });
  },

  async getExamById(id: string, teacherId: string) {
    const exam = await prisma.exam.findFirst({
      where: { id, creatorId: teacherId },
      include: {
        class: { select: { id: true, name: true } },
        results: true,
        questions: true,
      },
    });
    return exam;
  },

  async getWeeklySchedule(teacherId: string) {
    return prisma.schedule.findMany({
      where: { teacherId },
      orderBy: [{ day: 'asc' }, { startTime: 'asc' }],
    });
  },

  async createScheduleSlot(teacherId: string, input: CreateScheduleInput) {
    return prisma.schedule.create({
      data: {
        teacherId,
        day: input.day,
        startTime: input.startTime,
        endTime: input.endTime,
        subject: input.subject,
        room: input.room,
        classId: input.classId ?? null,
      },
    });
  },

  async updateScheduleSlot(id: string, educatorId: string, input: UpdateScheduleInput) {
    const slot = await prisma.schedule.findFirst({
      where: { id, teacherId: educatorId },
    });
    if (!slot) return null;

    return prisma.schedule.update({
      where: { id },
      data: {
        day: input.day,
        startTime: input.startTime,
        endTime: input.endTime,
        subject: input.subject,
        room: input.room,
        classId: input.classId !== undefined ? (input.classId ?? null) : undefined,
      },
    });
  },

  async deleteScheduleSlot(id: string, educatorId: string) {
    const slot = await prisma.schedule.findFirst({
      where: { id, teacherId: educatorId },
    });
    if (!slot) return null;

    await prisma.schedule.delete({ where: { id } });
    return true;
  },

  async getClassAttendance(classId: string, educatorId: string, date?: string) {
    const cls = await prisma.class.findFirst({
      where: { id: classId, teacherId: educatorId },
      include: {
        students: {
          include: {
            attendance: date
              ? {
                  where: {
                    date: (() => {
                      const d = new Date(date);
                      d.setHours(0, 0, 0, 0);
                      return d;
                    })(),
                  },
                }
              : { orderBy: { date: 'desc' }, take: 30 },
          },
        },
      },
    });
    if (!cls) return null;

    const studentIds = cls.students.map((s) => s.studentId);
    const userMap = await getStudentUserMap(studentIds);

    return {
      ...cls,
      students: cls.students.map((s) => ({
        ...s,
        student: userMap.get(s.studentId) ?? null,
      })),
    };
  },

  async getAttendanceForStudent(classStudentId: string, teacherId: string) {
    const classStudent = await prisma.classStudent.findFirst({
      where: {
        id: classStudentId,
        class: { teacherId },
      },
      include: {
        attendance: { orderBy: { date: 'desc' } },
      },
    });
    return classStudent;
  },

  async recordAttendance(teacherId: string, input: RecordAttendanceInput) {
    const classStudent = await prisma.classStudent.findFirst({
      where: {
        id: input.classStudentId,
        class: { teacherId },
      },
    });
    if (!classStudent) return null;

    const date = new Date(input.date);
    date.setHours(0, 0, 0, 0);

    return prisma.attendanceRecord.upsert({
      where: {
        classStudentId_date: {
          classStudentId: input.classStudentId,
          date,
        },
      },
      create: {
        classStudentId: input.classStudentId,
        date,
        status: input.status ?? 'present',
      },
      update: { status: input.status ?? 'present' },
    });
  },

  async getProfile(teacherId: string) {
    const user = await prisma.user.findUnique({
      where: { id: teacherId },
      include: { teacherProfile: true },
    });
    return user;
  },

  async updateProfile(teacherId: string, input: UpdateTeacherProfileInput) {
    const profile = await prisma.teacherProfile.findUnique({
      where: { userId: teacherId },
    });
    if (!profile) return null;

    const { name, email, phone, bio, ...profileData } = input;
    const userUpdates: Record<string, string> = {};
    if (name !== undefined) userUpdates.name = name;
    if (email !== undefined) userUpdates.email = email;
    if (phone !== undefined) userUpdates.phone = phone;
    if (bio !== undefined) userUpdates.bio = bio;

    if (Object.keys(userUpdates).length > 0) {
      await prisma.user.update({ where: { id: teacherId }, data: userUpdates });
    }

    return prisma.teacherProfile.update({
      where: { userId: teacherId },
      data: profileData,
    });
  },

  async updateNotificationSettings(teacherId: string, input: UpdateNotificationSettingsInput) {
    const existing = await prisma.notificationSetting.findUnique({
      where: { userId: teacherId },
    });

    const data = {
      email: input.email ?? existing?.email ?? true,
      push: input.push ?? existing?.push ?? true,
      inApp: input.inApp ?? existing?.inApp ?? true,
      settings: input.settings !== undefined ? JSON.stringify(input.settings) : existing?.settings,
    };

    if (existing) {
      return prisma.notificationSetting.update({
        where: { userId: teacherId },
        data,
      });
    }

    return prisma.notificationSetting.create({
      data: { userId: teacherId, ...data },
    });
  },

  async listEvaluations(educatorId: string, query: Record<string, unknown>) {
    const { page, limit, skip } = parsePagination(query);
    const classId = query.classId as string | undefined;
    const studentId = query.studentId as string | undefined;

    const where = {
      educatorId,
      ...(classId && { classId }),
      ...(studentId && { studentId }),
    };

    const [evaluations, total] = await Promise.all([
      prisma.studentEvaluation.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          class: { select: { id: true, name: true } },
          course: { select: { id: true, title: true } },
        },
      }),
      prisma.studentEvaluation.count({ where }),
    ]);

    const studentIds = [...new Set(evaluations.map((e) => e.studentId))];
    const userMap = await getStudentUserMap(studentIds);

    return {
      data: evaluations.map((e) => ({
        ...e,
        criteria: e.criteria ? JSON.parse(e.criteria) : null,
        student: userMap.get(e.studentId) ?? null,
      })),
      total,
      page,
      limit,
    };
  },

  async createEvaluation(educatorId: string, input: CreateEvaluationInput) {
    if (input.classId) {
      const cls = await prisma.class.findFirst({
        where: { id: input.classId, teacherId: educatorId },
      });
      if (!cls) return null;
    }

    if (input.courseId) {
      const course = await prisma.course.findFirst({
        where: { id: input.courseId, instructorId: educatorId },
      });
      if (!course) return null;
    }

    return prisma.studentEvaluation.create({
      data: {
        educatorId,
        studentId: input.studentId,
        classId: input.classId ?? null,
        courseId: input.courseId ?? null,
        title: input.title,
        criteria: input.criteria !== undefined ? JSON.stringify(input.criteria) : null,
        score: input.score ?? null,
        comments: input.comments ?? null,
        period: input.period ?? null,
      },
    });
  },

  async getEvaluationById(id: string, educatorId: string) {
    const evaluation = await prisma.studentEvaluation.findFirst({
      where: { id, educatorId },
      include: {
        class: { select: { id: true, name: true } },
        course: { select: { id: true, title: true } },
      },
    });
    if (!evaluation) return null;

    const userMap = await getStudentUserMap([evaluation.studentId]);
    return {
      ...evaluation,
      criteria: evaluation.criteria ? JSON.parse(evaluation.criteria) : null,
      student: userMap.get(evaluation.studentId) ?? null,
    };
  },

  async updateEvaluation(id: string, educatorId: string, input: UpdateEvaluationInput) {
    const evaluation = await prisma.studentEvaluation.findFirst({
      where: { id, educatorId },
    });
    if (!evaluation) return null;

    const { criteria, ...rest } = input;
    return prisma.studentEvaluation.update({
      where: { id },
      data: {
        ...rest,
        ...(criteria !== undefined && { criteria: JSON.stringify(criteria) }),
      },
    });
  },

  async deleteEvaluation(id: string, educatorId: string) {
    const evaluation = await prisma.studentEvaluation.findFirst({
      where: { id, educatorId },
    });
    if (!evaluation) return null;

    await prisma.studentEvaluation.delete({ where: { id } });
    return true;
  },
};
