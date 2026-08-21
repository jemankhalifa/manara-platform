export interface CreateLessonInput {
  title: string;
  titleAr?: string;
  description?: string;
  type?: string;
  order?: number;
  duration?: number;
  content?: string;
  pdfUrl?: string;
  isFree?: boolean;
  isPreview?: boolean;
  videoUrl?: string;
  videoSize?: number;
}
export interface UpdateLessonInput extends Partial<CreateLessonInput> {}

export declare const lessonsService: {
  listByChapter(chapterId: string): Promise<Record<string, unknown>[]>;
  create(
    chapterId: string,
    userId: string,
    input: CreateLessonInput,
    file?: Express.Multer.File
  ): Promise<Record<string, unknown> | null>;
  update(id: string, userId: string, input: UpdateLessonInput): Promise<Record<string, unknown> | null>;
  delete(id: string, userId: string): Promise<true | null>;
  complete(lessonId: string, userId: string, reachedEnd?: boolean): Promise<Record<string, unknown> | null>;
  updateProgress(lessonId: string, userId: string, watchTime: number): Promise<Record<string, unknown> | null>;
  getNotes(lessonId: string, userId: string): Promise<Record<string, unknown> | null>;
  saveNotes(lessonId: string, userId: string, content: string): Promise<Record<string, unknown> | null>;
  getQuiz(lessonId: string): Promise<Record<string, unknown>[]>;
  submitQuiz(
    lessonId: string,
    userId: string,
    quizId: string,
    answer: string
  ): Promise<Record<string, unknown> | null>;
  getProgressData(
    lessonId: string,
    userId: string
  ): Promise<{ progressData: Record<string, unknown> | null; completed: boolean; watchTime: number }>;
  saveProgressData(
    lessonId: string,
    userId: string,
    progressData: Record<string, unknown>
  ): Promise<Record<string, unknown> | null>;
};
