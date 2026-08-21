import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import AdmZip from 'adm-zip';
import prisma from '../../config/database';
import { env } from '../../config/env';
import { getTenantId } from '../../config/tenant-context';
import { isScormEnabledForTenant } from '../../lib/scorm-feature';

export type ScormPackageMeta = {
  packageId: string;
  launchUrl: string;
  relativeLaunch: string;
  version: '1.2' | '2004';
  title: string;
};

function findManifestPath(extractDir: string): string | null {
  const candidates = ['imsmanifest.xml', 'IMSManifest.xml'];
  for (const name of candidates) {
    const p = path.join(extractDir, name);
    if (fs.existsSync(p)) return p;
  }
  const walk = (dir: string, depth: number): string | null => {
    if (depth > 4) return null;
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return null;
    }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isFile() && e.name.toLowerCase() === 'imsmanifest.xml') return full;
      if (e.isDirectory() && !e.name.startsWith('.')) {
        const found = walk(full, depth + 1);
        if (found) return found;
      }
    }
    return null;
  };
  return walk(extractDir, 0);
}

function parseManifest(xml: string): { launchHref: string; title: string; version: '1.2' | '2004' } {
  const version: '1.2' | '2004' =
    /version\s*=\s*["']1\.2["']/i.test(xml) || /<schemaversion>1\.2/i.test(xml) ? '1.2' : '2004';

  let title = 'SCORM Course';
  const titleMatch = xml.match(/<title[^>]*>([^<]*)<\/title>/i);
  if (titleMatch?.[1]?.trim()) title = titleMatch[1].trim();

  const orgDefault = xml.match(/<organizations[^>]*default\s*=\s*["']([^"']+)["']/i);
  const defaultOrgId = orgDefault?.[1];

  let firstItemRef: string | null = null;
  if (defaultOrgId) {
    const orgBlock = xml.match(
      new RegExp(`<organization[^>]*identifier\\s*=\\s*["']${defaultOrgId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>([\\s\\S]*?)<\\/organization>`, 'i')
    );
    const itemRef = orgBlock?.[1]?.match(/<item[^>]*identifierref\s*=\s*["']([^"']+)["']/i);
    firstItemRef = itemRef?.[1] ?? null;
  }
  if (!firstItemRef) {
    const anyRef = xml.match(/<item[^>]*identifierref\s*=\s*["']([^"']+)["']/i);
    firstItemRef = anyRef?.[1] ?? null;
  }

  const resources: Array<{ id: string; href: string; scormType?: string }> = [];
  const resourceRe = /<resource\b([^>]*)\/?>/gi;
  let m: RegExpExecArray | null;
  while ((m = resourceRe.exec(xml)) !== null) {
    const attrs = m[1];
    const id = attrs.match(/identifier\s*=\s*["']([^"']+)["']/i)?.[1];
    const href = attrs.match(/href\s*=\s*["']([^"']+)["']/i)?.[1];
    const scormType =
      attrs.match(/adlcp:scormtype\s*=\s*["']([^"']+)["']/i)?.[1] ||
      attrs.match(/adlcp:scormType\s*=\s*["']([^"']+)["']/i)?.[1];
    if (id && href) resources.push({ id, href, scormType });
  }

  let launchHref: string | null = null;
  if (firstItemRef) {
    const res = resources.find((r) => r.id === firstItemRef);
    if (res) launchHref = res.href;
  }
  if (!launchHref) {
    const sco = resources.find((r) => r.scormType?.toLowerCase() === 'sco');
    launchHref = sco?.href ?? resources[0]?.href ?? null;
  }
  if (!launchHref) {
    throw new Error('Could not find SCORM launch resource in imsmanifest.xml');
  }

  return { launchHref, title, version };
}

function safeExtractZip(zipPath: string, destDir: string): void {
  const zip = new AdmZip(zipPath);
  const entries = zip.getEntries();
  const destResolved = path.resolve(destDir);
  for (const entry of entries) {
    if (entry.isDirectory) continue;
    const entryName = entry.entryName.replace(/\\/g, '/');
    if (entryName.includes('..')) continue;
    const target = path.resolve(destDir, entryName);
    if (!target.startsWith(destResolved)) {
      throw new Error('Invalid path in SCORM archive');
    }
    const parent = path.dirname(target);
    fs.mkdirSync(parent, { recursive: true });
    fs.writeFileSync(target, entry.getData());
  }
}

export const scormService = {
  async uploadPackage(file: Express.Multer.File): Promise<ScormPackageMeta> {
    const tenantId = getTenantId();
    if (!tenantId) throw new Error('Tenant context required');
    if (!(await isScormEnabledForTenant(tenantId))) {
      throw new Error('SCORM is not enabled for this tenant');
    }

    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ext !== '.zip') throw new Error('SCORM package must be a .zip file');

    const packageId = uuidv4();
    const baseDir = path.resolve(env.uploadDir, 'scorm', tenantId, packageId);
    fs.mkdirSync(baseDir, { recursive: true });

    const zipPath = file.path;
    try {
      safeExtractZip(zipPath, baseDir);
    } finally {
      try {
        fs.unlinkSync(zipPath);
      } catch {
        /* ignore */
      }
    }

    const manifestPath = findManifestPath(baseDir);
    if (!manifestPath) {
      fs.rmSync(baseDir, { recursive: true, force: true });
      throw new Error('imsmanifest.xml not found in SCORM package');
    }

    const manifestDir = path.dirname(manifestPath);
    const xml = fs.readFileSync(manifestPath, 'utf8');
    const { launchHref, title, version } = parseManifest(xml);

    const launchAbs = path.resolve(manifestDir, launchHref);
    if (!launchAbs.startsWith(path.resolve(baseDir)) || !fs.existsSync(launchAbs)) {
      fs.rmSync(baseDir, { recursive: true, force: true });
      throw new Error('SCORM launch file not found in package');
    }

    const relativeLaunch = path.relative(baseDir, launchAbs).replace(/\\/g, '/');
    const launchUrl = `/uploads/scorm/${tenantId}/${packageId}/${relativeLaunch}`;

    return {
      packageId,
      launchUrl,
      relativeLaunch,
      version,
      title,
    };
  },

  parseLessonScormMeta(content: string | null | undefined): ScormPackageMeta | null {
    if (!content?.trim()) return null;
    try {
      const parsed = JSON.parse(content) as ScormPackageMeta;
      if (parsed?.launchUrl && parsed?.packageId) return parsed;
    } catch {
      /* ignore */
    }
    return null;
  },

  async getLearnerState(lessonId: string, userId: string) {
    const row = await prisma.lessonProgress.findUnique({
      where: { userId_lessonId: { userId, lessonId } },
      select: { scormData: true, completed: true },
    });
    if (!row?.scormData) return { cmi: {} as Record<string, string>, completed: row?.completed ?? false };
    try {
      const parsed = JSON.parse(row.scormData) as { cmi?: Record<string, string> };
      return { cmi: parsed.cmi ?? {}, completed: row.completed };
    } catch {
      return { cmi: {}, completed: row.completed };
    }
  },

  async commitLearnerState(
    lessonId: string,
    userId: string,
    cmi: Record<string, string>
  ): Promise<{ completed: boolean }> {
    const lesson = await prisma.lesson.findUnique({
      where: { id: lessonId },
      include: { chapter: { select: { courseId: true } } },
    });
    if (!lesson || lesson.type !== 'SCORM') {
      throw new Error('Not a SCORM lesson');
    }

    const status =
      cmi['cmi.core.lesson_status'] ||
      cmi['cmi.completion_status'] ||
      '';
    const success =
      cmi['cmi.core.lesson_status'] === 'passed' ||
      cmi['cmi.success_status'] === 'passed' ||
      status === 'completed' ||
      status === 'passed';

    const scormPayload = JSON.stringify({ cmi, updatedAt: new Date().toISOString() });

    await prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId, lessonId } },
      create: {
        userId,
        lessonId,
        scormData: scormPayload,
        completed: success,
        completedAt: success ? new Date() : null,
      },
      update: {
        scormData: scormPayload,
        ...(success
          ? { completed: true, completedAt: new Date() }
          : {}),
      },
    });

    if (success && lesson.chapter?.courseId) {
      const { lessonsService } = await import('../lessons/lessons.service');
      await lessonsService.complete(lessonId, userId, true);
    }

    const progress = await prisma.lessonProgress.findUnique({
      where: { userId_lessonId: { userId, lessonId } },
      select: { completed: true },
    });

    return { completed: progress?.completed ?? false };
  },
};
