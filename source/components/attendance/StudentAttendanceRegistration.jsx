"use client";

import { useMemo, useState } from "react";
import api from "@/lib/api";

export default function StudentAttendanceRegistration() {
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState(null);

  const deviceFingerprint = useMemo(() => {
    if (typeof window === "undefined") return "";
    return `${navigator.userAgent}-${window.screen.width}-${window.screen.height}`;
  }, []);

  const onSubmit = async () => {
    setLoading(true);
    setMessage(null);
    const res = await api.request("/attendance/register", {
      method: "POST",
      body: {
        session_code: code.toUpperCase(),
        device_fingerprint: deviceFingerprint,
      },
    });
    if (res?.success) {
      setMessage({ type: "success", text: res.message || "تم تسجيل الحضور بنجاح" });
    } else {
      setMessage({ type: "error", text: res?.message || "فشل التسجيل" });
    }
    setLoading(false);
  };

  return (
    <div dir="rtl" className="mx-auto max-w-[500px] rounded border bg-white p-6 shadow-sm" style={{ fontFamily: "var(--font-cairo)" }}>
      <h3 className="mb-4 text-center text-xl font-bold">تسجيل الحضور</h3>
      <input
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 6))}
        placeholder="أدخل كود الجلسة"
        className="mb-4 w-full rounded border p-3 text-center"
        style={{ fontSize: 24, letterSpacing: 8 }}
      />
      <button
        onClick={onSubmit}
        disabled={code.length !== 6 || loading}
        className="w-full rounded bg-green-600 p-3 text-white disabled:opacity-50"
      >
        {loading ? "جاري التسجيل..." : "تسجيل الحضور"}
      </button>

      {message ? (
        <div className={`mt-4 rounded p-3 ${message.type === "success" ? "bg-green-100 text-green-800" : "bg-red-100 text-red-800"}`}>
          {message.text}
        </div>
      ) : null}
    </div>
  );
}

