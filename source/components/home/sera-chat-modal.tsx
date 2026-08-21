"use client"

import { useState } from "react"
import { Bot, Loader2, Send } from "lucide-react"
import { api } from "@/lib/api"
import { useStore } from "@/lib/store"
import { useI18n } from "@/lib/i18n"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

type ChatMessage = {
  role: "user" | "assistant"
  content: string
}

interface SeraChatModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  variant?: "sera" | "goals-targets"
}

export default function SeraChatModal({ open, onOpenChange, variant = "sera" }: SeraChatModalProps) {
  const { showToast } = useStore()
  const { locale } = useI18n()
  const isAr = locale === "ar"
  const isGt = variant === "goals-targets"
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [input, setInput] = useState("")
  const [sending, setSending] = useState(false)

  const title = isGt
    ? (isAr ? "مساعد Goals Targets" : "Goals Targets Assistant")
    : "DR Sera Chat"
  const description = isGt
    ? (isAr
        ? "اسأل بالعربية أو الإنجليزية عن التداول والتوصيات والأسواق."
        : "Ask in Arabic or English about trading, recommendations, and markets.")
    : "Tenant AI assistant for IVF case guidance."
  const emptyHint = isGt
    ? (isAr
        ? "اسأل عن مفاهيم البورصة، قراءة التوصيات، أو إدارة المخاطر."
        : "Ask about market concepts, reading recommendations, or risk management.")
    : "Ask DR Sera about case analysis, protocol optimization, or any IVF learning question."
  const accent = isGt ? "#102D44" : "#8a7b1f"

  const sendMessage = async () => {
    const text = input.trim()
    if (!text || sending) return
    setSending(true)
    setInput("")
    const nextMessages = [...messages, { role: "user" as const, content: text }]
    setMessages(nextMessages)
    try {
      const res = await api.sendSeraChatMessage(text, nextMessages)
      if (res.success && res.data?.reply) {
        setMessages((prev) => [...prev, { role: "assistant", content: res.data?.reply || "" }])
      } else {
        showToast(res.message || (isAr ? "تعذر الحصول على رد" : "Failed to get AI response"), "error")
      }
    } catch {
      showToast(isAr ? "تعذر الحصول على رد" : "Failed to get AI response", "error")
    } finally {
      setSending(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-6 pb-3">
          <DialogTitle className="flex items-center gap-2">
            <Bot className="h-5 w-5" style={{ color: accent }} />
            {title}
          </DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>

        <div className="px-6 pb-4 space-y-4">
          <div className="h-[360px] overflow-y-auto rounded-xl border border-[#E2E8F0]/70 bg-[#FAFAFA] p-4 space-y-3">
            {messages.length === 0 ? (
              <p className="text-sm text-[#64748B]">{emptyHint}</p>
            ) : (
              messages.map((msg, idx) => (
                <div
                  key={`${msg.role}-${idx}`}
                  className={`max-w-[85%] rounded-xl px-3 py-2 text-sm leading-6 ${
                    msg.role === "user"
                      ? "ms-auto text-white"
                      : "bg-white border border-[#E2E8F0] text-[#0F172A]"
                  }`}
                  style={msg.role === "user" ? { backgroundColor: accent } : undefined}
                >
                  {msg.content}
                </div>
              ))
            )}
          </div>

          <div className="flex items-center gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={isAr ? "اكتب سؤالك..." : "Type your question..."}
              rows={2}
              className="flex-1 resize-none rounded-xl border border-[#E2E8F0]/70 px-3 py-2 text-sm outline-none focus:border-[#102D44]"
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault()
                  void sendMessage()
                }
              }}
            />
            <button
              type="button"
              onClick={sendMessage}
              disabled={sending || !input.trim()}
              className="inline-flex h-11 items-center justify-center rounded-xl px-4 text-sm font-semibold text-white transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              style={{ backgroundColor: accent }}
            >
              {sending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
