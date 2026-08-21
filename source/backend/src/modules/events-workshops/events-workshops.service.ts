import prisma from '../../config/database';
import { getTenantId } from '../../config/tenant-context';
import { slugify } from '../../utils/helpers';
import { isEventsWorkshopsEnabledForTenant } from '../../lib/events-workshops-feature';

function parseGalleryInput(raw: string | string[] | null | undefined): string | null {
  if (raw == null) return null;
  if (Array.isArray(raw)) {
    const list = raw.map((u) => String(u).trim()).filter(Boolean);
    return list.length ? JSON.stringify(list) : null;
  }
  const s = String(raw).trim();
  if (!s) return null;
  if (s.startsWith('[')) return s;
  return JSON.stringify([s]);
}

function parseGalleryOutput(raw: string | null | undefined): string[] {
  if (!raw?.trim()) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed)
      ? parsed.filter((u): u is string => typeof u === 'string' && u.trim().length > 0)
      : [];
  } catch {
    return [];
  }
}

async function resolveTenantLocation(tenantId: string | null | undefined) {
  if (!tenantId) return { label: null as string | null, mapUrl: null as string | null };
  const tenant = await prisma.tenant.findUnique({
    where: { id: tenantId },
    select: { address: true, siteContent: true },
  });
  if (!tenant) return { label: null, mapUrl: null };
  let mapUrl: string | null = null;
  try {
    const sc =
      tenant.siteContent && typeof tenant.siteContent === 'string'
        ? (JSON.parse(tenant.siteContent) as Record<string, string>)
        : {};
    const lat = Number.parseFloat(String(sc.contact_map_lat ?? ''));
    const lng = Number.parseFloat(String(sc.contact_map_lng ?? ''));
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      mapUrl = `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
    }
  } catch {
    /* ignore */
  }
  return {
    label: tenant.address?.trim() || null,
    mapUrl,
  };
}

async function enrichPublicEvent(
  e: {
    id: string;
    tenantId: string | null;
    type: string;
    slug: string;
    title: string;
    titleAr: string | null;
    description: string | null;
    descriptionAr: string | null;
    imageUrl: string | null;
    videoUrl: string | null;
    galleryImages: string | null;
    locationMode: string;
    location: string | null;
    locationMapUrl: string | null;
    meetingUrl: string | null;
    startsAt: Date;
    endsAt: Date | null;
    capacity: number;
    bookedCount: number;
    price: number;
    currency: string;
    status: string;
    featured: boolean;
  }
) {
  const mode = String(e.locationMode || 'TEXT').toUpperCase();
  let locationLabel = e.location?.trim() || null;
  let locationMapUrl = e.locationMapUrl?.trim() || null;

  if (mode === 'PLATFORM') {
    const plat = await resolveTenantLocation(e.tenantId);
    locationLabel = locationLabel || plat.label;
    locationMapUrl = locationMapUrl || plat.mapUrl;
  } else if (mode === 'ONLINE') {
    locationLabel = locationLabel || 'Online';
  }

  const spotsLeft = e.capacity > 0 ? Math.max(0, e.capacity - e.bookedCount) : null;
  return {
    ...e,
    locationMode: mode,
    location: locationLabel,
    locationMapUrl,
    galleryImages: parseGalleryOutput(e.galleryImages),
    isFree: e.price <= 0,
    spotsLeft,
    isFull: e.capacity > 0 && e.bookedCount >= e.capacity,
  };
}

async function assertEventsEnabled() {
  const enabled = await isEventsWorkshopsEnabledForTenant();
  if (!enabled) {
    throw Object.assign(new Error('Events & workshops module is disabled for this platform'), {
      statusCode: 403,
    });
  }
}

function tenantWhere() {
  const tenantId = getTenantId();
  return tenantId ? { tenantId } : { tenantId: null };
}

async function uniqueSlug(base: string, excludeId?: string) {
  const tenantId = getTenantId();
  let slug = slugify(base) || `event-${Date.now()}`;
  let n = 0;
  while (true) {
    const candidate = n === 0 ? slug : `${slug}-${n}`;
    const existing = await prisma.platformEvent.findFirst({
      where: {
        slug: candidate,
        ...(tenantId ? { tenantId } : { tenantId: null }),
        ...(excludeId ? { NOT: { id: excludeId } } : {}),
      },
      select: { id: true },
    });
    if (!existing) return candidate;
    n += 1;
  }
}

export const eventsWorkshopsService = {
  async listPublic(query: Record<string, unknown>) {
    await assertEventsEnabled();
    const now = new Date();
    const where: Record<string, unknown> = {
      ...tenantWhere(),
      status: 'PUBLISHED',
      startsAt: { gte: now },
    };
    const type = query.type ? String(query.type).toUpperCase() : undefined;
    if (type === 'WORKSHOP' || type === 'EVENT') where.type = type;
    if (query.free === 'true') where.price = 0;
    if (query.free === 'false') where.price = { gt: 0 };
    if (query.featured === 'true') where.featured = true;

    const events = await prisma.platformEvent.findMany({
      where,
      orderBy: [{ featured: 'desc' }, { startsAt: 'asc' }],
    });
    return Promise.all(events.map((ev) => enrichPublicEvent(ev)));
  },

  async getPublicBySlug(slug: string) {
    await assertEventsEnabled();
    const event = await prisma.platformEvent.findFirst({
      where: {
        slug,
        ...tenantWhere(),
        status: 'PUBLISHED',
      },
    });
    if (!event) return null;
    return enrichPublicEvent(event);
  },

  async register(
    slug: string,
    input: { name: string; email: string; phone: string; userId?: string | null }
  ) {
    await assertEventsEnabled();
    const event = await prisma.platformEvent.findFirst({
      where: {
        slug,
        ...tenantWhere(),
        status: 'PUBLISHED',
      },
    });
    if (!event) {
      throw Object.assign(new Error('Event not found'), { statusCode: 404 });
    }
    if (new Date(event.startsAt) < new Date()) {
      throw Object.assign(new Error('Registration is closed for this event'), { statusCode: 400 });
    }
    if (event.capacity > 0 && event.bookedCount >= event.capacity) {
      throw Object.assign(new Error('This event is fully booked'), { statusCode: 409 });
    }

    const tenantId = getTenantId();
    const email = input.email.toLowerCase();
    const isFree = event.price <= 0;
    const regStatus = isFree ? 'CONFIRMED' : 'PENDING_PAYMENT';

    return prisma.$transaction(async (tx) => {
      const existing = await tx.platformEventRegistration.findUnique({
        where: { eventId_email: { eventId: event.id, email } },
      });
      if (existing && existing.status !== 'CANCELLED') {
        throw Object.assign(new Error('You are already registered for this event'), {
          statusCode: 409,
        });
      }

      let registration;
      if (existing) {
        registration = await tx.platformEventRegistration.update({
          where: { id: existing.id },
          data: {
            name: input.name,
            phone: input.phone,
            userId: input.userId ?? null,
            status: regStatus,
          },
        });
        await tx.platformEvent.update({
          where: { id: event.id },
          data: { bookedCount: { increment: 1 } },
        });
      } else {
        registration = await tx.platformEventRegistration.create({
          data: {
            eventId: event.id,
            name: input.name,
            email,
            phone: input.phone,
            userId: input.userId ?? null,
            status: regStatus,
            tenantId,
          },
        });
        await tx.platformEvent.update({
          where: { id: event.id },
          data: { bookedCount: { increment: 1 } },
        });
      }

      return {
        registration,
        event: await enrichPublicEvent(event),
        message: isFree
          ? 'Registration confirmed'
          : 'Registration received — payment pending confirmation',
      };
    });
  },

  async listAdmin(query: Record<string, unknown>) {
    await assertEventsEnabled();
    const status = query.status ? String(query.status).toUpperCase() : undefined;
    const type = query.type ? String(query.type).toUpperCase() : undefined;
    const where: Record<string, unknown> = { ...tenantWhere() };
    if (status) where.status = status;
    if (type === 'WORKSHOP' || type === 'EVENT') where.type = type;

    return prisma.platformEvent.findMany({
      where,
      orderBy: { startsAt: 'desc' },
      include: { _count: { select: { registrations: true } } },
    });
  },

  async getAdminById(id: string) {
    await assertEventsEnabled();
    return prisma.platformEvent.findFirst({
      where: { id, ...tenantWhere() },
      include: { _count: { select: { registrations: true } } },
    });
  },

  async create(input: {
    type?: string;
    slug?: string;
    title: string;
    titleAr?: string | null;
    description?: string | null;
    descriptionAr?: string | null;
    imageUrl?: string | null;
    videoUrl?: string | null;
    galleryImages?: string | string[] | null;
    locationMode?: string;
    location?: string | null;
    locationMapUrl?: string | null;
    meetingUrl?: string | null;
    startsAt: string;
    endsAt?: string | null;
    capacity?: number;
    price?: number;
    currency?: string;
    status?: string;
    featured?: boolean;
  }) {
    await assertEventsEnabled();
    const startsAt = new Date(input.startsAt);
    const endsAt = input.endsAt ? new Date(input.endsAt) : null;
    if (endsAt && endsAt <= startsAt) {
      throw Object.assign(new Error('End time must be after start time'), { statusCode: 400 });
    }

    const slug = await uniqueSlug(input.slug?.trim() || input.title);
    const tenantId = getTenantId();

    return prisma.platformEvent.create({
      data: {
        type: (input.type === 'WORKSHOP' ? 'WORKSHOP' : 'EVENT') as 'WORKSHOP' | 'EVENT',
        slug,
        title: input.title.trim(),
        titleAr: input.titleAr?.trim() || null,
        description: input.description?.trim() || null,
        descriptionAr: input.descriptionAr?.trim() || null,
        imageUrl: input.imageUrl?.trim() || null,
        videoUrl: input.videoUrl?.trim() || null,
        galleryImages: parseGalleryInput(input.galleryImages),
        locationMode: (input.locationMode || 'TEXT').toUpperCase(),
        location: input.location?.trim() || null,
        locationMapUrl: input.locationMapUrl?.trim() || null,
        meetingUrl: input.meetingUrl?.trim() || null,
        startsAt,
        endsAt,
        capacity: input.capacity ?? 0,
        price: input.price ?? 0,
        currency: input.currency?.trim() || 'EGP',
        status: (input.status || 'DRAFT') as 'DRAFT' | 'PUBLISHED' | 'CANCELLED' | 'COMPLETED',
        featured: input.featured ?? false,
        tenantId,
      },
    });
  },

  async update(
    id: string,
    input: Partial<{
      type: string;
      slug: string;
      title: string;
      titleAr: string | null;
      description: string | null;
      descriptionAr: string | null;
      imageUrl: string | null;
      videoUrl: string | null;
      galleryImages: string | string[] | null;
      locationMode: string;
      location: string | null;
      locationMapUrl: string | null;
      meetingUrl: string | null;
      startsAt: string;
      endsAt: string | null;
      capacity: number;
      price: number;
      currency: string;
      status: string;
      featured: boolean;
    }>
  ) {
    await assertEventsEnabled();
    const existing = await prisma.platformEvent.findFirst({
      where: { id, ...tenantWhere() },
    });
    if (!existing) return null;

    const data: Record<string, unknown> = {};
    if (input.type) data.type = input.type === 'WORKSHOP' ? 'WORKSHOP' : 'EVENT';
    if (input.title) data.title = input.title.trim();
    if (input.titleAr !== undefined) data.titleAr = input.titleAr?.trim() || null;
    if (input.description !== undefined) data.description = input.description?.trim() || null;
    if (input.descriptionAr !== undefined) data.descriptionAr = input.descriptionAr?.trim() || null;
    if (input.imageUrl !== undefined) data.imageUrl = input.imageUrl?.trim() || null;
    if (input.videoUrl !== undefined) data.videoUrl = input.videoUrl?.trim() || null;
    if (input.galleryImages !== undefined) {
      data.galleryImages = parseGalleryInput(input.galleryImages);
    }
    if (input.locationMode) data.locationMode = String(input.locationMode).toUpperCase();
    if (input.location !== undefined) data.location = input.location?.trim() || null;
    if (input.locationMapUrl !== undefined) {
      data.locationMapUrl = input.locationMapUrl?.trim() || null;
    }
    if (input.meetingUrl !== undefined) data.meetingUrl = input.meetingUrl?.trim() || null;
    if (input.startsAt) data.startsAt = new Date(input.startsAt);
    if (input.endsAt !== undefined) data.endsAt = input.endsAt ? new Date(input.endsAt) : null;
    if (input.capacity != null) {
      if (input.capacity < existing.bookedCount) {
        throw Object.assign(new Error('Capacity cannot be less than current registrations'), {
          statusCode: 400,
        });
      }
      data.capacity = input.capacity;
    }
    if (input.price != null) data.price = input.price;
    if (input.currency) data.currency = input.currency.trim();
    if (input.status) data.status = input.status;
    if (input.featured != null) data.featured = input.featured;
    if (input.slug) {
      data.slug = await uniqueSlug(input.slug, id);
    }

    const startsAt = (data.startsAt as Date) ?? existing.startsAt;
    const endsAt =
      data.endsAt !== undefined ? (data.endsAt as Date | null) : existing.endsAt;
    if (endsAt && endsAt <= startsAt) {
      throw Object.assign(new Error('End time must be after start time'), { statusCode: 400 });
    }

    return prisma.platformEvent.update({ where: { id }, data });
  },

  async remove(id: string) {
    await assertEventsEnabled();
    const existing = await prisma.platformEvent.findFirst({
      where: { id, ...tenantWhere() },
    });
    if (!existing) return null;
    await prisma.platformEvent.delete({ where: { id } });
    return { ok: true };
  },

  async listRegistrations(query: Record<string, unknown>) {
    await assertEventsEnabled();
    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
    const skip = (page - 1) * limit;
    const status = query.status ? String(query.status).toUpperCase() : undefined;
    const search = query.search ? String(query.search).trim() : '';
    const eventId = query.eventId ? String(query.eventId) : undefined;

    const where: Record<string, unknown> = { ...tenantWhere() };
    if (status) where.status = status;
    if (eventId) where.eventId = eventId;
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } },
        { phone: { contains: search } },
      ];
    }

    const [data, total] = await Promise.all([
      prisma.platformEventRegistration.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          event: {
            select: {
              id: true,
              title: true,
              titleAr: true,
              slug: true,
              startsAt: true,
              price: true,
              currency: true,
            },
          },
        },
      }),
      prisma.platformEventRegistration.count({ where }),
    ]);

    return { data, total, page, limit };
  },

  async updateRegistration(
    id: string,
    input: { status?: string; notes?: string | null }
  ) {
    await assertEventsEnabled();
    const registration = await prisma.platformEventRegistration.findFirst({
      where: { id, ...tenantWhere() },
      include: { event: true },
    });
    if (!registration) return null;

    const prevStatus = registration.status;
    const nextStatus = input.status ?? prevStatus;

    return prisma.$transaction(async (tx) => {
      const updated = await tx.platformEventRegistration.update({
        where: { id },
        data: {
          ...(input.status ? { status: input.status } : {}),
          ...(input.notes !== undefined ? { notes: input.notes } : {}),
        },
        include: {
          event: {
            select: {
              id: true,
              title: true,
              slug: true,
              startsAt: true,
            },
          },
        },
      });

      if (prevStatus !== 'CANCELLED' && nextStatus === 'CANCELLED') {
        await tx.platformEvent.update({
          where: { id: registration.eventId },
          data: { bookedCount: { decrement: 1 } },
        });
      } else if (prevStatus === 'CANCELLED' && nextStatus !== 'CANCELLED') {
        const ev = await tx.platformEvent.findUnique({
          where: { id: registration.eventId },
        });
        if (ev && ev.capacity > 0 && ev.bookedCount >= ev.capacity) {
          throw Object.assign(new Error('Event is full'), { statusCode: 409 });
        }
        await tx.platformEvent.update({
          where: { id: registration.eventId },
          data: { bookedCount: { increment: 1 } },
        });
      }

      return updated;
    });
  },
};
