import fs from 'fs';
import path from 'path';
import { env } from '../config/env';

/**
 * Map a stored file URL or path (relative or absolute URL) to a local filesystem path.
 * Handles https URLs (pathname only), cwd vs parent (e.g. backend next to public_html), and UPLOAD_DIR.
 */
export function resolveLocalUploadPath(urlOrPath: string): string | null {
  const raw = String(urlOrPath || '').trim();
  if (!raw) return null;

  let pathname = raw;
  if (/^https?:\/\//i.test(raw)) {
    try {
      pathname = new URL(raw).pathname || '';
    } catch {
      return null;
    }
  }

  const normalized = pathname.replace(/^\/+/, '');
  if (!normalized) return null;

  const cwd = path.resolve(process.cwd());
  const uploadRoot = path.isAbsolute(env.uploadDir)
    ? path.resolve(env.uploadDir)
    : path.resolve(cwd, env.uploadDir);
  const parentDir = path.resolve(cwd, '..');

  const stripUploadsPrefix = (p: string) => p.replace(/^uploads\/?/i, '');

  const candidates: string[] = [
    path.resolve(cwd, normalized),
    path.resolve(parentDir, normalized),
    path.join(uploadRoot, stripUploadsPrefix(normalized)),
    path.join(uploadRoot, path.basename(normalized)),
    path.join(parentDir, stripUploadsPrefix(normalized)),
  ];

  const safeRoots = [cwd, uploadRoot, parentDir].map((r) => path.resolve(r));

  const isSafe = (abs: string) => {
    const file = path.resolve(abs);
    return safeRoots.some((root) => file === root || file.startsWith(root + path.sep));
  };

  const uniq = [...new Set(candidates.map((c) => path.resolve(c)))];
  for (const abs of uniq) {
    if (!isSafe(abs)) continue;
    try {
      if (fs.existsSync(abs) && fs.statSync(abs).isFile()) return abs;
    } catch {
      /* ignore */
    }
  }

  return null;
}
