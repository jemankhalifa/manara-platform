import prisma from '../../config/database';
import { getTenantId } from '../../config/tenant-context';
import { isDemoClassBookingEnabledForTenant } from '../../lib/demo-class-booking-feature';

async function assertDemoBookingEnabled() {
  const enabled = await isDemoClassBookingEnabledForTenant();
  if (!enabled) {
    throw Object.assign(new Error('Demo class booking is disabled for this platform'), {
      statusCode: 403,
    });
  }
}

async function findCourseInTenant(courseId: string) {
  const tenantId = getTenantId();
  return prisma.course.findFirst({
    where: {
      id: courseId,
      ...(tenantId ? { tenantId } : { tenantId: null }),
    },
    select: { id: true, title: true, slug: true, status: true },
  });
}

export const demoClassesService = {
  async listPublicSlots(courseId: string) {
    await assertDemoBookingEnabled();
    const course = await findCourseInTenant(courseId);
    if (!course || String(course.status).toUpperCase() !== 'PUBLISHED') return null;

    const now = new Date();
    const slots = await prisma.demoClassSlot.findMany({
      where: {
        courseId,
        status: 'ACTIVE',
        startsAt: { gte: now },
      },
      orderBy: { startsAt: 'asc' },
      select: {
        id: true,
        startsAt: true,
        endsAt: true,
        capacity: true,
        bookedCount: true,
        meetingUrl: true,
      },
    });

    return slots
      .filter((s) => s.bookedCount < s.capacity)
      .map((s) => ({
        ...s,
        spotsLeft: s.capacity - s.bookedCount,
      }));
  },

  async bookSlot(
    courseId: string,
    slotId: string,
    input: { name: string; email: string; phone: string; userId?: string | null }
  ) {
    await assertDemoBookingEnabled();
    const course = await findCourseInTenant(courseId);
    if (!course || String(course.status).toUpperCase() !== 'PUBLISHED') {
      throw Object.assign(new Error('Course not found'), { statusCode: 404 });
    }

    const tenantId = getTenantId();

    return prisma.$transaction(async (tx) => {
      const slot = await tx.demoClassSlot.findFirst({
        where: {
          id: slotId,
          courseId,
          status: 'ACTIVE',
          startsAt: { gte: new Date() },
          ...(tenantId ? { tenantId } : { tenantId: null }),
        },
      });
      if (!slot) {
        throw Object.assign(new Error('Slot not available'), { statusCode: 404 });
      }
      if (slot.bookedCount >= slot.capacity) {
        throw Object.assign(new Error('This slot is fully booked'), { statusCode: 409 });
      }

      const existing = await tx.demoClassBooking.findUnique({
        where: { slotId_email: { slotId, email: input.email.toLowerCase() } },
      });
      if (existing && existing.status !== 'CANCELLED') {
        throw Object.assign(new Error('You already booked this slot'), { statusCode: 409 });
      }

      let booking;
      if (existing) {
        booking = await tx.demoClassBooking.update({
          where: { id: existing.id },
          data: {
            name: input.name,
            phone: input.phone,
            userId: input.userId ?? null,
            status: 'CONFIRMED',
          },
        });
      } else {
        booking = await tx.demoClassBooking.create({
          data: {
            slotId,
            courseId,
            name: input.name,
            email: input.email.toLowerCase(),
            phone: input.phone,
            userId: input.userId ?? null,
            status: 'CONFIRMED',
            tenantId,
          },
        });
        await tx.demoClassSlot.update({
          where: { id: slotId },
          data: { bookedCount: { increment: 1 } },
        });
      }

      return {
        booking,
        course: { id: course.id, title: course.title, slug: course.slug },
        slot: {
          id: slot.id,
          startsAt: slot.startsAt,
          endsAt: slot.endsAt,
          meetingUrl: slot.meetingUrl,
        },
      };
    });
  },

  async listAdminSlots(courseId?: string) {
    await assertDemoBookingEnabled();
    const tenantId = getTenantId();
    const where: Record<string, unknown> = {
      ...(tenantId ? { tenantId } : { tenantId: null }),
    };
    if (courseId) where.courseId = courseId;

    return prisma.demoClassSlot.findMany({
      where,
      orderBy: { startsAt: 'desc' },
      include: {
        course: { select: { id: true, title: true, slug: true } },
        _count: { select: { bookings: true } },
      },
    });
  },

  async createSlot(
    courseId: string,
    input: { startsAt: string; endsAt: string; capacity?: number; meetingUrl?: string | null },
    createdById?: string
  ) {
    await assertDemoBookingEnabled();
    const course = await findCourseInTenant(courseId);
    if (!course) {
      throw Object.assign(new Error('Course not found'), { statusCode: 404 });
    }

    const startsAt = new Date(input.startsAt);
    const endsAt = new Date(input.endsAt);
    if (endsAt <= startsAt) {
      throw Object.assign(new Error('End time must be after start time'), { statusCode: 400 });
    }

    const tenantId = getTenantId();
    return prisma.demoClassSlot.create({
      data: {
        courseId,
        startsAt,
        endsAt,
        capacity: input.capacity ?? 1,
        meetingUrl: input.meetingUrl?.trim() || null,
        tenantId,
        createdById: createdById ?? null,
      },
    });
  },

  async updateSlot(
    slotId: string,
    input: Partial<{
      startsAt: string;
      endsAt: string;
      capacity: number;
      meetingUrl: string | null;
      status: string;
    }>
  ) {
    await assertDemoBookingEnabled();
    const tenantId = getTenantId();
    const slot = await prisma.demoClassSlot.findFirst({
      where: {
        id: slotId,
        ...(tenantId ? { tenantId } : { tenantId: null }),
      },
    });
    if (!slot) return null;

    const data: Record<string, unknown> = {};
    if (input.startsAt) data.startsAt = new Date(input.startsAt);
    if (input.endsAt) data.endsAt = new Date(input.endsAt);
    if (input.capacity != null) {
      if (input.capacity < slot.bookedCount) {
        throw Object.assign(new Error('Capacity cannot be less than current bookings'), {
          statusCode: 400,
        });
      }
      data.capacity = input.capacity;
    }
    if (input.meetingUrl !== undefined) data.meetingUrl = input.meetingUrl?.trim() || null;
    if (input.status) data.status = input.status;

    const startsAt = (data.startsAt as Date) ?? slot.startsAt;
    const endsAt = (data.endsAt as Date) ?? slot.endsAt;
    if (endsAt <= startsAt) {
      throw Object.assign(new Error('End time must be after start time'), { statusCode: 400 });
    }

    return prisma.demoClassSlot.update({ where: { id: slotId }, data });
  },

  async cancelSlot(slotId: string) {
    return this.updateSlot(slotId, { status: 'CANCELLED' });
  },

  async listBookings(query: Record<string, unknown>) {
    await assertDemoBookingEnabled();
    const tenantId = getTenantId();
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;
    const status = query.status ? String(query.status).toUpperCase() : undefined;
    const search = query.search ? String(query.search).trim() : '';
    const courseId = query.courseId ? String(query.courseId) : undefined;

    const where: Record<string, unknown> = {
      ...(tenantId ? { tenantId } : { tenantId: null }),
    };
    if (status) where.status = status;
    if (courseId) where.courseId = courseId;
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } },
      ];
    }

    const [data, total] = await Promise.all([
      prisma.demoClassBooking.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          slot: { select: { id: true, startsAt: true, endsAt: true, meetingUrl: true } },
          course: { select: { id: true, title: true, slug: true } },
        },
      }),
      prisma.demoClassBooking.count({ where }),
    ]);

    return { data, total, page, limit };
  },

  async updateBooking(
    id: string,
    input: { status?: string; notes?: string | null }
  ) {
    await assertDemoBookingEnabled();
    const tenantId = getTenantId();
    const booking = await prisma.demoClassBooking.findFirst({
      where: {
        id,
        ...(tenantId ? { tenantId } : { tenantId: null }),
      },
      include: { slot: true },
    });
    if (!booking) return null;

    const prevStatus = booking.status;
    const nextStatus = input.status ?? prevStatus;

    return prisma.$transaction(async (tx) => {
      const updated = await tx.demoClassBooking.update({
        where: { id },
        data: {
          ...(input.status ? { status: input.status } : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
        },
        include: {
          slot: { select: { id: true, startsAt: true, endsAt: true } },
          course: { select: { id: true, title: true, slug: true } },
        },
      });

      if (prevStatus !== 'CANCELLED' && nextStatus === 'CANCELLED') {
        await tx.demoClassSlot.update({
          where: { id: booking.slotId },
          data: { bookedCount: { decrement: 1 } },
        });
      } else if (prevStatus === 'CANCELLED' && nextStatus !== 'CANCELLED') {
        const slot = await tx.demoClassSlot.findUnique({ where: { id: booking.slotId } });
        if (slot && slot.bookedCount >= slot.capacity) {
          throw Object.assign(new Error('Slot is full'), { statusCode: 409 });
        }
        await tx.demoClassSlot.update({
          where: { id: booking.slotId },
          data: { bookedCount: { increment: 1 } },
        });
      }

      return updated;
    });
  },
};
