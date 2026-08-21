import { Response } from 'express';
import { AuthRequest } from '../../middleware/auth';
import { ApiResponse } from '../../utils/apiResponse';
import { videoService } from './video.service';
import {
  ensureYouTubeQualityCached,
  listYouTubeQualities,
  queueYouTubeLessonHlsIngest,
  streamMp4WithRange,
  verifyLessonYouTubeAccess,
} from '../../services/youtube-video.service';

async function resolveRedirectUrl(raw: string): Promise<string> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    const response = await fetch(raw, {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: { Range: 'bytes=0-0' },
    });
    return response.url || raw;
  } finally {
    clearTimeout(timeout);
  }
}

export const videoController = {
  async upload(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const file = req.file;
      if (!file) return ApiResponse.badRequest(res, 'No video file provided');
      const lessonId = typeof req.body?.lessonId === 'string' ? req.body.lessonId : undefined;
      const result = await videoService.upload(req.user.id, file, lessonId);
      return ApiResponse.created(res, result);
    } catch (err) {
      return ApiResponse.error(res, 'Failed to upload video', 500);
    }
  },

  async getStreamUrl(req: AuthRequest, res: Response) {
    try {
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const result = await videoService.getStreamUrl(id, req.user?.id);
      if (!result) return ApiResponse.notFound(res, 'Video not found');
      return ApiResponse.success(res, result);
    } catch (err) {
      return ApiResponse.error(res, 'Failed to get stream URL', 500);
    }
  },

  async deleteVideo(req: AuthRequest, res: Response) {
    try {
      if (!req.user) return ApiResponse.unauthorized(res);
      const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
      const result = await videoService.deleteVideo(id, req.user.id, req.user.role);
      if (!result) return ApiResponse.notFound(res, 'Video not found');
      return ApiResponse.success(res, null, 'Video deleted');
    } catch (err) {
      return ApiResponse.error(res, 'Failed to delete video', 500);
    }
  },

  async getYouTubeQualities(req: AuthRequest, res: Response) {
    try {
      const videoId = Array.isArray(req.params.videoId) ? req.params.videoId[0] : req.params.videoId;
      const courseId = typeof req.query.courseId === 'string' ? req.query.courseId : undefined;
      const lessonId = typeof req.query.lessonId === 'string' ? req.query.lessonId : undefined;

      const access = await verifyLessonYouTubeAccess(lessonId, courseId, videoId);
      if (!access.ok) return ApiResponse.forbidden(res, 'Lesson access denied');

      if (access.lessonId) {
        const streamingEnabled = process.env.YOUTUBE_STREAM_ENABLED === 'true';
        if (streamingEnabled) {
          void queueYouTubeLessonHlsIngest(access.lessonId);
        }
      }

      const qualities = await listYouTubeQualities(videoId);
      const streamingAvailable = process.env.YOUTUBE_STREAM_ENABLED === 'true';
      return ApiResponse.success(res, { videoId, qualities, streamingAvailable });
    } catch (err) {
      return ApiResponse.error(res, 'Failed to list YouTube qualities', 500);
    }
  },

  async prepareYouTubeQuality(req: AuthRequest, res: Response) {
    try {
      const videoId = Array.isArray(req.params.videoId) ? req.params.videoId[0] : req.params.videoId;
      const courseId = typeof req.query.courseId === 'string' ? req.query.courseId : undefined;
      const lessonId = typeof req.query.lessonId === 'string' ? req.query.lessonId : undefined;
      const height = parseInt(
        String(req.body?.height ?? req.query.height ?? ''),
        10
      );

      if (!Number.isFinite(height) || height <= 0) {
        return ApiResponse.badRequest(res, 'Valid height is required');
      }

      const access = await verifyLessonYouTubeAccess(lessonId, courseId, videoId);
      if (!access.ok) return ApiResponse.forbidden(res, 'Lesson access denied');

      void ensureYouTubeQualityCached(videoId, height).catch((err) => {
        console.error('YouTube quality prepare failed', videoId, height, err);
      });

      return ApiResponse.success(res, { videoId, height, status: 'started' });
    } catch (err) {
      return ApiResponse.error(res, 'Failed to prepare YouTube quality', 500);
    }
  },

  async streamYouTubeQuality(req: AuthRequest, res: Response) {
    try {
      const videoId = Array.isArray(req.params.videoId) ? req.params.videoId[0] : req.params.videoId;
      const courseId = typeof req.query.courseId === 'string' ? req.query.courseId : undefined;
      const lessonId = typeof req.query.lessonId === 'string' ? req.query.lessonId : undefined;
      const height = parseInt(typeof req.query.height === 'string' ? req.query.height : '', 10);

      if (!Number.isFinite(height) || height <= 0) {
        return ApiResponse.badRequest(res, 'Valid height is required');
      }

      const access = await verifyLessonYouTubeAccess(lessonId, courseId, videoId);
      if (!access.ok) return ApiResponse.forbidden(res, 'Lesson access denied');

      const filePath = await ensureYouTubeQualityCached(videoId, height);
      streamMp4WithRange(res, filePath, req.headers.range);
    } catch (err) {
      console.error('YouTube stream error', err);
      return ApiResponse.error(res, 'Failed to stream YouTube video', 500);
    }
  },

  async resolveUrl(req: AuthRequest, res: Response) {
    try {
      const url = String(req.query.url || '').trim();
      if (!/^https?:\/\//i.test(url)) {
        return ApiResponse.badRequest(res, 'Valid URL is required');
      }
      const resolved = await resolveRedirectUrl(url);
      return ApiResponse.success(res, { url: resolved });
    } catch {
      const url = String(req.query.url || '').trim();
      return ApiResponse.success(res, { url });
    }
  },
};
