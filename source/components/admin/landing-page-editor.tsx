"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { useEditor, EditorContent, type Editor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import Image from "@tiptap/extension-image"
import Link from "@tiptap/extension-link"
import Youtube from "@tiptap/extension-youtube"
import {
  Bold,
  Italic,
  List,
  ListOrdered,
  Link2,
  ImageIcon,
  Video,
  Loader2,
  Undo2,
  Redo2,
  Pilcrow,
} from "lucide-react"
import { api } from "@/lib/api"
import { cn } from "@/lib/utils"

type LandingPageEditorProps = {
  value: string
  onChange: (html: string) => void
  dir?: "ltr" | "rtl"
  placeholder?: string
  className?: string
}

function ToolbarButton({
  onClick,
  active,
  disabled,
  title,
  children,
}: {
  onClick: () => void
  active?: boolean
  disabled?: boolean
  title: string
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      title={title}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "inline-flex h-8 w-8 items-center justify-center rounded-lg border text-[#334155] transition-colors",
        active ? "border-primary bg-primary/10 text-primary" : "border-[#E2E8F0] hover:bg-[#F8FAFC]",
        disabled && "opacity-50 cursor-not-allowed"
      )}
    >
      {children}
    </button>
  )
}

const EDITOR_CONTENT_CLASS =
  "landing-page-editor-content min-h-[200px] px-3 py-2.5 text-base outline-none max-w-none focus:outline-none " +
  "[&_p]:my-2 [&_p]:leading-relaxed " +
  "[&_h1]:text-3xl [&_h1]:font-bold [&_h1]:leading-tight [&_h1]:mt-4 [&_h1]:mb-2 " +
  "[&_h2]:text-2xl [&_h2]:font-bold [&_h2]:leading-snug [&_h2]:mt-4 [&_h2]:mb-2 " +
  "[&_h3]:text-xl [&_h3]:font-semibold [&_h3]:leading-snug [&_h3]:mt-3 [&_h3]:mb-2 " +
  "[&_h4]:text-lg [&_h4]:font-semibold [&_h4]:leading-snug [&_h4]:mt-3 [&_h4]:mb-1 " +
  "[&_ul]:list-disc [&_ul]:ps-6 [&_ol]:list-decimal [&_ol]:ps-6 [&_li]:my-1 " +
  "[&_img]:max-w-full [&_img]:rounded-lg [&_iframe]:rounded-lg [&_a]:text-primary [&_a]:underline"

function HeadingToolbarButton({
  level,
  label,
  editor,
}: {
  level: 1 | 2 | 3 | 4
  label: string
  editor: Editor
}) {
  return (
    <button
      type="button"
      title={`Heading ${level}`}
      onClick={() => editor.chain().focus().toggleHeading({ level }).run()}
      className={cn(
        "inline-flex h-8 min-w-[2rem] items-center justify-center rounded-lg border px-1.5 text-[11px] font-bold transition-colors",
        editor.isActive("heading", { level })
          ? "border-primary bg-primary/10 text-primary"
          : "border-[#E2E8F0] text-[#334155] hover:bg-[#F8FAFC]"
      )}
    >
      {label}
    </button>
  )
}

export function LandingPageEditor({
  value,
  onChange,
  dir = "ltr",
  placeholder,
  className,
}: LandingPageEditorProps) {
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const syncingRef = useRef(false)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [1, 2, 3, 4] },
      }),
      Link.configure({ openOnClick: false, HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" } }),
      Image.configure({ inline: false, allowBase64: false }),
      Youtube.configure({ width: 640, height: 360, nocookie: true }),
    ],
    content: value || "",
    editorProps: {
      attributes: {
        class: EDITOR_CONTENT_CLASS,
        dir,
        "data-placeholder": placeholder || "",
      },
    },
    onUpdate: ({ editor: ed }) => {
      if (syncingRef.current) return
      onChange(ed.getHTML())
    },
  })

  useEffect(() => {
    if (!editor) return
    const current = editor.getHTML()
    const next = value || "<p></p>"
    if (current !== next && value !== current) {
      syncingRef.current = true
      editor.commands.setContent(next, { emitUpdate: false })
      syncingRef.current = false
    }
  }, [editor, value])

  const uploadFile = useCallback(
    async (file: File) => {
      setUploading(true)
      try {
        const formData = new FormData()
        formData.append("file", file)
        const res = await api.uploadAdminFile(formData)
        const url = (res as { data?: { url?: string } })?.data?.url || ""
        if (res?.success && url && editor) {
          if (file.type.startsWith("video/")) {
            editor.chain().focus().insertContent(`<video src="${url}" controls class="max-w-full rounded-xl"></video>`).run()
          } else {
            editor.chain().focus().setImage({ src: url }).run()
          }
        }
      } finally {
        setUploading(false)
        if (fileInputRef.current) fileInputRef.current.value = ""
      }
    },
    [editor]
  )

  const addLink = () => {
    if (!editor) return
    const prev = editor.getAttributes("link").href as string | undefined
    const url = window.prompt("URL", prev || "https://")
    if (url === null) return
    if (!url.trim()) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run()
      return
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run()
  }

  const addYoutube = () => {
    if (!editor) return
    const url = window.prompt("YouTube URL")
    if (!url?.trim()) return
    editor.chain().focus().setYoutubeVideo({ src: url.trim() }).run()
  }

  if (!editor) {
    return (
      <div className={cn("rounded-xl border border-[#E2E8F0] bg-[#F8FAFC] p-4 text-sm text-[#64748B]", className)}>
        Loading editor...
      </div>
    )
  }

  return (
    <div className={cn("rounded-xl border border-[#E2E8F0]/60 overflow-hidden bg-white", className)}>
      <div className="flex flex-wrap items-center gap-1 border-b border-[#E2E8F0]/60 bg-[#F8FAFC] p-2">
        <ToolbarButton title="Bold" active={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}>
          <Bold className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton title="Italic" active={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}>
          <Italic className="h-4 w-4" />
        </ToolbarButton>
        <span className="mx-0.5 h-6 w-px bg-[#E2E8F0]" aria-hidden />
        <ToolbarButton
          title="Normal paragraph"
          active={editor.isActive("paragraph")}
          onClick={() => editor.chain().focus().setParagraph().run()}
        >
          <Pilcrow className="h-4 w-4" />
        </ToolbarButton>
        <HeadingToolbarButton level={1} label="H1" editor={editor} />
        <HeadingToolbarButton level={2} label="H2" editor={editor} />
        <HeadingToolbarButton level={3} label="H3" editor={editor} />
        <HeadingToolbarButton level={4} label="H4" editor={editor} />
        <span className="mx-0.5 h-6 w-px bg-[#E2E8F0]" aria-hidden />
        <ToolbarButton title="Bullet list" active={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}>
          <List className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton title="Numbered list" active={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}>
          <ListOrdered className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton title="Link" active={editor.isActive("link")} onClick={addLink}>
          <Link2 className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton title="Image / video upload" disabled={uploading} onClick={() => fileInputRef.current?.click()}>
          {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ImageIcon className="h-4 w-4" />}
        </ToolbarButton>
        <ToolbarButton title="YouTube embed" onClick={addYoutube}>
          <Video className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton title="Undo" onClick={() => editor.chain().focus().undo().run()}>
          <Undo2 className="h-4 w-4" />
        </ToolbarButton>
        <ToolbarButton title="Redo" onClick={() => editor.chain().focus().redo().run()}>
          <Redo2 className="h-4 w-4" />
        </ToolbarButton>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*,video/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) uploadFile(file)
          }}
        />
      </div>
      <div className="[&_.ProseMirror]:min-h-[200px] [&_.ProseMirror]:outline-none">
        <EditorContent editor={editor} />
      </div>
    </div>
  )
}
