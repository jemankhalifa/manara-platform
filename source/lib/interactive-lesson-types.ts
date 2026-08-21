import { z } from "zod"

export const MANARA_INTERACTIVE_LESSON_TYPES = [
  "INTERACTIVE_FLOW",
  "FLASHCARDS",
  "INTERACTIVE_IMAGE",
] as const

export type ManaraInteractiveLessonType = (typeof MANARA_INTERACTIVE_LESSON_TYPES)[number]

export function isInteractiveLessonType(type: string): type is ManaraInteractiveLessonType {
  return (MANARA_INTERACTIVE_LESSON_TYPES as readonly string[]).includes(type)
}

/** @deprecated Use isInteractiveLessonType */
export const isManaraInteractiveLessonType = isInteractiveLessonType

const flowChoiceSchema = z.object({
  id: z.string(),
  label: z.string(),
  labelAr: z.string().optional(),
  nextNodeId: z.string(),
})

const flowStepSchema = z.object({
  id: z.string(),
  title: z.string().optional(),
  titleAr: z.string().optional(),
  body: z.string().optional(),
  bodyAr: z.string().optional(),
  mediaUrl: z.string().optional(),
  choices: z.array(flowChoiceSchema).optional(),
})

export const interactiveFlowContentSchema = z.object({
  mode: z.enum(["linear", "branching"]),
  startNodeId: z.string().optional(),
  steps: z.array(flowStepSchema).min(1),
})

export type InteractiveFlowContent = z.infer<typeof interactiveFlowContentSchema>
export type FlowStep = z.infer<typeof flowStepSchema>

const flashcardSchema = z.object({
  id: z.string(),
  front: z.string(),
  frontAr: z.string().optional(),
  back: z.string(),
  backAr: z.string().optional(),
  imageUrl: z.string().optional(),
})

export const flashcardsContentSchema = z.object({
  mode: z.enum(["flip", "spaced_repetition"]),
  settings: z
    .object({
      shuffle: z.boolean().optional(),
      allowMarkKnown: z.boolean().optional(),
      newCardsPerDay: z.number().optional(),
      reviewIntervals: z.array(z.number()).optional(),
    })
    .optional(),
  cards: z.array(flashcardSchema).min(1),
})

export type FlashcardsContent = z.infer<typeof flashcardsContentSchema>
export type FlashcardItem = z.infer<typeof flashcardSchema>

const hotspotSchema = z.object({
  id: z.string(),
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  width: z.number().min(0).max(100).optional(),
  height: z.number().min(0).max(100).optional(),
  title: z.string(),
  titleAr: z.string().optional(),
  content: z.string(),
  contentAr: z.string().optional(),
  required: z.boolean().optional(),
})

export const interactiveImageContentSchema = z.object({
  imageUrl: z.string().min(1),
  alt: z.string().optional(),
  altAr: z.string().optional(),
  hotspots: z.array(hotspotSchema),
})

export type InteractiveImageContent = z.infer<typeof interactiveImageContentSchema>
export type ImageHotspot = z.infer<typeof hotspotSchema>

/** Per-card spaced repetition state stored in LessonProgress.progressData */
export interface FlashcardProgressCardState {
  interval: number
  ease: number
  nextReviewAt: string
  repetitions: number
  lastReviewedAt?: string
}

export interface FlashcardProgressData {
  type: "flashcards"
  mode: "flip" | "spaced_repetition"
  viewedCardIds?: string[]
  openedHotspotIds?: string[]
  cards?: Record<string, FlashcardProgressCardState>
  flowVisitedNodeIds?: string[]
  currentNodeId?: string
}

export function parseInteractiveFlowContent(raw: string | null | undefined): InteractiveFlowContent | null {
  if (!raw?.trim()) return null
  try {
    const parsed = interactiveFlowContentSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

export function parseFlashcardsContent(raw: string | null | undefined): FlashcardsContent | null {
  if (!raw?.trim()) return null
  try {
    const parsed = flashcardsContentSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

export function parseInteractiveImageContent(raw: string | null | undefined): InteractiveImageContent | null {
  if (!raw?.trim()) return null
  try {
    const parsed = interactiveImageContentSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : null
  } catch {
    return null
  }
}

export function parseFlashcardProgressData(raw: string | null | undefined): FlashcardProgressData | null {
  if (!raw?.trim()) return null
  try {
    const data = JSON.parse(raw) as FlashcardProgressData
    if (data && typeof data === "object" && data.type === "flashcards") return data
    return null
  } catch {
    return null
  }
}

export function defaultFlowContent(): InteractiveFlowContent {
  return {
    mode: "linear",
    steps: [
      {
        id: "step-1",
        title: "Step 1",
        titleAr: "الخطوة 1",
        body: "",
        bodyAr: "",
      },
    ],
  }
}

export function defaultFlashcardsContent(): FlashcardsContent {
  return {
    mode: "flip",
    settings: { shuffle: false, allowMarkKnown: true },
    cards: [
      {
        id: "card-1",
        front: "Front",
        frontAr: "الوجه",
        back: "Back",
        backAr: "الظهر",
      },
    ],
  }
}

export function defaultInteractiveImageContent(): InteractiveImageContent {
  return {
    imageUrl: "",
    hotspots: [],
  }
}
