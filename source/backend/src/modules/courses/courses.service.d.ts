export type CourseSort = 'popular' | 'newest' | 'priceAsc' | 'priceDesc' | 'rating';
export interface ListCoursesParams {
  page?: number;
  limit?: number;
  search?: string;
  category?: string;
  status?: string;
  sort?: CourseSort;
}
export interface CreateCourseInput {
  title: string;
  titleAr?: string;
  description?: string;
  descriptionAr?: string;
  thumbnail?: string;
  previewVideo?: string;
  brochureUrl?: string;
  price?: number;
  currency?: string;
  discountPrice?: number;
  category?: string;
  level?: string;
  language?: string;
  status?: string;
  featured?: boolean;
}
export interface UpdateCourseInput extends Partial<CreateCourseInput> {}

export declare const coursesService: {
  list(params: ListCoursesParams, query: Record<string, unknown>): Promise<{
    data: Record<string, unknown>[];
    total: number;
    page: number;
    limit: number;
  }>;
  listInstructors(params: { role?: string; limit?: number }): Promise<Record<string, unknown>[]>;
  getFeaturedInstructors(limit?: number): Promise<Record<string, unknown>[]>;
  getInstructorProfile(instructorId: string): Promise<Record<string, unknown> | null>;
  getFeatured(limit?: number): Promise<Record<string, unknown>[]>;
  getById(idOrSlug: string, userId?: string, userRole?: string): Promise<Record<string, unknown> | null>;
  getCurriculum(courseIdOrSlug: string, userId?: string, userRole?: string): Promise<Record<string, unknown> | null>;
  create(instructorId: string, input: CreateCourseInput, isAdmin?: boolean): Promise<Record<string, unknown>>;
  update(id: string, userId: string, input: UpdateCourseInput, userRole?: string): Promise<Record<string, unknown> | null>;
  delete(id: string, userId: string, userRole: string): Promise<true | null>;
  updateStatus(
    id: string,
    userId: string,
    userRole: string,
    status: 'PUBLISHED' | 'HIDDEN' | 'DRAFT' | 'UPCOMING'
  ): Promise<Record<string, unknown> | null>;
  recalculateTotalVideoSize(courseId: string): Promise<number>;
};
