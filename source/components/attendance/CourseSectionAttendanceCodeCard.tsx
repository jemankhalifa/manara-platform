"use client";

import { useEffect, useMemo, useState } from "react";
import { Copy, RefreshCw } from "lucide-react";
import { useApi, api } from "@/hooks/use-api";

type RoleVariant = "teacher" | "instructor";

type ChapterLike = {
  id?: string;
  title?: string;
  titleAr?: string;
  lessons?: Array<{ id?: string; title?: string; titleAr?: string }>;
};

type CourseLike = {
  id: string;
  title?: string;
  titleAr?: string;
  name?: string;
  nameAr?: string;
  chapters?: ChapterLike[];
};

type Props = {
  role: RoleVariant;
  locale?: "ar" | "en";
};

function normalizeCourses(raw: unknown): CourseLike[] {
  if (Array.isArray(raw)) return raw as CourseLike[];
  if (raw && typeof raw === "object" && Array.isArray((raw as { data?: unknown[] }).data)) {
    return (raw as { data: CourseLike[] }).data;
  }
  return [];
}

function normalizeChapters(raw: unknown): ChapterLike[] {
  if (Array.isArray(raw)) return raw as ChapterLike[];
  if (raw && typeof raw === "object" && Array.isArray((raw as { data?: unknown[] }).data)) {
    return (raw as { data: ChapterLike[] }).data;
  }
  return [];
}

export default function CourseSectionAttendanceCodeCard({ role, locale = "en" }: Props) {
  const isAr = locale === "ar";
  const [duration, setDuration] = useState(60);
  const [selectedCourseId, setSelectedCourseId] = useState("");
  const [selectedSectionId, setSelectedSectionId] = useState("");
  const [selectedLessonId, setSelectedLessonId] = useState("");
  const [loading, setLoading] = useState(false);
  const [code, setCode] = useState<string | null>(null);
  const [sessionInfo, setSessionInfo] = useState<{ startTime?: string; endTime?: string } | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [messageType, setMessageType] = useState<"success" | "error" | null>(null);

  const coursesFetcher = role === "teacher" ? () => api.getTeacherAssignedCourses() : () => api.getInstructorCourses();
  const { data: coursesRes, loading: coursesLoading, error: coursesError } = useApi(coursesFetcher);
  const courses = useMemo(() => normalizeCourses(coursesRes), [coursesRes]);

  useEffect(() => {
    if (!selectedCourseId && courses.length > 0) {
      setSelectedCourseId(courses[0].id);
    }
  }, [courses, selectedCourseId]);

  const {
    data: chaptersRes,
    loading: chaptersLoading,
    error: chaptersError,
  } = useApi(
    () =>
      selectedCourseId
        ? role === "teacher"
          ? Promise.resolve({
              success: true,
              data: courses.find((c) => c.id === selectedCourseId)?.chapters || [],
            } as { success: boolean; data: ChapterLike[] })
          : api.getInstructorCourseChapters(selectedCourseId)
        : Promise.resolve({ success: true, data: [] } as { success: boolean; data: ChapterLike[] }),
    { immediate: !!selectedCourseId, deps: [selectedCourseId, role, courses] }
  );

  const sections = useMemo(() => normalizeChapters(chaptersRes), [chaptersRes]);

  useEffect(() => {
    if (sections.length === 0) {
      setSelectedSectionId("");
      return;
    }
    if (!sections.some((s) => s.id === selectedSectionId)) {
      setSelectedSectionId(sections[0]?.id || "");
    }
  }, [sections, selectedSectionId]);

  const lessons = useMemo(() => {
    const section = sections.find((s) => s.id === selectedSectionId);
    return Array.isArray(section?.lessons) ? section!.lessons! : [];
  }, [sections, selectedSectionId]);

  useEffect(() => {
    if (lessons.length === 0) {
      setSelectedLessonId("");
      return;
    }
    if (!lessons.some((l) => l.id === selectedLessonId)) {
      setSelectedLessonId(lessons[0]?.id || "");
    }
  }, [lessons, selectedLessonId]);

  const generateCode = async () => {
    if (!selectedLessonId) return;
    setLoading(true);
    setMessage(null);
    setMessageType(null);
    setCode(null);
    setSessionInfo(null);
    try {
      const res = await api.createAttendanceSession({
        lesson_id: selectedLessonId,
        duration,
      });
      const row = (res as { data?: Record<string, unknown> }).data || {};
      const sessionCode = String(row.session_code ?? row.sessionCode ?? "");
      if ((res as { success?: boolean }).success && sessionCode) {
        setCode(sessionCode);
        setSessionInfo({
          startTime: typeof row.start_time === "string" ? row.start_time : undefined,
          endTime: typeof row.end_time === "string" ? row.end_time : undefined,
        });
        setMessage(isAr ? "تم إنشاء كود الحضور بنجاح" : "Attendance code generated successfully");
        setMessageType("success");
      } else {
        setMessage((res as { message?: string }).message || (isAr ? "تعذر إنشاء الكود" : "Failed to generate code"));
        setMessageType("error");
      }
    } catch {
      setMessage(isAr ? "حدث خطأ أثناء إنشاء الكود" : "Something went wrong while generating the code");
      setMessageType("error");
    } finally {
      setLoading(false);
    }
  };

  const copyCode = async () => {
    if (!code) return;
    try {
      await navigator.clipboard.writeText(code);
      setMessage(isAr ? "تم نسخ الكود" : "Code copied");
      setMessageType("success");
    } catch {
      setMessage(isAr ? "تعذر نسخ الكود" : "Failed to copy code");
      setMessageType("error");
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E2E8F0]/60 shadow-sm p-6">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div>
          <h3 className="font-bold text-[#0F172A]">
            {isAr ? "توليد كود حضور للطلاب" : "Generate Attendance Code"}
          </h3>
          <p className="text-xs text-[#64748B] mt-1">
            {isAr
              ? "اختر المقرر والشعبة (القسم) والدرس، ثم شارك الكود مع الطلاب لتسجيل حضورهم."
              : "Select course, section, and lesson, then share the code so students can register attendance."}
          </p>
        </div>
        <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10">
          <RefreshCw className="w-5 h-5 text-primary" />
        </div>
      </div>

      {coursesLoading ? (
        <p className="text-sm text-[#64748B]">{isAr ? "جارٍ تحميل المقررات..." : "Loading courses..."}</p>
      ) : coursesError ? (
        <p className="text-sm font-semibold text-red-700">{coursesError}</p>
      ) : courses.length === 0 ? (
        <p className="text-sm text-[#64748B]">{isAr ? "لا توجد مقررات متاحة" : "No courses available"}</p>
      ) : (
        <div className="space-y-4">
          <div className="grid md:grid-cols-3 gap-3">
            <div>
              <p className="text-xs text-[#64748B] font-semibold uppercase tracking-wider">
                {isAr ? "المقرر" : "Course"}
              </p>
              <select
                value={selectedCourseId}
                onChange={(e) => {
                  setSelectedCourseId(e.target.value);
                  setSelectedSectionId("");
                  setSelectedLessonId("");
                  setCode(null);
                }}
                className="mt-2 w-full appearance-none px-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm font-medium text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#059669]/20 focus:border-[#059669]"
              >
                {courses.map((course) => (
                  <option key={course.id} value={course.id}>
                    {isAr
                      ? course.titleAr || course.title || course.nameAr || course.name || course.id
                      : course.title || course.titleAr || course.name || course.nameAr || course.id}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <p className="text-xs text-[#64748B] font-semibold uppercase tracking-wider">
                {isAr ? "الشعبة / القسم" : "Section"}
              </p>
              <select
                value={selectedSectionId}
                onChange={(e) => {
                  setSelectedSectionId(e.target.value);
                  setSelectedLessonId("");
                  setCode(null);
                }}
                disabled={chaptersLoading || sections.length === 0}
                className="mt-2 w-full appearance-none px-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm font-medium text-[#0F172A] disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[#059669]/20 focus:border-[#059669]"
              >
                {sections.length === 0 ? (
                  <option value="">{isAr ? "لا توجد شعب" : "No sections"}</option>
                ) : (
                  sections.map((sec) => (
                    <option key={sec.id} value={sec.id}>
                      {isAr ? sec.titleAr || sec.title || sec.id : sec.title || sec.titleAr || sec.id}
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <p className="text-xs text-[#64748B] font-semibold uppercase tracking-wider">
                {isAr ? "الدرس" : "Lesson"}
              </p>
              <select
                value={selectedLessonId}
                onChange={(e) => {
                  setSelectedLessonId(e.target.value);
                  setCode(null);
                }}
                disabled={lessons.length === 0}
                className="mt-2 w-full appearance-none px-4 py-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm font-medium text-[#0F172A] disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-[#059669]/20 focus:border-[#059669]"
              >
                {lessons.length === 0 ? (
                  <option value="">{isAr ? "لا توجد دروس" : "No lessons"}</option>
                ) : (
                  lessons.map((lesson) => (
                    <option key={lesson.id} value={lesson.id}>
                      {isAr ? lesson.titleAr || lesson.title || lesson.id : lesson.title || lesson.titleAr || lesson.id}
                    </option>
                  ))
                )}
              </select>
            </div>
          </div>

          {chaptersError ? <p className="text-xs font-semibold text-red-700">{chaptersError}</p> : null}

          <div className="flex flex-wrap items-end gap-3">
            <label className="text-xs text-[#64748B] font-semibold uppercase tracking-wider">
              {isAr ? "مدة صلاحية الكود (دقيقة)" : "Code Duration (min)"}
              <input
                type="number"
                min={5}
                max={240}
                value={duration}
                onChange={(e) => setDuration(Math.max(5, Math.min(240, Number(e.target.value) || 60)))}
                className="mt-2 block w-28 rounded-xl border border-[#E2E8F0] px-3 py-2 text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#059669]/20 focus:border-[#059669]"
              />
            </label>

            <button
              type="button"
              onClick={generateCode}
              disabled={!selectedLessonId || loading}
              className="rounded-xl bg-[#059669] text-white px-5 py-2.5 text-sm font-bold hover:bg-[#047857] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? (isAr ? "جارٍ الإنشاء..." : "Generating...") : isAr ? "إنشاء الكود" : "Generate Code"}
            </button>
          </div>
        </div>
      )}

      {code ? (
        <div className="mt-4 rounded-xl border border-[#D1FAE5] bg-[#ECFDF5] p-4">
          <p className="text-xs font-semibold text-[#047857]">{isAr ? "كود الحضور" : "Attendance Code"}</p>
          <div className="mt-1 flex items-center justify-between gap-3">
            <p className="text-2xl sm:text-3xl font-black tracking-[0.35em] text-[#065F46]">{code}</p>
            <button
              type="button"
              onClick={copyCode}
              className="inline-flex items-center gap-2 rounded-xl border border-[#A7F3D0] bg-white px-3 py-2 text-xs font-semibold text-[#065F46] hover:bg-[#F0FDF4]"
            >
              <Copy className="w-3.5 h-3.5" />
              {isAr ? "نسخ" : "Copy"}
            </button>
          </div>
          {sessionInfo?.endTime ? (
            <p className="mt-2 text-xs text-[#065F46]">
              {isAr ? "ينتهي في:" : "Expires at:"}{" "}
              {new Date(sessionInfo.endTime).toLocaleString(isAr ? "ar-EG" : "en-US")}
            </p>
          ) : null}
        </div>
      ) : null}

      {message ? (
        <p className={`mt-3 text-xs font-semibold ${messageType === "error" ? "text-red-700" : "text-[#047857]"}`}>
          {message}
        </p>
      ) : null}
    </div>
  );
}
