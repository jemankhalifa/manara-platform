import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import { Response } from 'express';
import prisma from '../config/database';
import { env } from '../config/env';
import { queueLessonHlsTranscodeFromPath } from './video-transcode.service';

const execFileAsync = promisify(execFile);

export const YOUTUBE_QUALITY_HEIGHTS = [1080, 720, 480, 360] as const;

const downloadJobs = new Map<string, Promise<void>>();

export function extractYouTubeId(url: string | null | undefined): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  const match = trimmed.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  if (match) return match[1];
  return /^[a-zA-Z0-9_-]{11}$/.test(trimmed) ? trimmed : null;
}

function cacheDir(videoId: string): string {
  return path.join(path.resolve(env.uploadDir), 'youtube-cache', videoId);
}

function cacheFilePath(videoId: string, height: number): string {
  return path.join(cacheDir(videoId), `${height}.mp4`);
}

function ingestFilePath(lessonId: string): string {
  return path.join(path.resolve(env.uploadDir), 'youtube', `${lessonId.replace(/-/g, '')}.mp4`);
}

function isDownloading(videoId: string, height: number): boolean {
  return downloadJobs.has(`${videoId}:${height}`);
}

export async function listYouTubeQualities(videoId: string) {
  return YOUTUBE_QUALITY_HEIGHTS.map((height) => {
    const ready = fs.existsSync(cacheFilePath(videoId, height));
    return {
      height,
      ready,
      downloading: !ready && isDownloading(videoId, height),
    };
  });
}

async function runYtDlpDownload(videoId: string, height: number, outPath: string): Promise<void> {
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const tmpPath = `${outPath}.part`;
  if (fs.existsSync(tmpPath)) {
    try {
      fs.unlinkSync(tmpPath);
    } catch {
      /* noop */
    }
  }

  const url = `https://www.youtube.com/watch?v=${videoId}`;
  const format = `bestvideo[height<=${height}][ext=mp4]+bestaudio[ext=m4a]/bestvideo[height<=${height}]+bestaudio/best[height<=${height}][ext=mp4]/best[height<=${height}]/best`;

  await execFileAsync(
    'yt-dlp',
    [
      '--js-runtimes',
      'node',
      '-f',
      format,
      '--merge-output-format',
      'mp4',
      '--no-playlist',
      '--no-warnings',
      '-o',
      tmpPath,
      url,
    ],
    { maxBuffer: 20 * 1024 * 1024, timeout: 0 }
  );

  if (!fs.existsSync(tmpPath)) {
    throw new Error('yt-dlp produced no output file');
  }
  fs.renameSync(tmpPath, outPath);
}

export async function ensureYouTubeQualityCached(videoId: string, height: number): Promise<string> {
  const outPath = cacheFilePath(videoId, height);
  if (fs.existsSync(outPath)) return outPath;

  const jobKey = `${videoId}:${height}`;
  if (!downloadJobs.has(jobKey)) {
    downloadJobs.set(
      jobKey,
      runYtDlpDownload(videoId, height, outPath).finally(() => downloadJobs.delete(jobKey))
    );
  }

  await downloadJobs.get(jobKey);
  if (!fs.existsSync(outPath)) {
    throw new Error(`Failed to cache ${height}p for ${videoId}`);
  }
  return outPath;
}

export function streamMp4WithRange(res: Response, filePath: string, rangeHeader?: string) {
  const stat = fs.statSync(filePath);
  const fileSize = stat.size;

  if (rangeHeader) {
    const parts = rangeHeader.replace(/bytes=/, '').split('-');
    const start = parseInt(parts[0], 10);
    const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
    if (!Number.isFinite(start) || start < 0 || start >= fileSize) {
      res.status(416).setHeader('Content-Range', `bytes */${fileSize}`);
      res.end();
      return;
    }
    const safeEnd = Math.min(end, fileSize - 1);
    const chunkSize = safeEnd - start + 1;
    res.writeHead(206, {
      'Content-Range': `bytes ${start}-${safeEnd}/${fileSize}`,
      'Accept-Ranges': 'bytes',
      'Content-Length': chunkSize,
      'Content-Type': 'video/mp4',
      'Cache-Control': 'private, max-age=3600',
    });
    fs.createReadStream(filePath, { start, end: safeEnd }).pipe(res);
    return;
  }

  res.writeHead(200, {
    'Content-Length': fileSize,
    'Content-Type': 'video/mp4',
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'private, max-age=3600',
  });
  fs.createReadStream(filePath).pipe(res);
}

export async function verifyLessonYouTubeAccess(
  lessonId: string | undefined,
  courseId: string | undefined,
  videoId: string
): Promise<{ ok: true; lessonId?: string } | { ok: false }> {
  if (!lessonId && !courseId) return { ok: false };

  if (lessonId) {
    const lesson = await prisma.lesson.findFirst({
      where: {
        id: lessonId,
        ...(courseId ? { chapter: { courseId } } : {}),
      },
      select: { videoUrl: true },
    });
    if (!lesson) return { ok: false };
    if (extractYouTubeId(lesson.videoUrl) !== videoId) return { ok: false };
    return { ok: true, lessonId };
  }

  const lesson = await prisma.lesson.findFirst({
    where: {
      chapter: { courseId: courseId! },
      videoUrl: { contains: videoId },
    },
    select: { id: true, videoUrl: true },
  });
  if (!lesson || extractYouTubeId(lesson.videoUrl) !== videoId) return { ok: false };
  return { ok: true, lessonId: lesson.id };
}

export async function queueYouTubeLessonHlsIngest(lessonId: string): Promise<void> {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    select: { id: true, videoUrl: true, hlsStatus: true },
  });
  if (!lesson?.videoUrl) return;

  const videoId = extractYouTubeId(lesson.videoUrl);
  if (!videoId) return;
  if (lesson.hlsStatus === 'READY' || lesson.hlsStatus === 'PROCESSING') return;

  const outPath = ingestFilePath(lesson.id);
  if (!fs.existsSync(outPath)) {
    const jobKey = `ingest:${lesson.id}`;
    if (!downloadJobs.has(jobKey)) {
      downloadJobs.set(
        jobKey,
        runYtDlpDownload(videoId, 1080, outPath).finally(() => downloadJobs.delete(jobKey))
      );
    }
    try {
      await downloadJobs.get(jobKey);
    } catch (err) {
      console.error('YouTube ingest download failed', lesson.id, err);
      return;
    }
  }

  if (fs.existsSync(outPath)) {
    void queueLessonHlsTranscodeFromPath(lesson.id, outPath);
  }
}
