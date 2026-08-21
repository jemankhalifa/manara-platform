"use client";

import { useState } from "react";
import { api } from "@/hooks/use-api";

type Props = {
  lessonId?: string;
  title?: string;
  subtitle?: string;
  locale?: "ar" | "en";
};

/** Staff generates a short-lived code for a lesson; students redeem it on the attendance page. */
export default function LessonSessionCodePanel({ lessonId, title, subtitle, locale = "ar" }: Props) {
  const isAr = locale === "ar";
  const [duration, setDuration] = useState(60);
  const [code, setCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const generate = async () => {
    if (!lessonId) return;
    setLoading(true);
    setErr(null);
    setCode(null);
    try {
      const res = await api.createAttendanceSession({ lesson_id: lessonId, duration });
      const row = (res as { data?: Record<string, unknown>; success?: boolean; message?: string })?.data;
      const c =
        row &&
        (String(row.session_code ?? row.sessionCode ?? "") ||
          String((row as { session_code?: string }).session_code ?? ""));
      if ((res as { success?: boolean })?.success && c) setCode(c);
      else setErr((res as { message?: string }).message || (isAr ? "تعذر الإنشاء" : "Failed to create session"));
    } catch {
      setErr(isAr ? "حدث خطأ" : "Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50 to-white p-4 shadow-sm" dir={isAr ? "rtl" : "ltr"}>
      <h3 className="text-sm font-bold text-[#0F172A]">{title || (isAr ? "كود جلسة الحضور" : "Session attendance code")}</h3>
      <p className="mt-1 text-xs text-[#64748B]">
        {subtitle ||
          (isAr
            ? "أنشئ كودًا للدرس المحدد ليشاركه الطلاب لتسجيل حضورهم."
            : "Generate a code for the selected lesson; students enter it to check in.")}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <label className="text-xs font-semibold text-[#64748B]">
          {isAr ? "المدة (دقيقة)" : "Duration (min)"}
          <input
            type="number"
            min={5}
            max={240}
            value={duration}
            onChange={(e) => setDuration(Number(e.target.value) || 60)}
            className="ml-2 mr-2 mt-1 w-20 rounded-lg border border-[#E2E8F0] px-2 py-1 text-sm"
          />
        </label>
        <button
          type="button"
          disabled={!lessonId || loading}
          onClick={generate}
          className="rounded-xl bg-amber-600 px-4 py-2 text-sm font-bold text-white hover:bg-amber-700 disabled:opacity-50"
        >
          {loading ? (isAr ? "جارٍ الإنشاء…" : "Creating…") : isAr ? "إنشاء الكود" : "Generate code"}
        </button>
      </div>
      {code ? (
        <div className="mt-3 rounded-xl border border-amber-300 bg-white px-4 py-3 text-center">
          <p className="text-xs font-semibold text-[#64748B]">{isAr ? "الكود" : "Code"}</p>
          <p className="text-2xl font-black tracking-[0.4em] text-amber-900">{code}</p>
        </div>
      ) : null}
      {err ? <p className="mt-2 text-xs font-semibold text-red-600">{err}</p> : null}
    </div>
  );
}
