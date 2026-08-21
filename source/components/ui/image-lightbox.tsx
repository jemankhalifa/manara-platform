"use client"

import Image from "next/image"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { cn } from "@/lib/utils"

type ImageLightboxProps = {
  src: string | null
  open: boolean
  onOpenChange: (open: boolean) => void
  alt?: string
  className?: string
}

/** Full-screen image preview. Click outside or X to close. */
export function ImageLightbox({ src, open, onOpenChange, alt = "", className }: ImageLightboxProps) {
  if (!src) return null
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "max-w-[min(96vw,960px)] border-none bg-transparent p-0 shadow-none",
          "[&>button]:right-2 [&>button]:top-2 [&>button]:rounded-full [&>button]:bg-black/60 [&>button]:p-2 [&>button]:text-white [&>button]:opacity-100",
          className,
        )}
      >
        <DialogTitle className="sr-only">{alt || "Image preview"}</DialogTitle>
        <div className="relative mx-auto max-h-[90vh] w-full overflow-hidden rounded-xl bg-black/40">
          <Image
            src={src}
            alt={alt}
            width={1200}
            height={900}
            className="mx-auto h-auto max-h-[90vh] w-full object-contain"
            unoptimized
          />
        </div>
      </DialogContent>
    </Dialog>
  )
}
