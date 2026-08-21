import fs from 'fs';
import path from 'path';
import type { Response } from 'express';
import { Prisma } from '@prisma/client';
import prisma from '../config/database';
import { env } from '../config/env';
import { convertBufferToWebp, isConvertibleUploadImage } from './convert-upload-image';

/** Inline base64 thumbnails break SSR/RSC payloads (~MB JSON); omit from category listings. */
export function sanitizeListingThumbnail(raw: string | null | undefined): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const t = raw.trim();
  if (!t || t.startsWith('data:') || t.length > 2048) return null;
  return t;
}

export function courseThumbnailApiPath(courseId: string): string {
  return `/api/courses/${courseId}/thumbnail`;
}

export function resolveListingThumbnail(courseId: string, raw: string | null | undefined): string | null {
  const sanitized = sanitizeListingThumbnail(raw);
  if (sanitized) return sanitized;
  if (raw && typeof raw === 'string' && raw.trim()) {
    return courseThumbnailApiPath(courseId);
  }
  return null;
}

/** Lightweight check: which courses have a thumbnail without loading LONGTEXT blobs. */
export async function courseIdsWithThumbnail(courseIds: string[]): Promise<Set<string>> {
  if (!courseIds.length) return new Set();
  const rows = await prisma.$queryRaw<{ id: string }[]>(
    Prisma.sql`SELECT id FROM Course WHERE id IN (${Prisma.join(courseIds)}) AND thumbnail IS NOT NULL AND CHAR_LENGTH(thumbnail) > 0`
  );
  return new Set(rows.map((r) => r.id));
}

/** Short public paths only (e.g. /math/foo.jpeg) — avoids loading inline data URLs in listings. */
async function courseShortThumbnailPaths(courseIds: string[]): Promise<Map<string, string>> {
  if (!courseIds.length) return new Map();
  const rows = await prisma.$queryRaw<{ id: string; thumbnail: string }[]>(
    Prisma.sql`SELECT id, thumbnail FROM Course WHERE id IN (${Prisma.join(courseIds)}) AND thumbnail IS NOT NULL AND CHAR_LENGTH(thumbnail) > 0 AND CHAR_LENGTH(thumbnail) <= 2048 AND thumbnail NOT LIKE 'data:%'`
  );
  return new Map(rows.map((r) => [r.id, r.thumbnail]));
}

export async function attachListingThumbnails<T extends { id: string }>(
  courses: T[]
): Promise<Array<T & { thumbnail: string | null }>> {
  const ids = courses.map((c) => c.id);
  if (!ids.length) return courses.map((c) => ({ ...c, thumbnail: null }));

  const [hasThumb, pathById] = await Promise.all([
    courseIdsWithThumbnail(ids),
    courseShortThumbnailPaths(ids),
  ]);

  return courses.map((c) => ({
    ...c,
    thumbnail: !hasThumb.has(c.id)
      ? null
      : pathById.has(c.id)
        ? resolveListingThumbnail(c.id, pathById.get(c.id))
        : courseThumbnailApiPath(c.id),
  }));
}

function parseDataUrl(dataUrl: string): { mime: string; buffer: Buffer } | null {
  const match = dataUrl.match(/^data:([^;]+);base64,(.+)$/i);
  if (!match) return null;
  try {
    return { mime: match[1], buffer: Buffer.from(match[2], 'base64') };
  } catch {
    return null;
  }
}

function extensionForMime(mime: string): string {
  if (mime.includes('jpeg') || mime.includes('jpg')) return '.jpg';
  if (mime.includes('webp')) return '.webp';
  if (mime.includes('gif')) return '.gif';
  return '.png';
}

function resolveUploadFilePath(stored: string): string | null {
  const trimmed = stored.trim();
  if (!trimmed || trimmed.startsWith('data:')) return null;
  if (trimmed.startsWith('/uploads/')) {
    return path.join(path.resolve(env.uploadDir), trimmed.replace(/^\/uploads\//, ''));
  }
  if (trimmed.startsWith('uploads/')) {
    return path.join(path.resolve(env.uploadDir), trimmed.replace(/^uploads\//, ''));
  }
  return null;
}

function resolvePublicFilePath(stored: string): string | null {
  const trimmed = stored.trim();
  if (!trimmed || trimmed.startsWith('data:') || trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return null;
  }
  const rel = trimmed.replace(/^\/+/, '');
  if (!rel) return null;
  const publicRoot = path.resolve(__dirname, '../../../public');
  const filePath = path.resolve(publicRoot, rel);
  if (!filePath.startsWith(`${publicRoot}${path.sep}`) && filePath !== publicRoot) return null;
  return filePath;
}

export async function persistDataUrlThumbnail(courseId: string, dataUrl: string): Promise<string | null> {
  const parsed = parseDataUrl(dataUrl);
  if (!parsed) return null;

  const uploadDir = path.resolve(env.uploadDir);
  if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

  let filename = `course-${courseId}.webp`;
  let buffer = parsed.buffer;
  if (isConvertibleUploadImage(parsed.mime)) {
    try {
      buffer = await convertBufferToWebp(parsed.buffer, parsed.mime);
    } catch (err) {
      console.error('[course-thumbnail] WebP conversion failed, saving original:', err);
      filename = `course-${courseId}${extensionForMime(parsed.mime)}`;
    }
  } else if (parsed.mime.toLowerCase() !== 'image/webp') {
    filename = `course-${courseId}${extensionForMime(parsed.mime)}`;
  }

  const absolutePath = path.join(uploadDir, filename);
  fs.writeFileSync(absolutePath, buffer);
  const publicPath = `/uploads/${filename}`;
  await prisma.course.update({
    where: { id: courseId },
    data: { thumbnail: publicPath },
  });
  return publicPath;
}

export async function serveCourseThumbnail(courseId: string, res: Response): Promise<boolean> {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    select: { thumbnail: true, status: true },
  });
  if (!course?.thumbnail?.trim()) return false;

  let stored = course.thumbnail.trim();
  if (stored.startsWith('data:')) {
    const persisted = await persistDataUrlThumbnail(courseId, stored);
    if (persisted) stored = persisted;
  }

  const filePath = resolveUploadFilePath(stored) ?? resolvePublicFilePath(stored);
  if (filePath && fs.existsSync(filePath)) {
    const ext = path.extname(filePath).toLowerCase();
    const mime =
      ext === '.jpg' || ext === '.jpeg'
        ? 'image/jpeg'
        : ext === '.webp'
          ? 'image/webp'
          : ext === '.gif'
            ? 'image/gif'
            : 'image/png';
    res.set('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
    res.type(mime);
    res.sendFile(filePath);
    return true;
  }

  if (stored.startsWith('http://') || stored.startsWith('https://')) {
    res.redirect(302, stored);
    return true;
  }

  const parsed = parseDataUrl(stored);
  if (parsed) {
    res.set('Cache-Control', 'public, max-age=86400');
    res.type(parsed.mime);
    res.send(parsed.buffer);
    return true;
  }

  return false;
}
