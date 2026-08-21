import prisma from '../../config/database';

export const reportsService = {
  async getInstructorStudents(instructorId: string, query: Record<string, unknown>) {
    const { parsePagination } = await import('../../utils/helpers');
    const { page, limit, skip } = parsePagination(query);

    const [enrollments, total] = await Promise.all([
      prisma.enrollment.findMany({
        where: {
          course: { instructorId },
          status: 'ACTIVE',
        },
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          user: {
            select: { id: true, name: true, email: true, createdAt: true },
          },
          course: {
            select: { id: true, title: true },
          },
        },
      }),
      prisma.enrollment.count({
        where: { course: { instructorId }, status: 'ACTIVE' },
      }),
    ]);

    return { data: enrollments, total, page, limit };
  },

  async getInstructorFinancial(instructorId: string) {
    const [orderItems, payouts] = await Promise.all([
      prisma.orderItem.findMany({
        where: {
          order: { status: 'COMPLETED' },
          course: { instructorId },
          courseId: { not: null },
        },
        include: {
          order: { select: { createdAt: true } },
          course: { select: { id: true, title: true } },
        },
      }),
      prisma.payout.findMany({
        where: { userId: instructorId },
        orderBy: { requestedAt: 'desc' },
      }),
    ]);

    const totalRevenue = orderItems.reduce((s, i) => s + i.price * (i.quantity ?? 1), 0);
    const totalPayouts = payouts
      .filter((p) => p.status === 'COMPLETED')
      .reduce((s, p) => s + p.netAmount, 0);

    const byCourse = new Map<string, { title: string; revenue: number; count: number }>();
    for (const item of orderItems) {
      if (!item.courseId || !item.course) continue;
      const rev = item.price * (item.quantity ?? 1);
      const ex = byCourse.get(item.courseId);
      if (ex) {
        ex.revenue += rev;
        ex.count += item.quantity ?? 1;
      } else {
        byCourse.set(item.courseId, {
          title: item.course.title,
          revenue: rev,
          count: item.quantity ?? 1,
        });
      }
    }

    return {
      totalRevenue,
      totalPayouts,
      pendingBalance: totalRevenue - totalPayouts,
      byCourse: Array.from(byCourse.values()),
      recentPayouts: payouts.slice(0, 10),
    };
  },

  async getTeacherStudents(teacherId: string, query: Record<string, unknown>) {
    const { parsePagination } = await import('../../utils/helpers');
    const { page, limit, skip } = parsePagination(query);

    const [classStudents, total] = await Promise.all([
      prisma.classStudent.findMany({
        where: { class: { teacherId } },
        skip,
        take: limit,
        include: {
          class: { select: { id: true, name: true, subject: true } },
          attendance: {
            take: 30,
            orderBy: { date: 'desc' },
          },
        },
      }),
      prisma.classStudent.count({
        where: { class: { teacherId } },
      }),
    ]);

    const studentIds = classStudents.map((cs) => cs.studentId);
    const students = await prisma.user.findMany({
      where: { id: { in: studentIds } },
      select: { id: true, name: true, email: true },
    });
    const studentMap = new Map(students.map((s) => [s.id, s]));

    const data = classStudents.map((cs) => ({
      ...cs,
      student: studentMap.get(cs.studentId),
      attendanceRate:
        cs.attendance.length > 0
          ? (cs.attendance.filter((a) => a.status === 'present').length / cs.attendance.length) *
            100
          : 0,
    }));

    return { data, total, page, limit };
  },

  async getTeacherFinancial(teacherId: string) {
    const [billingRecords, payouts] = await Promise.all([
      prisma.billingRecord.findMany({
        where: { userId: teacherId },
        orderBy: { billingMonth: 'desc' },
        take: 12,
      }),
      prisma.payout.findMany({
        where: { userId: teacherId },
        orderBy: { requestedAt: 'desc' },
      }),
    ]);

    const totalBilled = billingRecords.reduce((s, b) => s + b.total, 0);
    const totalPaid = payouts
      .filter((p) => p.status === 'COMPLETED')
      .reduce((s, p) => s + p.netAmount, 0);

    return {
      totalBilled,
      totalPaid,
      pendingBalance: totalBilled - totalPaid,
      billingHistory: billingRecords,
      recentPayouts: payouts.slice(0, 10),
    };
  },

  async exportInstructorReport(
    instructorId: string,
    type: 'students' | 'financial'
  ): Promise<{ format: string; exportedAt: string; data: Record<string, unknown>[] } | null> {
    if (type === 'students') {
      const enrollments = await prisma.enrollment.findMany({
        where: { course: { instructorId }, status: 'ACTIVE' },
        include: {
          user: { select: { name: true, email: true } },
          course: { select: { title: true } },
        },
      });

      const data = enrollments.map((e) => ({
        Student: e.user.name,
        Email: e.user.email,
        Course: e.course.title,
        Progress: `${e.progress}%`,
        Enrolled: e.createdAt.toISOString().split('T')[0],
      }));

      return {
        format: 'xlsx',
        exportedAt: new Date().toISOString(),
        data,
      };
    }

    if (type === 'financial') {
      const items = await prisma.orderItem.findMany({
        where: {
          order: { status: 'COMPLETED' },
          course: { instructorId },
          courseId: { not: null },
        },
        include: {
          order: { select: { createdAt: true } },
          course: { select: { title: true } },
        },
      });

      const data = items.map((i) => ({
        Date: i.order.createdAt.toISOString().split('T')[0],
        Course: i.course?.title ?? '',
        Price: i.price,
        Quantity: i.quantity ?? 1,
        Total: i.price * (i.quantity ?? 1),
      }));

      return {
        format: 'xlsx',
        exportedAt: new Date().toISOString(),
        data,
      };
    }

    return null;
  },

};
