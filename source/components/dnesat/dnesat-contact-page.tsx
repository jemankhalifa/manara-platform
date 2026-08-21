"use client"

import { useState, type FormEvent } from "react"
import { Loader2, Mail, MessageCircle, Phone } from "lucide-react"
import { api } from "@/hooks/use-api"
import {
  DNESAT_COLORS,
  DNESAT_CONTACTS,
  dnesatWhatsAppHref,
} from "@/lib/dnesat"
import { DnesatShell } from "@/components/home/dnesat/dnesat-shell"

export function DnesatContactPage() {
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [message, setMessage] = useState("")
  const [loading, setLoading] = useState(false)
  const [status, setStatus] = useState<"idle" | "ok" | "err">("idle")
  const [error, setError] = useState("")

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setStatus("idle")
    setError("")
    try {
      const subject = phone.trim() ? `Contact form (${phone.trim()})` : "Contact form"
      const res = await api.sendContactMessage({
        name: name.trim(),
        email: email.trim(),
        subject,
        message: message.trim(),
      })
      if (res.success) {
        setStatus("ok")
        setName("")
        setEmail("")
        setPhone("")
        setMessage("")
      } else {
        setStatus("err")
        setError(res.message || "Failed to send message")
      }
    } catch {
      setStatus("err")
      setError("Failed to send message")
    } finally {
      setLoading(false)
    }
  }

  return (
    <DnesatShell>
      <main className="pt-24 pb-16">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-2">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em]" style={{ color: DNESAT_COLORS.accent }}>
              Contact Us
            </p>
            <h1 className="mb-4 text-3xl font-extrabold sm:text-4xl" style={{ color: DNESAT_COLORS.heading }}>
              Get in touch
            </h1>
            <p className="mb-8" style={{ color: DNESAT_COLORS.body }}>
              Reach the DNE SAT ACADEMY team in Egypt or the Saudi Arabia & Gulf region.
            </p>

            <div className="space-y-6 rounded-2xl p-6" style={{ backgroundColor: DNESAT_COLORS.shade }}>
              <div>
                <h2 className="mb-3 font-bold" style={{ color: DNESAT_COLORS.heading }}>Contacts</h2>
                <ul className="space-y-2 text-sm" style={{ color: DNESAT_COLORS.body }}>
                  <li>
                    <a className="inline-flex items-center gap-2 hover:underline" href={dnesatWhatsAppHref(DNESAT_CONTACTS.whatsapp)} target="_blank" rel="noopener noreferrer">
                      <MessageCircle className="h-4 w-4" style={{ color: DNESAT_COLORS.primary }} />
                      WhatsApp: {DNESAT_CONTACTS.whatsapp}
                    </a>
                  </li>
                  <li>
                    <a className="inline-flex items-center gap-2 hover:underline" href={dnesatWhatsAppHref(DNESAT_CONTACTS.whatsappBusiness)} target="_blank" rel="noopener noreferrer">
                      <MessageCircle className="h-4 w-4" style={{ color: DNESAT_COLORS.primary }} />
                      WhatsApp Business: {DNESAT_CONTACTS.whatsappBusiness}
                    </a>
                  </li>
                  <li>
                    <a className="inline-flex items-center gap-2 hover:underline" href={`mailto:${DNESAT_CONTACTS.email}`}>
                      <Mail className="h-4 w-4" style={{ color: DNESAT_COLORS.primary }} />
                      Email: {DNESAT_CONTACTS.email}
                    </a>
                  </li>
                </ul>
              </div>
              <div>
                <h2 className="mb-3 font-bold" style={{ color: DNESAT_COLORS.heading }}>
                  Contact Saudi Arabia & Gulf region
                </h2>
                <ul className="space-y-2 text-sm" style={{ color: DNESAT_COLORS.body }}>
                  <li>
                    <a className="inline-flex items-center gap-2 hover:underline" href={dnesatWhatsAppHref(DNESAT_CONTACTS.gulfWhatsapp)} target="_blank" rel="noopener noreferrer">
                      <MessageCircle className="h-4 w-4" style={{ color: DNESAT_COLORS.primary }} />
                      WhatsApp Business: {DNESAT_CONTACTS.gulfWhatsapp}
                    </a>
                  </li>
                  <li>
                    <a className="inline-flex items-center gap-2 hover:underline" href={`tel:${DNESAT_CONTACTS.gulfPhone}`}>
                      <Phone className="h-4 w-4" style={{ color: DNESAT_COLORS.primary }} />
                      Phone: {DNESAT_CONTACTS.gulfPhone}
                    </a>
                  </li>
                </ul>
              </div>
            </div>
          </div>

          <form onSubmit={onSubmit} className="rounded-2xl border bg-white p-6 shadow-sm" style={{ borderColor: DNESAT_COLORS.border }}>
            <div className="mb-4">
              <label className="mb-1 block text-sm font-medium" style={{ color: DNESAT_COLORS.heading }}>Name</label>
              <input required value={name} onChange={(e) => setName(e.target.value)} className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none focus:ring-2" style={{ borderColor: DNESAT_COLORS.border }} />
            </div>
            <div className="mb-4">
              <label className="mb-1 block text-sm font-medium" style={{ color: DNESAT_COLORS.heading }}>Email</label>
              <input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none focus:ring-2" style={{ borderColor: DNESAT_COLORS.border }} />
            </div>
            <div className="mb-4">
              <label className="mb-1 block text-sm font-medium" style={{ color: DNESAT_COLORS.heading }}>Phone</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none focus:ring-2" style={{ borderColor: DNESAT_COLORS.border }} />
            </div>
            <div className="mb-5">
              <label className="mb-1 block text-sm font-medium" style={{ color: DNESAT_COLORS.heading }}>Message</label>
              <textarea required rows={5} value={message} onChange={(e) => setMessage(e.target.value)} className="w-full rounded-xl border px-3 py-2.5 text-sm outline-none focus:ring-2" style={{ borderColor: DNESAT_COLORS.border }} />
            </div>
            {status === "ok" && (
              <p className="mb-3 text-sm font-medium text-emerald-600">Message sent successfully.</p>
            )}
            {status === "err" && (
              <p className="mb-3 text-sm font-medium" style={{ color: DNESAT_COLORS.accent }}>{error}</p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-full py-3 text-sm font-bold text-white transition-transform hover:scale-[1.02] disabled:opacity-60"
              style={{ backgroundColor: DNESAT_COLORS.accent }}
            >
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              Send message
            </button>
          </form>
        </div>
      </main>
    </DnesatShell>
  )
}
