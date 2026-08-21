"use client";

import { useMemo, useState } from "react";
import { api } from "@/hooks/use-api";
import { useI18n } from "@/lib/i18n";

type Props = {
  title?: string;
  subtitle?: string;
};

export default function AttendanceCodeRegistration({ title, subtitle }: Props) {
  const { locale, dir } = useI18n();
  const isAr = (locale ?? "").toLowerCase().startsWith("ar");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const deviceFingerprint = useMemo(() => {
    if (typeof window === "undefined") return "";
    return `${navigator.userAgent}-${window.screen.width}-${window.screen.height}`;
  }, []);

  const submit = async () => {
    if (code.length !== 6) return;
    setLoading(true);
    setMessage(null);
    try {
      const res = await api.registerAttendanceByCode({
        session_code: code.toUpperCase(),
        device_fingerprint: deviceFingerprint,
      });
      if (res?.success) {
        setMessage({
          type: "success",
          text: res.message || (isAr ? "تم تسجيل الحضور بنجاح" : "Attendance registered successfully"),
        });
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
        {title || (isAr ? "تسجيل الحضور بالكود" : "Register attendance by code")}
      </h3>
      <p className="mt-1 text-xs text-[#64748B]">
        {subtitle || (isAr ? "أدخل كود الجلسة لتسجيل الحضور مباشرة" : "Enter the session code to register attendance.")}
      </p>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
          placeholder="ABC123"
          className="h-10 w-40 rounded-xl border border-[#E2E8F0] px-3 text-center text-sm font-bold tracking-[0.25em] text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
        />
        <button
          type="button"
          onClick={submit}
          disabled={loading || code.length !== 6}
          className="h-10 rounded-xl bg-[#059669] px-4 text-sm font-bold text-white hover:bg-[#047857] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? (isAr ? "جاري التسجيل..." : "Registering...") : isAr ? "تسجيل بالكود" : "Register by code"}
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

