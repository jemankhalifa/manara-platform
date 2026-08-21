"use client"

import { useEffect, useState } from "react"
import Image from "next/image"
import { m } from "framer-motion"
import { Clock, Bell, Mail, Phone, MapPin, Globe } from "lucide-react"
import { useThemeConfigOptional } from "@/components/providers/ThemeConfigProvider"
import { usePlatformBranding } from "@/hooks/use-platform-branding"

export function ComingSoonPage() {
  const themeCtx = useThemeConfigOptional()
  const { branding } = usePlatformBranding()
  const config = themeCtx?.config
  const sc = config?.siteContent
  const theme = config?.theme
  const lang = config?.language || "ar"
  const isAr = lang === "ar"

  const primaryColor = theme?.primary_color || "#EB2D3C"
  const secondaryColor = theme?.secondary_color || "#1a1a2e"

  const [email, setEmail] = useState("")
  const [subscribed, setSubscribed] = useState(false)

  useEffect(() => {
    document.documentElement.dir = isAr ? "rtl" : "ltr"
  }, [isAr])

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault()
    if (email.trim()) {
      setSubscribed(true)
      setEmail("")
    }
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: theme?.body_bg || "#ffffff" }}>
      {/* Header */}
      <header className="w-full border-b" style={{ backgroundColor: theme?.header_bg || "#ffffff", borderColor: `${primaryColor}15` }}>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between h-[72px]">
          <div className="flex items-center gap-3">
            <div className="relative h-11 w-11 overflow-hidden rounded-xl shadow-md">
              <Image
                src={branding.logo}
                alt={branding.platformName}
                fill
                className="object-contain"
                sizes="44px"
              />
            </div>
            <div>
              <span className="text-xl font-bold tracking-tight block leading-tight"
                style={{ color: theme?.header_text || "#0F172A" }}>
                {branding.platformName}
              </span>
              <span className="text-[10px] font-medium uppercase tracking-[0.15em]"
                style={{ color: primaryColor }}>
                {isAr ? (sc?.navbar_logo_subtitle || "منصة تعليمية") : (sc?.navbar_logo_subtitle_en || "Educational Platform")}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {config?.contactPhone && (
              <a href={`tel:${config.contactPhone}`}
                className="hidden sm:flex items-center gap-1.5 text-sm opacity-70 hover:opacity-100 transition-opacity"
                style={{ color: theme?.header_text || "#0F172A" }}>
                <Phone className="w-3.5 h-3.5" />
                {config.contactPhone}
              </a>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center px-4 py-16 sm:py-24">
        <div className="max-w-2xl mx-auto text-center space-y-10" dir={isAr ? "rtl" : "ltr"}>
          {/* Animated Icon */}
          <m.div
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ type: "spring", stiffness: 200, damping: 20, delay: 0.1 }}
            className="mx-auto w-24 h-24 rounded-3xl flex items-center justify-center shadow-xl"
            style={{ backgroundColor: `${primaryColor}12` }}
          >
            <m.div
              animate={{ rotate: [0, 10, -10, 0] }}
              transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            >
              <Clock className="w-12 h-12" style={{ color: primaryColor }} />
            </m.div>
          </m.div>

          {/* Title */}
          <m.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2, duration: 0.6 }}
            className="space-y-4"
          >
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-extrabold leading-tight"
              style={{ color: theme?.body_text || "#0F172A" }}>
              {isAr ? "قريبًا..." : "Coming Soon..."}
            </h1>
            <div className="w-20 h-1.5 rounded-full mx-auto" style={{ backgroundColor: primaryColor }} />
            <p className="text-lg sm:text-xl leading-relaxed max-w-lg mx-auto" style={{ color: `${theme?.body_text || "#0F172A"}99` }}>
              {isAr
                ? `منصة ${branding.platformName} ستكون متاحة قريبًا. نعمل على تجهيز أفضل تجربة تعليمية لكم.`
                : `${branding.platformName} will be available soon. We're preparing the best learning experience for you.`}
            </p>
          </m.div>

          {/* Description (if available) */}
          {config?.description && (
            <m.p
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.35, duration: 0.5 }}
              className="text-base leading-relaxed max-w-md mx-auto"
              style={{ color: `${theme?.body_text || "#0F172A"}70` }}
            >
              {config.description}
            </m.p>
          )}

          {/* Notify Form */}
          <m.div
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.4, duration: 0.5 }}
          >
            {!subscribed ? (
              <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
                <div className="flex-1 relative">
                  <Mail className="absolute top-1/2 -translate-y-1/2 start-4 w-4 h-4 text-gray-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={isAr ? "أدخل بريدك الإلكتروني للإشعار" : "Enter your email to get notified"}
                    className="w-full rounded-xl border px-4 ps-11 py-3.5 text-sm outline-none transition-all focus:shadow-lg"
                    style={{
                      borderColor: `${primaryColor}30`,
                      color: theme?.body_text || "#0F172A",
                    }}
                    onFocus={(e) => { e.target.style.borderColor = primaryColor }}
                    onBlur={(e) => { e.target.style.borderColor = `${primaryColor}30` }}
                    required
                    dir="ltr"
                  />
                </div>
                <button
                  type="submit"
                  className="rounded-xl px-6 py-3.5 text-sm font-semibold shadow-lg transition-all hover:shadow-xl hover:scale-[1.02] active:scale-[0.98] flex items-center justify-center gap-2"
                  style={{ backgroundColor: primaryColor, color: theme?.button_text || "#ffffff" }}
                >
                  <Bell className="w-4 h-4" />
                  {isAr ? "أبلغني عند الإطلاق" : "Notify Me"}
                </button>
              </form>
            ) : (
              <m.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="rounded-2xl p-5 max-w-md mx-auto"
                style={{ backgroundColor: `${primaryColor}10`, border: `1px solid ${primaryColor}25` }}
              >
                <p className="text-sm font-medium" style={{ color: primaryColor }}>
                  {isAr ? "شكرًا لك! سنُعلمك فور إطلاق المنصة." : "Thank you! We'll notify you when we launch."}
                </p>
              </m.div>
            )}
          </m.div>

          {/* Features Preview */}
          <m.div
            initial={{ y: 30, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.55, duration: 0.5 }}
            className="grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-lg mx-auto pt-4"
          >
            {[
              { icon: "📚", ar: "دورات تعليمية", en: "Online Courses" },
              { icon: "🎓", ar: "شهادات معتمدة", en: "Certificates" },
              { icon: "👨‍🏫", ar: "مدربون متميزون", en: "Expert Instructors" },
            ].map((item, i) => (
              <m.div
                key={i}
                initial={{ y: 20, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.6 + i * 0.1 }}
                className="rounded-xl p-4 border"
                style={{ borderColor: `${primaryColor}15`, backgroundColor: `${primaryColor}05` }}
              >
                <span className="text-2xl block mb-1">{item.icon}</span>
                <span className="text-xs font-medium" style={{ color: `${theme?.body_text || "#0F172A"}90` }}>
                  {isAr ? item.ar : item.en}
                </span>
              </m.div>
            ))}
          </m.div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t py-8 px-4" style={{ backgroundColor: secondaryColor, borderColor: `${secondaryColor}50` }}>
        <div className="container mx-auto max-w-2xl" dir={isAr ? "rtl" : "ltr"}>
          <div className="flex flex-col items-center gap-4 text-center">
            <div className="flex items-center gap-2">
              <div className="relative h-8 w-8 overflow-hidden rounded-lg">
                <Image src={branding.logo} alt={branding.platformName} fill className="object-contain" sizes="32px" />
              </div>
              <span className="text-sm font-bold" style={{ color: theme?.footer_text || "#ffffff" }}>
                {branding.platformName}
              </span>
            </div>

            <div className="flex items-center gap-4 flex-wrap justify-center">
              {config?.contactEmail && (
                <a href={`mailto:${config.contactEmail}`}
                  className="flex items-center gap-1.5 text-xs opacity-70 hover:opacity-100 transition-opacity"
                  style={{ color: theme?.footer_text || "#ffffff" }}>
                  <Mail className="w-3 h-3" />
                  {config.contactEmail}
                </a>
              )}
              {config?.contactPhone && (
                <a href={`tel:${config.contactPhone}`}
                  className="flex items-center gap-1.5 text-xs opacity-70 hover:opacity-100 transition-opacity"
                  style={{ color: theme?.footer_text || "#ffffff" }}>
                  <Phone className="w-3 h-3" />
                  {config.contactPhone}
                </a>
              )}
              {config?.address && (
                <span className="flex items-center gap-1.5 text-xs opacity-60"
                  style={{ color: theme?.footer_text || "#ffffff" }}>
                  <MapPin className="w-3 h-3" />
                  {config.address}
                </span>
              )}
            </div>

            {config?.socialMedia && config.socialMedia.length > 0 && (
              <div className="flex items-center gap-3">
                {config.socialMedia.map((s, i) => (
                  <a key={i} href={s.url} target="_blank" rel="noopener noreferrer"
                    className="flex items-center justify-center w-8 h-8 rounded-lg opacity-60 hover:opacity-100 transition-all"
                    style={{ backgroundColor: `${theme?.footer_text || "#ffffff"}15`, color: theme?.footer_text || "#ffffff" }}>
                    <Globe className="w-3.5 h-3.5" />
                  </a>
                ))}
              </div>
            )}

            <p className="text-[11px] opacity-40" style={{ color: theme?.footer_text || "#ffffff" }}>
              &copy; {new Date().getFullYear()} {branding.platformName}. {isAr ? (sc?.copyright_text || "جميع الحقوق محفوظة") : (sc?.copyright_text_en || "All rights reserved")}
            </p>
            <a
              href="https://anmka.com"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[11px] opacity-30 hover:opacity-60 transition-opacity mt-1"
              style={{ color: theme?.footer_text || "#ffffff" }}
            >
              {isAr ? "بواسطة" : "Powered by"} anmka.com
            </a>
          </div>
        </div>
      </footer>
    </div>
  )
}
