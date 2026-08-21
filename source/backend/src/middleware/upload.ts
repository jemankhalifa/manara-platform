import type { NextFunction, Request, RequestHandler, Response } from 'express';
import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env';
import fs from 'fs';
import { convertUploadedImageToWebp } from '../lib/convert-upload-image';

const uploadDir = path.resolve(env.uploadDir);
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  },
});

const fileFilter = (_req: any, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  const ext = path.extname(file.originalname || '').toLowerCase();
  const allowedMimes = [
    'image/jpeg', 'image/png', 'image/gif', 'image/webp',
    'video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo', 'video/mpeg', 'video/ogg',
    'audio/webm', 'audio/ogg', 'audio/mpeg', 'audio/mp4', 'audio/wav', 'audio/x-wav',
    'application/pdf',
    'application/zip', 'application/x-zip-compressed',
    'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  ];
  const isMimeAllowed = allowedMimes.includes(file.mimetype);
  const isPdfByExtension = ext === '.pdf' && (file.mimetype === 'application/octet-stream' || file.mimetype === '');
  if (isMimeAllowed || isPdfByExtension) {
    cb(null, true);
  } else {
    cb(new Error(`File type ${file.mimetype} is not allowed`));
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: env.maxFileSize },
});

const scormUpload = multer({
  storage,
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const ok =
      file.mimetype === 'application/zip' ||
      file.mimetype === 'application/x-zip-compressed' ||
      ext === '.zip';
    if (ok) cb(null, true);
    else cb(new Error('SCORM package must be a .zip file'));
  },
  limits: { fileSize: Math.max(env.maxFileSize, 250 * 1024 * 1024) },
});

async function processUploadedFiles(req: Request, _res: Response, next: NextFunction) {
  try {
    const request = req as Request & {
      file?: Express.Multer.File;
      files?: Express.Multer.File[] | { [fieldname: string]: Express.Multer.File[] };
    };

    if (request.file) {
      request.file = await convertUploadedImageToWebp(request.file);
    }

    if (Array.isArray(request.files)) {
      request.files = await Promise.all(request.files.map(convertUploadedImageToWebp));
    } else if (request.files && typeof request.files === 'object') {
      for (const key of Object.keys(request.files)) {
        const files = request.files[key];
        request.files[key] = await Promise.all(files.map(convertUploadedImageToWebp));
      }
    }

    next();
  } catch (error) {
    next(error);
  }
}

function wrapImageUpload(multerMiddleware: RequestHandler): RequestHandler {
  return (req, res, next) => {
    multerMiddleware(req, res, (error?: unknown) => {
      if (error) return next(error);
      void processUploadedFiles(req, res, next);
    });
  };
}

export const uploadImage = wrapImageUpload(upload.single('image'));
export const uploadVideo = upload.single('video');
export const uploadFile = wrapImageUpload(upload.single('file'));
export const uploadScormPackage = scormUpload.single('file');
export const uploadMultiple = wrapImageUpload(upload.array('files', 10));
