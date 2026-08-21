"use client";

import { useState } from "react";
import { api } from "@/hooks/use-api";
import { useI18n } from "@/lib/i18n";

type Props = {
  courseId?: string;
  classId?: string;
  lessonId?: string;
  chapterId?: string;
  title?: string;
  subtitle?: string;
};

export default function ManualAttendanceByStudentCode({ courseId, classId, lessonId, chapterId, title, subtitle }: Props) {
  const { locale, dir } = useI18n();
  const isAr = (locale ?? "").toLowerCase().startsWith("ar");
  const [studentCode, setStudentCode] = useState("");
  const [status, setStatus] = useState("حضر");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const submit = async () => {
    if ((!courseId && !classId) || !studentCode.trim()) return;
    if (courseId && !lessonId) return;
    setLoading(true);
    setMessage(null);
    try {
      const res = await api.registerAttendanceByStudentCode({
        student_code: studentCode.trim().toUpperCase(),
        course_id: courseId || "",
        class_id: classId || "",
        lesson_id: lessonId || undefined,
        chapter_id: chapterId || undefined,
        status,
      });
      if (res?.success) {
        setMessage({
          type: "success",
          text: res.message || (isAr ? "تم تسجيل الحضور بنجاح" : "Attendance registered successfully"),
        });
        setStudentCode("");
      } else {
        setMessage({
          type: "error",
          text: res?.message || (isAr ? "فشل تسجيل الحضور" : "Failed to register attendance"),
        });
      }
    } catch {
      setMessage({ type: "error", text: isAr ? "حدث خطأ" : "Something went wrong" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-[#E2E8F0]/70 bg-white p-4 shadow-sm" dir={dir}>
      <h3 className="text-sm font-bold text-[#0F172A]">
        {title || (isAr ? "تسجيل الحضور بكود الطالب" : "Manual registration by student code")}
      </h3>
      <p className="mt-1 text-xs text-[#64748B]">
        {subtitle ||
          (isAr
            ? "أدخل كود الطالب ليتم تسجيل حضوره يدويًا بواسطة المعلم/المدير"
            : "Enter the student code to mark attendance manually.")}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
          value={studentCode}
          onChange={(e) => setStudentCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 16))}
          placeholder="STUDENTCODE"
          className="h-10 w-56 rounded-xl border border-[#E2E8F0] px-3 text-center text-sm font-bold tracking-[0.15em] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-10 rounded-xl border border-[#E2E8F0] px-3 text-sm font-semibold text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
        >
          <option value="حضر">{isAr ? "حاضر" : "Present"}</option>
          <option value="غياب">{isAr ? "غائب" : "Absent"}</option>
          <option value="تأخر">{isAr ? "متأخر" : "Late"}</option>
          <option value="عذر">{isAr ? "عذر" : "Excused"}</option>
        </select>
        <button
          type="button"
          onClick={submit}
          disabled={loading || (!courseId && !classId) || !studentCode.trim() || (!!courseId && !lessonId)}
          className="h-10 rounded-xl bg-[#0EA5E9] px-4 text-sm font-bold text-white hover:bg-[#0284C7] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (isAr ? "جاري التسجيل..." : "Registering...") : isAr ? "تسجيل بالكود" : "Register"}
        </button>
      </div>

      {message ? (
        <div
          className={`mt-3 rounded-xl px-3 py-2 text-xs font-semibold ${
            message.type === "success" ? "bg-green-50 text-green-700" : "bg-red-50 text-red-700"
          }`}
        >
          {message.text}
        </div>
      ) : null}
    </div>
  );
}

