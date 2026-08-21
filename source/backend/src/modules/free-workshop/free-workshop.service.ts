import prisma from '../../config/database';
import { getTenantId } from '../../config/tenant-context';
import { getCurrentTmceduTenant } from '../../lib/tmcedu';

async function assertTmceduTenant() {
  const tenant = await getCurrentTmceduTenant();
  if (!tenant) {
    throw Object.assign(new Error('Free workshop booking is only available for TMC Edu'), {
      statusCode: 403,
    });
  }
  return tenant;
}

export const freeWorkshopService = {
  async listPublicSlots() {
    await assertTmceduTenant();
    const tenantId = getTenantId();
    const now = new Date();

    const slots = await prisma.freeWorkshopSlot.findMany({
      where: {
        status: 'ACTIVE',
        endsAt: { gte: now },
        ...(tenantId ? { tenantId } : { tenantId: null }),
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

  async book(input: {
    slotId: string;
    name: string;
    age: number;
    email: string;
    phone: string;
    timezone: string;
    hasPcCamera: boolean;
  }) {
    await assertTmceduTenant();
    if (!input.hasPcCamera) {
      throw Object.assign(
        new Error('You must confirm you have a laptop or computer with camera and microphone'),
        { statusCode: 400 }
      );
    }

    const tenantId = getTenantId();

    return prisma.$transaction(async (tx) => {
      const slot = await tx.freeWorkshopSlot.findFirst({
        where: {
          id: input.slotId,
          status: 'ACTIVE',
          endsAt: { gte: new Date() },
          ...(tenantId ? { tenantId } : { tenantId: null }),
        },
      });
      if (!slot) {
        throw Object.assign(new Error('Slot not available'), { statusCode: 404 });
      }
      if (slot.bookedCount >= slot.capacity) {
        throw Object.assign(new Error('This slot is fully booked'), { statusCode: 409 });
      }

      const email = input.email.toLowerCase();
      const existing = await tx.freeWorkshopBooking.findUnique({
        where: { slotId_email: { slotId: input.slotId, email } },
      });
      if (existing && existing.status !== 'CANCELLED') {
        throw Object.assign(new Error('You already booked this slot'), { statusCode: 409 });
      }

      let booking;
      if (existing) {
        booking = await tx.freeWorkshopBooking.update({
          where: { id: existing.id },
          data: {
            name: input.name,
            age: input.age,
            phone: input.phone,
            timezone: input.timezone,
            hasPcCamera: input.hasPcCamera,
            status: 'CONFIRMED',
          },
        });
      } else {
        booking = await tx.freeWorkshopBooking.create({
          data: {
            slotId: input.slotId,
            name: input.name,
            age: input.age,
            email,
            phone: input.phone,
            timezone: input.timezone,
            hasPcCamera: input.hasPcCamera,
            status: 'CONFIRMED',
            tenantId,
          },
        });
        await tx.freeWorkshopSlot.update({
          where: { id: input.slotId },
          data: { bookedCount: { increment: 1 } },
        });
      }

      return {
        booking,
        slot: {
          id: slot.id,
          startsAt: slot.startsAt,
          endsAt: slot.endsAt,
          meetingUrl: slot.meetingUrl,
        },
      };
    });
  },

  async listAdminSlots() {
    await assertTmceduTenant();
    const tenantId = getTenantId();

    return prisma.freeWorkshopSlot.findMany({
      where: {
        ...(tenantId ? { tenantId } : { tenantId: null }),
      },
      orderBy: { startsAt: 'desc' },
      include: {
        _count: { select: { bookings: true } },
      },
    });
  },

  async createSlot(
    input: { startsAt: string; endsAt: string; capacity?: number; meetingUrl?: string | null },
    createdById?: string
  ) {
    await assertTmceduTenant();
    const startsAt = new Date(input.startsAt);
    const endsAt = new Date(input.endsAt);
    if (endsAt <= startsAt) {
      throw Object.assign(new Error('End time must be after start time'), { statusCode: 400 });
    }

    const tenantId = getTenantId();
    return prisma.freeWorkshopSlot.create({
      data: {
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
    await assertTmceduTenant();
    const tenantId = getTenantId();
    const slot = await prisma.freeWorkshopSlot.findFirst({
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

    return prisma.freeWorkshopSlot.update({ where: { id: slotId }, data });
  },

  async cancelSlot(slotId: string) {
    return this.updateSlot(slotId, { status: 'CANCELLED' });
  },

  async listBookings(query: Record<string, unknown>) {
    await assertTmceduTenant();
    const tenantId = getTenantId();
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;
    const status = query.status ? String(query.status).toUpperCase() : undefined;
    const search = query.search ? String(query.search).trim() : '';

    const where: Record<string, unknown> = {
      ...(tenantId ? { tenantId } : { tenantId: null }),
    };
    if (status) where.status = status;
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } },
      ];
    }

    const [data, total] = await Promise.all([
      prisma.freeWorkshopBooking.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          slot: { select: { id: true, startsAt: true, endsAt: true, meetingUrl: true } },
        },
      }),
      prisma.freeWorkshopBooking.count({ where }),
    ]);

    return { data, total, page, limit };
  },

  async updateBooking(
    id: string,
    input: { status?: string; notes?: string | null }
  ) {
    await assertTmceduTenant();
    const tenantId = getTenantId();
    const booking = await prisma.freeWorkshopBooking.findFirst({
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
      const updated = await tx.freeWorkshopBooking.update({
        where: { id },
        data: {
          ...(input.status ? { status: input.status } : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
        },
        include: {
          slot: { select: { id: true, startsAt: true, endsAt: true } },
        },
      });

      if (prevStatus !== 'CANCELLED' && nextStatus === 'CANCELLED') {
        await tx.freeWorkshopSlot.update({
          where: { id: booking.slotId },
          data: { bookedCount: { decrement: 1 } },
        });
      } else if (prevStatus === 'CANCELLED' && nextStatus !== 'CANCELLED') {
        const slot = await tx.freeWorkshopSlot.findUnique({ where: { id: booking.slotId } });
        if (slot && slot.bookedCount >= slot.capacity) {
          throw Object.assign(new Error('Slot is full'), { statusCode: 409 });
        }
        await tx.freeWorkshopSlot.update({
          where: { id: booking.slotId },
          data: { bookedCount: { increment: 1 } },
        });
      }

      return updated;
    });
  },
};
