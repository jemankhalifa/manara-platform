import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { env } from '../config/env';

const RASTER_IMAGE_EXTS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.gif',
  '.bmp',
  '.tiff',
  '.tif',
  '.avif',
  '.heic',
  '.heif',
  '.jpe',
  '.jfif',
]);

const WEBP_OPTIONS: sharp.WebpOptions = { quality: 85, effort: 4 };

export function isConvertibleUploadImage(mime: string, filename?: string): boolean {
  const normalizedMime = (mime || '').toLowerCase();
  if (normalizedMime === 'image/webp' || normalizedMime === 'image/svg+xml') return false;
  if (normalizedMime.startsWith('image/')) return true;
  const ext = path.extname(filename || '').toLowerCase();
  return RASTER_IMAGE_EXTS.has(ext);
}

export async function convertBufferToWebp(buffer: Buffer, sourceMime?: string): Promise<Buffer> {
  if ((sourceMime || '').toLowerCase() === 'image/webp') return buffer;
  return sharp(buffer, { animated: true }).rotate().webp(WEBP_OPTIONS).toBuffer();
}

function resolveFilePath(file: Express.Multer.File): string | null {
  const uploadDir = path.resolve(env.uploadDir);
  if (file.path && fs.existsSync(file.path)) return file.path;
  if (file.filename) {
    const candidate = path.join(uploadDir, file.filename);
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

export async function convertUploadedImageToWebp(
  file: Express.Multer.File,
): Promise<Express.Multer.File> {
  if (!file?.filename) return file;
  if (!isConvertibleUploadImage(file.mimetype, file.originalname || file.filename)) {
    return file;
  }

  const inputPath = resolveFilePath(file);
  if (!inputPath) return file;

  const uploadDir = path.dirname(inputPath);
  const base = path.basename(file.filename, path.extname(file.filename));
  const outputFilename = `${base}.webp`;
  const outputPath = path.join(uploadDir, outputFilename);

  if (inputPath === outputPath) return file;

  try {
    const meta = await sharp(inputPath, { animated: true }).metadata();
    const isAnimated = !!(meta.pages && meta.pages > 1);
    await sharp(inputPath, { animated: isAnimated })
      .rotate()
      .webp(WEBP_OPTIONS)
      .toFile(outputPath);

    if (fs.existsSync(inputPath)) {
      fs.unlinkSync(inputPath);
    }

    const stat = fs.statSync(outputPath);
    return {
      ...file,
      filename: outputFilename,
      path: outputPath,
      mimetype: 'image/webp',
      size: stat.size,
    };
  } catch (err) {
    console.error('[convert-upload-image] WebP conversion failed:', err);
    return file;
  }
}
