import { spawn } from 'child_process';
import { execFile } from 'child_process';
import fs from 'fs';
import path from 'path';
import { promisify } from 'util';
import prisma from '../config/database';
import { env } from '../config/env';

const execFileAsync = promisify(execFile);

const RESOLUTIONS = [
  { name: '360p', height: 360, width: 640, bitrate: '800k', audio: '96k' },
  { name: '480p', height: 480, width: 854, bitrate: '1400k', audio: '128k' },
  { name: '720p', height: 720, width: 1280, bitrate: '2800k', audio: '128k' },
  { name: '1080p', height: 1080, width: 1920, bitrate: '5000k', audio: '192k' },
] as const;

function parseBitrateKbps(value: string): number {
  const n = parseInt(value.replace(/k$/i, ''), 10);
  return Number.isFinite(n) ? n : 800;
}

export function isLocalVideoUrl(url: string | null | undefined): boolean {
  if (!url) return false;
  const u = url.trim();
  if (/^https?:\/\//i.test(u)) return false;
  if (u.includes('youtube') || u.includes('youtu.be')) return false;
  return u.startsWith('uploads/') || u.startsWith('/uploads/');
}

function resolveUploadPath(videoUrl: string): string {
  const normalized = videoUrl.replace(/^\//, '');
  const uploadDir = path.resolve(env.uploadDir);
  const baseDir = path.dirname(uploadDir);
  return path.join(baseDir, normalized);
}

async function getVideoHeight(inputPath: string): Promise<number> {
  try {
    const { stdout } = await execFileAsync('ffprobe', [
      '-v',
      'error',
      '-select_streams',
      'v:0',
      '-show_entries',
      'stream=height',
      '-of',
      'csv=p=0',
      inputPath,
    ]);
    const height = parseInt(stdout.trim(), 10);
    return Number.isFinite(height) && height > 0 ? height : 0;
  } catch {
    return 0;
  }
}

async function hasVideoStream(inputPath: string): Promise<boolean> {
  try {
    const { stdout } = await execFileAsync('ffprobe', [
      '-v', 'error',
      '-select_streams', 'v:0',
      '-show_entries', 'stream=codec_type',
      '-of', 'csv=p=0',
      inputPath,
    ]);
    return stdout.trim() === 'video';
  } catch {
    return false;
  }
}

function runFfmpeg(args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn('ffmpeg', args, { stdio: ['ignore', 'pipe', 'pipe'] });
    let stderr = '';
    proc.stderr?.on('data', (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    proc.on('error', reject);
    proc.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg exited with code ${code}: ${stderr.slice(-800)}`));
    });
  });
}

export async function transcodeToHLS(inputPath: string, outputDir: string): Promise<string> {
  if (fs.existsSync(outputDir)) {
    fs.rmSync(outputDir, { recursive: true, force: true });
  }
  fs.mkdirSync(outputDir, { recursive: true });

  const hasVideo = await hasVideoStream(inputPath);

  if (!hasVideo) {
    const variantDir = path.join(outputDir, 'audio');
    fs.mkdirSync(variantDir, { recursive: true });
    const playlistPath = path.join(variantDir, 'playlist.m3u8');
    await runFfmpeg([
      '-y', '-i', inputPath,
      '-c:a', 'aac', '-b:a', '128k',
      '-f', 'hls',
      '-hls_time', '6',
      '-hls_playlist_type', 'vod',
      '-hls_segment_filename', path.join(variantDir, 'segment_%03d.ts'),
      playlistPath,
    ]);
    const masterPath = path.join(outputDir, 'master.m3u8');
    const bandwidth = 128 * 1000;
    fs.writeFileSync(masterPath, `#EXTM3U\n#EXT-X-VERSION:3\n#EXT-X-STREAM-INF:BANDWIDTH=${bandwidth}\naudio/playlist.m3u8\n`);
    const outputId = path.basename(outputDir);
    return `uploads/hls/${outputId}/master.m3u8`;
  }

  const sourceHeight = await getVideoHeight(inputPath);
  let targets = RESOLUTIONS.filter((r) => r.height <= sourceHeight);
  if (targets.length === 0) targets = [RESOLUTIONS[0]];

  const playlistLines = ['#EXTM3U', '#EXT-X-VERSION:3'];

  for (const t of targets) {
    const variantDir = path.join(outputDir, t.name);
    fs.mkdirSync(variantDir, { recursive: true });
    const playlistPath = path.join(variantDir, 'playlist.m3u8');

    await runFfmpeg([
      '-y',
      '-i',
      inputPath,
      '-vf',
      `scale=w=${t.width}:h=${t.height}:force_original_aspect_ratio=decrease,pad=ceil(iw/2)*2:ceil(ih/2)*2:-1:-1`,
      '-c:v',
      'libx264',
      '-preset',
      'fast',
      '-b:v',
      t.bitrate,
      '-c:a',
      'aac',
      '-b:a',
      t.audio,
      '-f',
      'hls',
      '-hls_time',
      '6',
      '-hls_playlist_type',
      'vod',
      '-hls_segment_filename',
      path.join(variantDir, 'segment_%03d.ts'),
      playlistPath,
    ]);

    const bandwidth =
      parseBitrateKbps(t.bitrate) * 1000 + parseBitrateKbps(t.audio) * 1000;
    playlistLines.push(
      `#EXT-X-STREAM-INF:BANDWIDTH=${bandwidth},RESOLUTION=${t.width}x${t.height}`
    );
    playlistLines.push(`${t.name}/playlist.m3u8`);
  }

  const masterPath = path.join(outputDir, 'master.m3u8');
  fs.writeFileSync(masterPath, `${playlistLines.join('\n')}\n`);

  const outputId = path.basename(outputDir);
  return `uploads/hls/${outputId}/master.m3u8`;
}

export async function queueLessonHlsTranscode(lessonId: string): Promise<void> {
  const lesson = await prisma.lesson.findUnique({ where: { id: lessonId } });
  if (!lesson?.videoUrl || !isLocalVideoUrl(lesson.videoUrl)) return;

  const inputPath = resolveUploadPath(lesson.videoUrl);
  if (!fs.existsSync(inputPath)) {
    await prisma.lesson.update({
      where: { id: lessonId },
      data: { hlsStatus: 'FAILED' },
    });
    return;
  }

  await queueLessonHlsTranscodeFromPath(lessonId, inputPath);
}

export async function queueLessonHlsTranscodeFromPath(lessonId: string, inputPath: string): Promise<void> {
  if (!fs.existsSync(inputPath)) {
    await prisma.lesson.update({
      where: { id: lessonId },
      data: { hlsStatus: 'FAILED' },
    });
    return;
  }

  const outputId = lessonId.replace(/-/g, '');
  const outputDir = path.join(path.resolve(env.uploadDir), 'hls', outputId);
  const relativeHlsPath = `uploads/hls/${outputId}/master.m3u8`;

  await prisma.lesson.update({
    where: { id: lessonId },
    data: { hlsStatus: 'PROCESSING', hlsUrl: null },
  });

  try {
    await transcodeToHLS(inputPath, outputDir);
    await prisma.lesson.update({
      where: { id: lessonId },
      data: { hlsUrl: relativeHlsPath, hlsStatus: 'READY' },
    });
  } catch (err) {
    console.error('HLS transcode failed for lesson', lessonId, err);
    await prisma.lesson.update({
      where: { id: lessonId },
      data: { hlsStatus: 'FAILED' },
    });
  }
}

export async function queueHlsTranscodeForLessons(lessonIds: string[]): Promise<void> {
  for (const lessonId of lessonIds) {
    try {
      await queueLessonHlsTranscode(lessonId);
    } catch (err) {
      console.error('queueLessonHlsTranscode error', lessonId, err);
    }
  }
}
