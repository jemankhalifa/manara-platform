import { z } from 'zod';

const lessonTypeEnum = z.enum([
  'VIDEO',
  'PDF',
  'TEXT',
  'QUIZ',
  'LIVE_SESSION',
  'SCORM',
  'INTERACTIVE_FLOW',
  'FLASHCARDS',
  'INTERACTIVE_IMAGE',
  'ASSIGNMENT',
]);

export const createLessonSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  titleAr: z.string().max(200).optional(),
  description: z.string().optional(),
  type: lessonTypeEnum.optional(),
  order: z.coerce.number().int().min(0).optional(),
  duration: z.coerce.number().int().min(0).optional(),
  content: z.string().optional(),
  videoUrl: z.string().optional(),
  pdfUrl: z.string().optional(),
  isFree: z.boolean().optional(),
  isPreview: z.boolean().optional(),
  isPublished: z.boolean().optional(),
});

export const updateLessonSchema = createLessonSchema.partial();

export const saveNotesSchema = z.object({
  content: z.string().min(1, 'Content is required'),
});

export const submitQuizSchema = z.object({
  // Content JSON questions often use short non-UUID ids (e.g. "vi74fws1").
  quizId: z.string().min(1),
  answer: z.string(),
});

export const lessonProgressSchema = z.object({
  watchTime: z.coerce.number().int().min(0),
});

export const completeLessonSchema = z.object({
  reachedEnd: z.boolean().optional(),
});

export const lessonProgressDataSchema = z.object({
  progressData: z.record(z.string(), z.unknown()),
});

export const finishQuizAttemptSchema = z.object({
  scorePercent: z.coerce.number().min(0).max(100),
  answers: z.record(z.string(), z.string()).optional(),
  startedAt: z.union([z.string(), z.number()]).optional(),
  questionTimings: z.record(z.string(), z.coerce.number().min(0)).optional(),
  /** Authoritative counts from the student player (keeps admin in sync with student view). */
  correctCount: z.coerce.number().int().min(0).optional(),
  totalQuestions: z.coerce.number().int().min(0).optional(),
});

export type CreateLessonInput = z.infer<typeof createLessonSchema>;
export type UpdateLessonInput = z.infer<typeof updateLessonSchema>;
export type SaveNotesInput = z.infer<typeof saveNotesSchema>;
export type SubmitQuizInput = z.infer<typeof submitQuizSchema>;
export type LessonProgressInput = z.infer<typeof lessonProgressSchema>;
export type CompleteLessonInput = z.infer<typeof completeLessonSchema>;
export type FinishQuizAttemptInput = z.infer<typeof finishQuizAttemptSchema>;
