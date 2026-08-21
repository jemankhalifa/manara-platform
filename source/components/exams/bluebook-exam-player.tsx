"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Image from "next/image"
import {
  Highlighter,
  Calculator,
  BookOpen,
  Flag,
  ChevronLeft,
  ChevronRight,
  Check,
  X,
  Eye,
  EyeOff,
  ZoomIn,
  LogOut,
  Wrench,
  Lock,
} from "lucide-react"
import { cn, resolveImageUrl, toSameOriginUploadSrc } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog"
import { DesmosCalculatorPanel } from "@/components/mathapex/desmos-calculator-modal"
import { MathAnswerInput } from "@/components/exams/math-keyboard/math-answer-input"
import { EXAM_REFERENCE_SHEET_URL } from "@/lib/exam-reference-sheet"
import type { ExamFinishPayload, ExamPlayerSettings, ExamQuestion, ExamServerGradingResult } from "@/components/exams/exam-player-types"
import { ExamAnswerReview } from "@/components/exams/exam-answer-review"
import { gradeTextAnswer } from "@/lib/normalize-short-answer"
import {
  applyQuizAttemptResult,
  canStartQuizAttempt,
  normalizeQuizAttemptSettings,
  type QuizAttemptProgress,
} from "@/lib/quiz-attempt-policy"
import {
  canStartComprehensiveExamAttempt,
  type ComprehensiveExamAttemptSettings,
} from "@/lib/comprehensive-exam-attempt-policy"
import {
  applyQuestionRandomization,
  orderQuestionsByIds,
} from "@/lib/shuffle-exam-questions"
import {
  readMathApexTestProgress,
  recordMathApexTestAttempt,
} from "@/lib/mathapex-test-attempt-storage"
import { isMathapexTenantHost } from "@/lib/mathapex"
import { MathContentDisplay } from "@/components/exams/math-content-display"
import {
  allModulesCompleted,
  buildExamModulePlan,
  findModuleInPlan,
  isModuleUnlocked,
  type ExamModulePlan,
} from "@/lib/exam-module-structure"

function mediaSrc(url?: string | null): string {
  const raw = String(url || "").trim()
  if (!raw) return ""
  return toSameOriginUploadSrc(resolveImageUrl(raw, "")) || resolveImageUrl(raw, "") || raw
}

function questionText(q: ExamQuestion, isAr: boolean): string {
  if (isAr) return (q.questionAr || q.question || q.questionEn || "").trim()
  return (q.questionEn || q.question || q.questionAr || "").trim()
}

function isPlaceholderText(text: string): boolean {
  const t = text.trim().toLowerCase()
  return !t || t === "question" || t === "[صورة]" || t === "[image]"
}

function optionLabel(opt: ExamQuestion["options"][number], isAr: boolean, fallback: string): string {
  if (isAr) return (opt.textAr || opt.text || opt.textEn || fallback).trim() || fallback
  return (opt.textEn || opt.text || opt.textAr || fallback).trim() || fallback
}

const LETTERS = ["A", "B", "C", "D", "E", "F"]

const DEFAULT_TRUE_FALSE_OPTIONS: ExamQuestion["options"] = [
  { id: "true", text: "True", textAr: "صح", textEn: "True", isCorrect: true },
  { id: "false", text: "False", textAr: "خطأ", textEn: "False", isCorrect: false },
]

function choiceOptionsForQuestion(q: ExamQuestion): ExamQuestion["options"] {
  const type = String(q.type || "")
  if (type !== "true_false") return q.options
  if (q.options.length >= 2) return q.options
  const marked = q.options.find((o) => o.isCorrect)
  const correctId = String(marked?.id || "true").toLowerCase()
  return DEFAULT_TRUE_FALSE_OPTIONS.map((o) => ({
    ...o,
    isCorrect: o.id === correctId,
  }))
}

type BbExamSession = {
  started?: boolean
  currentIndex?: number
  answers?: Record<string, string>
  flagged?: string[]
  finished?: boolean
  score?: number
  startedAt?: number
  questionOrder?: string[]
  activeModuleKey?: string
  completedModules?: string[]
  moduleStartedAt?: number
}

function sessionStorageKey(examKey: string) {
  return `bb-exam:${examKey}`
}

function readExamSession(examKey: string): BbExamSession | null {
  if (typeof window === "undefined") return null
  try {
    const raw = sessionStorage.getItem(sessionStorageKey(examKey))
    if (!raw) return null
    return JSON.parse(raw) as BbExamSession
  } catch {
    return null
  }
}

function writeExamSession(examKey: string, data: BbExamSession) {
  if (typeof window === "undefined") return
  try {
    sessionStorage.setItem(sessionStorageKey(examKey), JSON.stringify(data))
  } catch {
    // ignore
  }
}

function clearExamSession(examKey: string) {
  if (typeof window === "undefined") return
  try {
    sessionStorage.removeItem(sessionStorageKey(examKey))
  } catch {
    // ignore
  }
}

function remainingSeconds(timeLimitSec: number, startedAt?: number) {
  if (!timeLimitSec || !startedAt) return timeLimitSec
  const elapsed = Math.floor((Date.now() - startedAt) / 1000)
  return Math.max(0, timeLimitSec - elapsed)
}

type Props = {
  questions: ExamQuestion[]
  settings?: ExamPlayerSettings
  locale?: "ar" | "en"
  dir?: "ltr" | "rtl"
  examKey?: string
  onFinish?: (payload: ExamFinishPayload) => void | Promise<ExamServerGradingResult | void>
  onSubmitAnswer?: (questionId: string, answer: string) => void
  onBack?: () => void
  /** When true, show intro screen before starting (timed exams) */
  showIntro?: boolean
  requireLoginNote?: boolean
  /** When false, hide correct answers in post-exam review (explanations still shown). Default true. */
  showCorrectAnswer?: boolean
  /** When set, enforce max attempts / retake-until-pass using browser localStorage. */
  attemptTestId?: string
  /** Show retake on the finished screen (comprehensive exams, etc.). */
  allowRetake?: boolean
  onRetake?: () => void
  /** When set, finished-screen retake uses comprehensive exam policy. */
  comprehensiveRetakePolicy?: ComprehensiveExamAttemptSettings | null
  attemptsAfterFinish?: { attempts: number; passed: boolean } | null
  /** Optional student display name on the finished screen. */
  studentName?: string
  /** Block next/finish until the current question has an answer. Default true. */
  requireAnswerToProceed?: boolean
  /** When true with requireAnswerToProceed, every question must be answered before finish. Default true. */
  requireAllAnsweredToFinish?: boolean
  /** Enable SAT-style section/module landing when questions use EST/ACT categories. */
  multiModuleMode?: boolean
}

export function BluebookExamPlayer({
  questions,
  settings,
  locale = "ar",
  dir = "rtl",
  examKey = "exam",
  onFinish,
  onSubmitAnswer,
  onBack,
  showIntro = false,
  showCorrectAnswer = true,
  attemptTestId,
  allowRetake = false,
  onRetake,
  comprehensiveRetakePolicy,
  attemptsAfterFinish,
  studentName,
  requireAnswerToProceed = true,
  requireAllAnsweredToFinish = true,
  multiModuleMode = false,
}: Props) {
  const isAr = locale === "ar"
  const isRTL = dir === "rtl"
  const [hideMathKeyboard, setHideMathKeyboard] = useState(false)
  const PrevIcon = isRTL ? ChevronRight : ChevronLeft
  const NextIcon = isRTL ? ChevronLeft : ChevronRight

  useEffect(() => {
    if (typeof window !== "undefined") {
      setHideMathKeyboard(isMathapexTenantHost(window.location.hostname))
    }
  }, [])

  const attemptSettings = useMemo(
    () => normalizeQuizAttemptSettings(settings),
    [settings],
  )
  const [attemptProgress, setAttemptProgress] = useState<QuizAttemptProgress | null>(null)
  /** Local progress for lesson quizzes (no MathApex attemptTestId). */
  const [localAttemptProgress, setLocalAttemptProgress] = useState<QuizAttemptProgress | null>(null)

  useEffect(() => {
    if (!attemptTestId) {
      setAttemptProgress(null)
      return
    }
    setAttemptProgress(readMathApexTestProgress(attemptTestId))
  }, [attemptTestId])

  useEffect(() => {
    if (attemptsAfterFinish) {
      setLocalAttemptProgress({
        attempts: Math.max(0, Number(attemptsAfterFinish.attempts) || 0),
        bestScore: 0,
        lastScore: 0,
        passed: Boolean(attemptsAfterFinish.passed),
      })
    }
  }, [attemptsAfterFinish])

  const attemptGate = useMemo(() => {
    if (!attemptTestId) return { allowed: true, reason: "ok" as const }
    return canStartQuizAttempt(attemptSettings, attemptProgress)
  }, [attemptTestId, attemptSettings, attemptProgress])

  const timeLimitSec =
    settings?.timeLimitEnabled && settings.timeLimit && settings.timeLimit > 0
      ? Math.floor(settings.timeLimit * 60)
      : 0

  const examStartedAtRef = useRef<number | null>(null)
  const questionTimingsRef = useRef<Record<string, number>>({})
  const questionEnteredAtRef = useRef<number | null>(null)
  const lastQuestionIdRef = useRef<string | null>(null)
  const [sessionReady, setSessionReady] = useState(false)
  const [started, setStarted] = useState(!showIntro)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [flagged, setFlagged] = useState<Set<string>>(new Set())
  const [navOpen, setNavOpen] = useState(false)
  const [toolsOpen, setToolsOpen] = useState(false)
  const [highlightOn, setHighlightOn] = useState(false)
  const [referenceOpen, setReferenceOpen] = useState(false)
  const [desmosOpen, setDesmosOpen] = useState(false)
  const [timerVisible, setTimerVisible] = useState(true)
  const [lightboxSrc, setLightboxSrc] = useState<string | null>(null)
  const [finished, setFinished] = useState(false)
  const [submittingResults, setSubmittingResults] = useState(false)
  const [serverGrading, setServerGrading] = useState<ExamServerGradingResult | null>(null)
  const [showAnswerReview, setShowAnswerReview] = useState(false)
  const [score, setScore] = useState(0)
  const [secondsLeft, setSecondsLeft] = useState(timeLimitSec)
  const finishLock = useRef(false)
  const questionBodyRef = useRef<HTMLDivElement>(null)
  const [displayQuestions, setDisplayQuestions] = useState<ExamQuestion[]>(questions)
  const modulePlan = useMemo<ExamModulePlan | null>(() => {
    if (!multiModuleMode) return null
    return buildExamModulePlan(questions)
  }, [questions, multiModuleMode])
  const multiModuleEnabled = modulePlan !== null
  const [activeModuleKey, setActiveModuleKey] = useState<string | null>(null)
  const [completedModules, setCompletedModules] = useState<Set<string>>(new Set())
  const moduleStartedAtRef = useRef<number | null>(null)

  const flushQuestionTiming = useCallback(() => {
    const qid = lastQuestionIdRef.current
    if (!qid || questionEnteredAtRef.current == null) return
    const elapsed = Math.max(0, Math.round((Date.now() - questionEnteredAtRef.current) / 1000))
    questionTimingsRef.current[qid] = (questionTimingsRef.current[qid] || 0) + elapsed
    questionEnteredAtRef.current = null
  }, [])

  const orderModuleQuestions = useCallback(
    (moduleQuestions: ExamQuestion[], savedOrder?: string[]) => {
      if (savedOrder?.length) {
        return orderQuestionsByIds(moduleQuestions, savedOrder)
      }
      if (settings?.randomizeQuestions || settings?.randomizeOptions) {
        return applyQuestionRandomization(moduleQuestions, {
          randomizeQuestions: settings?.randomizeQuestions,
          randomizeOptions: settings?.randomizeOptions,
        })
      }
      return moduleQuestions
    },
    [settings?.randomizeQuestions, settings?.randomizeOptions],
  )

  const moduleTimeLimitSec = useMemo(() => {
    if (!timeLimitSec || !modulePlan) return timeLimitSec
    const count = Math.max(1, modulePlan.totalModules)
    return Math.max(60, Math.floor(timeLimitSec / count))
  }, [timeLimitSec, modulePlan])

  const inActiveModule = multiModuleEnabled && activeModuleKey !== null && started && !finished
  const onModuleStructure = multiModuleEnabled && !activeModuleKey && !finished

  useEffect(() => {
    const saved = readExamSession(examKey)
    let ordered = questions
    if (!multiModuleEnabled) {
      if (saved?.questionOrder?.length) {
        ordered = orderQuestionsByIds(questions, saved.questionOrder)
      } else if (settings?.randomizeQuestions || settings?.randomizeOptions) {
        ordered = applyQuestionRandomization(questions, {
          randomizeQuestions: settings?.randomizeQuestions,
          randomizeOptions: settings?.randomizeOptions,
        })
      }
      setDisplayQuestions(ordered)
    } else {
      setDisplayQuestions([])
    }

    if (saved) {
      if (saved.completedModules?.length) {
        setCompletedModules(new Set(saved.completedModules))
      }
      if (saved.activeModuleKey) {
        setActiveModuleKey(saved.activeModuleKey)
        const mod = modulePlan
          ? modulePlan.sections
              .flatMap((s) => s.modules)
              .find((m) => m.key === saved.activeModuleKey)
          : null
        if (mod) {
          setDisplayQuestions(orderModuleQuestions(mod.questions, saved.questionOrder))
        }
      }
      if (saved.started) setStarted(true)
      else if (!showIntro && !multiModuleEnabled) setStarted(true)
      if (typeof saved.currentIndex === "number" && !multiModuleEnabled) {
        const clamped = Math.min(Math.max(0, saved.currentIndex), Math.max(0, ordered.length - 1))
        setCurrentIndex(clamped)
      } else if (typeof saved.currentIndex === "number" && saved.activeModuleKey) {
        setCurrentIndex(Math.max(0, saved.currentIndex))
      }
      if (saved.answers) setAnswers(saved.answers)
      if (saved.flagged?.length) setFlagged(new Set(saved.flagged))
      if (saved.finished) {
        setFinished(true)
        finishLock.current = true
      }
      if (typeof saved.score === "number") setScore(saved.score)
      if (saved.moduleStartedAt) {
        moduleStartedAtRef.current = saved.moduleStartedAt
        if (moduleTimeLimitSec && saved.activeModuleKey) {
          setSecondsLeft(remainingSeconds(moduleTimeLimitSec, saved.moduleStartedAt))
        }
      } else if (saved.startedAt) {
        examStartedAtRef.current = saved.startedAt
        if (timeLimitSec && !multiModuleEnabled) {
          setSecondsLeft(remainingSeconds(timeLimitSec, saved.startedAt))
        }
      }
    }
    if (!examStartedAtRef.current && (!showIntro || saved?.started) && !multiModuleEnabled) {
      examStartedAtRef.current = Date.now()
    }
    setSessionReady(true)
  }, [
    examKey,
    showIntro,
    timeLimitSec,
    questions,
    settings?.randomizeQuestions,
    settings?.randomizeOptions,
    multiModuleEnabled,
    modulePlan,
    orderModuleQuestions,
    moduleTimeLimitSec,
  ])

  useEffect(() => {
    if (!started || finished || !sessionReady) return
    const qid = displayQuestions[currentIndex]?.id
    if (!qid) return
    const now = Date.now()
    if (lastQuestionIdRef.current && questionEnteredAtRef.current != null && lastQuestionIdRef.current !== qid) {
      const prev = lastQuestionIdRef.current
      const elapsed = Math.max(0, Math.round((now - questionEnteredAtRef.current) / 1000))
      questionTimingsRef.current[prev] = (questionTimingsRef.current[prev] || 0) + elapsed
    }
    if (lastQuestionIdRef.current !== qid || questionEnteredAtRef.current == null) {
      lastQuestionIdRef.current = qid
      questionEnteredAtRef.current = now
    }
  }, [started, finished, sessionReady, currentIndex, displayQuestions])

  const handleBack = useCallback(() => {
    clearExamSession(examKey)
    onBack?.()
  }, [examKey, onBack])

  const startModule = useCallback(
    (moduleKey: string) => {
      if (!modulePlan) return
      const mod = modulePlan.sections
        .flatMap((s) => s.modules)
        .find((m) => m.key === moduleKey)
      if (!mod) return

      const now = Date.now()
      const ordered = orderModuleQuestions(mod.questions)
      moduleStartedAtRef.current = now
      lastQuestionIdRef.current = null
      questionEnteredAtRef.current = null
      setActiveModuleKey(moduleKey)
      setDisplayQuestions(ordered)
      setCurrentIndex(0)
      setStarted(true)
      if (moduleTimeLimitSec) setSecondsLeft(moduleTimeLimitSec)
      writeExamSession(examKey, {
        started: true,
        activeModuleKey: moduleKey,
        completedModules: [...completedModules],
        questionOrder: ordered.map((q) => q.id),
        moduleStartedAt: now,
        currentIndex: 0,
        answers,
        flagged: [...flagged],
      })
    },
    [
      modulePlan,
      orderModuleQuestions,
      moduleTimeLimitSec,
      examKey,
      completedModules,
      answers,
      flagged,
    ],
  )

  const startExam = useCallback(() => {
    const now = Date.now()
    examStartedAtRef.current = now
    questionTimingsRef.current = {}
    lastQuestionIdRef.current = null
    questionEnteredAtRef.current = null
    if (timeLimitSec) setSecondsLeft(timeLimitSec)
    setStarted(true)
    writeExamSession(examKey, {
      started: true,
      questionOrder: displayQuestions.map((q) => q.id),
      startedAt: now,
    })
  }, [timeLimitSec, examKey, displayQuestions])

  const title = isAr
    ? settings?.titleAr || settings?.title || (isAr ? "الاختبار" : "Exam")
    : settings?.title || settings?.titleAr || "Exam"

  const current = displayQuestions[currentIndex] ?? displayQuestions[0]
  const total = displayQuestions.length

  useEffect(() => {
    if (currentIndex >= displayQuestions.length && displayQuestions.length > 0) {
      setCurrentIndex(displayQuestions.length - 1)
    }
  }, [currentIndex, displayQuestions.length])

  useEffect(() => {
    if (!sessionReady) return
    writeExamSession(examKey, {
      started,
      currentIndex,
      answers,
      flagged: [...flagged],
      finished,
      score,
      startedAt: examStartedAtRef.current ?? undefined,
      questionOrder: displayQuestions.map((q) => q.id),
      activeModuleKey: activeModuleKey ?? undefined,
      completedModules: [...completedModules],
      moduleStartedAt: moduleStartedAtRef.current ?? undefined,
    })
  }, [
    sessionReady,
    examKey,
    started,
    currentIndex,
    answers,
    flagged,
    finished,
    score,
    displayQuestions,
    activeModuleKey,
    completedModules,
  ])

  const finishExam = useCallback(async () => {
    if (finishLock.current) return
    const gradeQuestions = multiModuleEnabled ? questions : displayQuestions
    if (requireAnswerToProceed && requireAllAnsweredToFinish) {
      const missing = gradeQuestions.filter((q) => !answers[q.id]?.trim())
      if (missing.length > 0) return
    }
    finishLock.current = true
    let correct = 0
    for (const q of gradeQuestions) {
      const ans = answers[q.id]
      if (!ans) continue
      if (q.type === "short_answer" || q.type === "multiple_short_answer") {
        if (
          gradeTextAnswer(
            q.type,
            ans,
            q.options,
            q.correctAnswerText,
          )
        ) {
          correct++
        }
      } else {
        const opt = choiceOptionsForQuestion(q).find((o) => o.id === ans)
        if (opt?.isCorrect) correct++
      }
    }
    flushQuestionTiming()
    if (!examStartedAtRef.current) {
      const timingsSum = Object.values(questionTimingsRef.current).reduce((sum, v) => {
        const n = Number(v)
        return sum + (Number.isFinite(n) && n > 0 ? n : 0)
      }, 0)
      examStartedAtRef.current = timingsSum > 0 ? Date.now() - Math.round(timingsSum) * 1000 : Date.now()
    }
    const payload: ExamFinishPayload = {
      score: correct,
      total: gradeQuestions.length,
      answers,
      flaggedIds: [...flagged],
      startedAt: examStartedAtRef.current ?? null,
      questionTimings: { ...questionTimingsRef.current },
    }

    setSubmittingResults(true)
    let finalCorrect = correct
    let grading: ExamServerGradingResult | null = null
    try {
      if (onFinish) {
        const serverResult = await Promise.resolve(onFinish(payload))
        if (serverResult && typeof serverResult.correctCount === "number") {
          grading = serverResult
          finalCorrect = serverResult.correctCount
        }
      }
    } finally {
      setSubmittingResults(false)
    }

    setServerGrading(grading)
    setScore(finalCorrect)
    setFinished(true)
    const pct = grading?.scorePercent ?? (gradeQuestions.length ? Math.round((finalCorrect / gradeQuestions.length) * 100) : 0)
    if (attemptTestId) {
      const next = recordMathApexTestAttempt(attemptTestId, attemptSettings, pct)
      setAttemptProgress(next)
    } else {
      setLocalAttemptProgress((prev) => applyQuizAttemptResult(attemptSettings, prev, pct))
    }
  }, [
    answers,
    flagged,
    onFinish,
    displayQuestions,
    questions,
    multiModuleEnabled,
    attemptTestId,
    attemptSettings,
    requireAnswerToProceed,
    requireAllAnsweredToFinish,
    flushQuestionTiming,
  ])

  const finishModule = useCallback(() => {
    if (!activeModuleKey || !modulePlan) return
    flushQuestionTiming()
    const nextCompleted = new Set(completedModules)
    nextCompleted.add(activeModuleKey)
    setCompletedModules(nextCompleted)
    moduleStartedAtRef.current = null
    setActiveModuleKey(null)
    setDisplayQuestions([])
    setNavOpen(false)

    if (allModulesCompleted(nextCompleted, modulePlan)) {
      if (!examStartedAtRef.current) examStartedAtRef.current = Date.now()
      finishExam()
      return
    }

    writeExamSession(examKey, {
      started: true,
      completedModules: [...nextCompleted],
      answers,
      flagged: [...flagged],
      currentIndex: 0,
    })
  }, [
    activeModuleKey,
    modulePlan,
    completedModules,
    flushQuestionTiming,
    finishExam,
    examKey,
    answers,
    flagged,
  ])

  const resetForRetake = useCallback(() => {
    clearExamSession(examKey)
    finishLock.current = false
    setFinished(false)
    setShowAnswerReview(false)
    setServerGrading(null)
    setSubmittingResults(false)
    setStarted(!showIntro && !multiModuleEnabled)
    setActiveModuleKey(null)
    setCompletedModules(new Set())
    moduleStartedAtRef.current = null
    setAnswers({})
    setFlagged(new Set())
    setCurrentIndex(0)
    setScore(0)
    examStartedAtRef.current = null
    questionTimingsRef.current = {}
    lastQuestionIdRef.current = null
    questionEnteredAtRef.current = null
    if (timeLimitSec) setSecondsLeft(timeLimitSec)
    setDisplayQuestions(
      applyQuestionRandomization(questions, {
        randomizeQuestions: settings?.randomizeQuestions,
        randomizeOptions: settings?.randomizeOptions,
      }),
    )
    onRetake?.()
  }, [examKey, showIntro, timeLimitSec, onRetake, questions, settings?.randomizeQuestions, settings?.randomizeOptions, multiModuleEnabled])

  const canRetake = useMemo(() => {
    if (!finished) return false
    if (allowRetake) return true
    if (comprehensiveRetakePolicy && attemptsAfterFinish) {
      return canStartComprehensiveExamAttempt(comprehensiveRetakePolicy, attemptsAfterFinish).allowed
    }
    if (attemptTestId) {
      return canStartQuizAttempt(attemptSettings, attemptProgress).allowed
    }
    // Lesson quizzes and other Bluebook exams: use server/local progress + quiz settings
    const progress =
      localAttemptProgress ||
      (attemptsAfterFinish
        ? {
            attempts: Math.max(0, Number(attemptsAfterFinish.attempts) || 0),
            bestScore: 0,
            lastScore: 0,
            passed: Boolean(attemptsAfterFinish.passed),
          }
        : null)
    if (!progress) return false
    return canStartQuizAttempt(attemptSettings, progress).allowed
  }, [
    allowRetake,
    attemptProgress,
    attemptSettings,
    attemptTestId,
    attemptsAfterFinish,
    comprehensiveRetakePolicy,
    finished,
    localAttemptProgress,
  ])

  const currentAnswered = Boolean(current && answers[current.id]?.trim())
  const allAnswered = useMemo(
    () => displayQuestions.every((q) => !!answers[q.id]?.trim()),
    [displayQuestions, answers],
  )
  const gradeQuestionCount = multiModuleEnabled ? questions.length : displayQuestions.length
  const allExamAnswered = useMemo(
    () => questions.every((q) => !!answers[q.id]?.trim()),
    [questions, answers],
  )
  const canFinish =
    !requireAnswerToProceed ||
    !requireAllAnsweredToFinish ||
    (inActiveModule
      ? currentAnswered && allAnswered
      : currentAnswered && (multiModuleEnabled ? allExamAnswered : allAnswered))

  const activeTimeLimitSec = inActiveModule ? moduleTimeLimitSec : timeLimitSec

  useEffect(() => {
    if (!started || !activeTimeLimitSec || finished || !inActiveModule && multiModuleEnabled) return
    if (multiModuleEnabled && !activeModuleKey) return
    const t = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          if (inActiveModule) finishModule()
          else finishExam()
          return 0
        }
        return s - 1
      })
    }, 1000)
    return () => clearInterval(t)
  }, [started, activeTimeLimitSec, finished, finishExam, finishModule, inActiveModule, multiModuleEnabled, activeModuleKey])

  useEffect(() => {
    if (started && !finished && activeTimeLimitSec > 0 && secondsLeft <= 0) {
      if (inActiveModule) finishModule()
      else finishExam()
    }
  }, [started, finished, activeTimeLimitSec, secondsLeft, finishExam, finishModule, inActiveModule])

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60)
    const sec = s % 60
    return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`
  }

  const setAnswer = (questionId: string, value: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }))
    onSubmitAnswer?.(questionId, value)
  }

  const toggleFlag = (questionId: string) => {
    setFlagged((prev) => {
      const next = new Set(prev)
      if (next.has(questionId)) next.delete(questionId)
      else next.add(questionId)
      return next
    })
  }

  const applyHighlight = () => {
    if (!highlightOn) return
    const sel = window.getSelection()
    if (!sel || sel.isCollapsed || !questionBodyRef.current) return
    if (!questionBodyRef.current.contains(sel.anchorNode)) return
    try {
      const range = sel.getRangeAt(0)
      const mark = document.createElement("mark")
      mark.className = "bg-yellow-200 rounded-sm px-0.5"
      range.surroundContents(mark)
      sel.removeAllRanges()
    } catch {
      // Cross-node selection — ignore quietly
    }
  }

  const answeredCount = useMemo(
    () => displayQuestions.filter((q) => !!answers[q.id]?.trim()).length,
    [displayQuestions, answers],
  )

  if (!sessionReady) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#E8EDF3] text-sm text-[#64748B]" dir={dir}>
        {isAr ? "جاري التحميل..." : "Loading..."}
      </div>
    )
  }

  if (!displayQuestions.length && !onModuleStructure) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center p-8 text-sm text-[#64748B]" dir={dir}>
        {isAr ? "لا توجد أسئلة في هذا الاختبار" : "No questions in this exam"}
      </div>
    )
  }

  if (onModuleStructure) {
    if (attemptTestId && !attemptGate.allowed) {
      const reasonText =
        attemptGate.reason === "passed"
          ? isAr
            ? `لقد اجتزت هذا الاختبار (الحد الأدنى ${attemptSettings.passingScore}%).`
            : `You already passed this test (minimum ${attemptSettings.passingScore}%).`
          : isAr
            ? `استنفدت عدد المحاولات المسموح (${attemptSettings.maxAttempts}).`
            : `You have used all ${attemptSettings.maxAttempts} allowed attempt(s).`
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#E8EDF3] p-6" dir={dir}>
          <div className="w-full max-w-lg rounded-2xl border border-[#CBD5E1] bg-white p-8 text-center shadow-sm">
            <h1 className="mb-2 text-xl font-bold text-[#0F172A]">{title}</h1>
            <p className="mb-6 text-sm text-[#64748B]">{reasonText}</p>
            {onBack ? (
              <Button type="button" className="rounded-xl bg-[#0F172A]" onClick={handleBack}>
                {isAr ? "العودة" : "Back"}
              </Button>
            ) : null}
          </div>
        </div>
      )
    }

    const completedCount = completedModules.size
    const totalModules = modulePlan?.totalModules ?? 0

    return (
      <div className="min-h-screen bg-[#E8EDF3] px-4 py-8" dir={dir}>
        <div className="mx-auto w-full max-w-2xl">
          <div className="mb-6 text-center">
            <h1 className="text-2xl font-bold text-[#0F172A]">{title}</h1>
            <p className="mt-2 text-sm text-[#64748B]">
              {isAr
                ? `اختر الوحدة للبدء · ${completedCount}/${totalModules} مكتملة`
                : `Select a module to begin · ${completedCount}/${totalModules} completed`}
              {moduleTimeLimitSec
                ? ` · ${Math.ceil(moduleTimeLimitSec / 60)} ${isAr ? "دقيقة/وحدة" : "min/module"}`
                : ""}
            </p>
          </div>

          <div className="space-y-4">
            {modulePlan?.sections.map((section, sectionIndex) => {
              const sectionLocked = sectionIndex > 0 && !modulePlan.sections
                .slice(0, sectionIndex)
                .every((s) => s.modules.every((m) => completedModules.has(m.key)))
              const sectionTitle = isAr ? section.titleAr : section.titleEn

              return (
                <div
                  key={section.id}
                  className="rounded-2xl border border-[#CBD5E1] bg-white p-5 shadow-sm"
                >
                  <h2 className="mb-4 text-lg font-semibold text-[#0F172A]">
                    {isAr
                      ? `القسم ${section.sectionNumber}: ${sectionTitle}`
                      : `Section ${section.sectionNumber}: ${sectionTitle}`}
                  </h2>
                  <div className="grid grid-cols-2 gap-3">
                    {section.modules.map((module) => {
                      const done = completedModules.has(module.key)
                      const unlocked =
                        !sectionLocked &&
                        isModuleUnlocked(module.key, completedModules, modulePlan)
                      const label = isAr
                        ? `الوحدة ${module.moduleNumber}`
                        : `Module ${module.moduleNumber}`

                      return (
                        <button
                          key={module.key}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => unlocked && startModule(module.key)}
                          className={cn(
                            "relative flex flex-col items-center justify-center gap-1 rounded-xl border-2 px-4 py-5 text-sm font-semibold transition",
                            done
                              ? "border-emerald-400 bg-emerald-50 text-emerald-800"
                              : unlocked
                                ? "border-[#0F172A] bg-white text-[#0F172A] hover:bg-[#F8FAFC]"
                                : "border-[#E2E8F0] bg-[#F1F5F9] text-[#94A3B8] cursor-not-allowed",
                          )}
                        >
                          {done ? (
                            <Check className="h-5 w-5 text-emerald-600" />
                          ) : !unlocked ? (
                            <Lock className="h-5 w-5" />
                          ) : null}
                          <span>{label}</span>
                          <span className="text-xs font-normal text-[#64748B]">
                            {module.questions.length}{" "}
                            {isAr ? "سؤال" : "questions"}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )
            })}
          </div>

          {onBack ? (
            <div className="mt-6 flex justify-center">
              <Button type="button" variant="outline" onClick={handleBack} className="rounded-xl">
                {isAr ? "خروج" : "Exit"}
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    )
  }

  if (!started) {
    if (attemptTestId && !attemptGate.allowed) {
      const reasonText =
        attemptGate.reason === "passed"
          ? isAr
            ? `لقد اجتزت هذا الاختبار (الحد الأدنى ${attemptSettings.passingScore}%).`
            : `You already passed this test (minimum ${attemptSettings.passingScore}%).`
          : isAr
            ? `استنفدت عدد المحاولات المسموح (${attemptSettings.maxAttempts}).`
            : `You have used all ${attemptSettings.maxAttempts} allowed attempt(s).`
      return (
        <div className="flex min-h-screen items-center justify-center bg-[#E8EDF3] p-6" dir={dir}>
          <div className="w-full max-w-lg rounded-2xl border border-[#CBD5E1] bg-white p-8 text-center shadow-sm">
            <h1 className="mb-2 text-xl font-bold text-[#0F172A]">{title}</h1>
            <p className="mb-6 text-sm text-[#64748B]">{reasonText}</p>
            {attemptProgress && attemptProgress.attempts > 0 ? (
              <p className="mb-6 text-sm text-[#475569]">
                {isAr
                  ? `أفضل نتيجة: ${attemptProgress.bestScore}%`
                  : `Best score: ${attemptProgress.bestScore}%`}
              </p>
            ) : null}
            {onBack ? (
              <Button type="button" className="rounded-xl bg-[#0F172A]" onClick={handleBack}>
                {isAr ? "العودة" : "Back"}
              </Button>
            ) : null}
          </div>
        </div>
      )
    }

    const attemptsHint =
      attemptTestId && attemptSettings.maxAttempts > 0 && !attemptSettings.retakeUntilPass
        ? isAr
          ? `المحاولات المتبقية: ${Math.max(0, attemptSettings.maxAttempts - (attemptProgress?.attempts ?? 0))}`
          : `Attempts remaining: ${Math.max(0, attemptSettings.maxAttempts - (attemptProgress?.attempts ?? 0))}`
        : attemptTestId && attemptSettings.retakeUntilPass
          ? isAr
            ? `إعادة حتى الوصول إلى ${attemptSettings.passingScore}%`
            : `Retake until you reach ${attemptSettings.passingScore}%`
          : null

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#E8EDF3] p-6" dir={dir}>
        <div className="w-full max-w-lg rounded-2xl border border-[#CBD5E1] bg-white p-8 shadow-sm">
          <h1 className="mb-2 text-xl font-bold text-[#0F172A]">{title}</h1>
          <p className="mb-4 text-sm text-[#64748B]">
            {isAr ? `${total} أسئلة` : `${total} questions`}
            {timeLimitSec ? ` · ${settings?.timeLimit} ${isAr ? "دقيقة" : "min"}` : ""}
          </p>
          {attemptsHint ? (
            <p className="mb-4 text-sm font-medium text-[#475569]">{attemptsHint}</p>
          ) : null}
          <ul className="mb-6 space-y-2 text-sm text-[#475569]">
            <li>• {isAr ? "الوقت يبدأ فور بدء الاختبار" : "Timer starts when you begin"}</li>
            <li>• {isAr ? "يمكنك التنقل بين الأسئلة والعودة لاحقاً" : "Navigate freely between questions"}</li>
            <li>• {isAr ? "آلة Desmos تفتح بجانب السؤال من الشريط العلوي" : "Desmos opens beside the question from the top bar"}</li>
          </ul>
          <div className="flex gap-2">
            {onBack ? (
              <Button type="button" variant="outline" onClick={handleBack} className="rounded-xl">
                {isAr ? "رجوع" : "Back"}
              </Button>
            ) : null}
            <Button type="button" className="flex-1 rounded-xl bg-[#0F172A]" onClick={startExam}>
              {isAr ? "بدء الاختبار" : "Start exam"}
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (finished && showAnswerReview) {
    return (
      <div className="min-h-screen bg-[#E8EDF3]" dir={dir}>
        <div className="sticky top-0 z-20 border-b border-[#CBD5E1] bg-white px-4 py-3">
          <div className="mx-auto flex max-w-4xl items-center justify-between gap-3">
            <Button type="button" variant="outline" className="rounded-xl" onClick={() => setShowAnswerReview(false)}>
              {isAr ? "العودة للنتيجة" : "Back to score"}
            </Button>
            {onBack ? (
              <Button type="button" className="rounded-xl bg-[#0F172A]" onClick={handleBack}>
                {isAr ? "إنهاء" : "Done"}
              </Button>
            ) : null}
          </div>
        </div>
        <ExamAnswerReview
          questions={multiModuleEnabled ? questions : displayQuestions}
          answers={answers}
          locale={locale}
          dir={dir}
          showCorrectAnswer={showCorrectAnswer}
          gradedResults={serverGrading?.graded}
        />
      </div>
    )
  }

  if (finished) {
    const totalForScore = serverGrading?.totalQuestions ?? gradeQuestionCount
    const pct =
      serverGrading?.scorePercent ??
      (totalForScore ? Math.round((score / totalForScore) * 100) : 0)
    const passed =
      typeof serverGrading?.passed === "boolean"
        ? serverGrading.passed
        : pct >= attemptSettings.passingScore
    const studentLabel = String(studentName || "").trim()
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#E8EDF3] p-6" dir={dir}>
        <div className="w-full max-w-md rounded-2xl border border-[#CBD5E1] bg-white p-8 text-center shadow-sm">
          <h2 className="mb-2 text-xl font-bold text-[#0F172A]">{isAr ? "انتهى الاختبار" : "Exam finished"}</h2>
          {submittingResults ? (
            <p className="mb-4 text-sm text-[#64748B]">
              {isAr ? "جاري حفظ إجاباتك..." : "Saving your answers..."}
            </p>
          ) : null}
          {title ? (
            <p className="mb-1 text-base font-semibold text-[#0F172A]">{title}</p>
          ) : null}
          {studentLabel ? (
            <p className="mb-3 text-sm text-[#64748B]">
              {isAr ? `الطالب: ${studentLabel}` : `Student: ${studentLabel}`}
            </p>
          ) : null}
          <p className="mb-2 text-[#475569]">
            {isAr
              ? `${score} من ${totalForScore} · ${pct}%`
              : `${score} of ${totalForScore} · ${pct}%`}
          </p>
          {attemptTestId || attemptSettings.maxAttempts > 0 || attemptSettings.retakeUntilPass || localAttemptProgress ? (
            <p className={`mb-6 text-sm font-medium ${passed ? "text-emerald-600" : "text-amber-600"}`}>
              {passed
                ? isAr
                  ? `نجحت (الحد الأدنى ${attemptSettings.passingScore}%)`
                  : `Passed (minimum ${attemptSettings.passingScore}%)`
                : isAr
                  ? `لم تنجح بعد (الحد الأدنى ${attemptSettings.passingScore}%)`
                  : `Not passed yet (minimum ${attemptSettings.passingScore}%)`}
            </p>
          ) : (
            <div className="mb-6" />
          )}
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button type="button" variant="outline" className="rounded-xl" onClick={() => setShowAnswerReview(true)}>
              {isAr ? "تفاصيل الإجابات" : "Answer details"}
            </Button>
            {canRetake ? (
              <Button type="button" className="rounded-xl bg-[#0F172A]" onClick={resetForRetake}>
                {isAr ? "إعادة الامتحان" : "Retake exam"}
              </Button>
            ) : null}
            {onBack ? (
              <Button
                type="button"
                variant={canRetake ? "outline" : "default"}
                className={canRetake ? "rounded-xl" : "rounded-xl bg-[#0F172A]"}
                onClick={handleBack}
              >
                {isAr ? "العودة" : "Back"}
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    )
  }

  const qImage = mediaSrc(current.questionImageUrl || current.image)
  const qText = questionText(current, isAr)
  const showText = qText && (!isPlaceholderText(qText) || !qImage)
  const isShort = current.type === "short_answer" || current.type === "multiple_short_answer"
  const choiceOptions = choiceOptionsForQuestion(current)
  const isFlagged = flagged.has(current.id)
  const activeModuleLabel = (() => {
    if (!activeModuleKey || !modulePlan) return ""
    const found = findModuleInPlan(modulePlan, activeModuleKey)
    if (!found) return ""
    return isAr ? `الوحدة ${found.module.moduleNumber}` : `Module ${found.module.moduleNumber}`
  })()

  return (
    <div dir={dir} className="flex h-screen flex-col overflow-hidden bg-[#E8EDF3]">
      {/* Lightbox */}
      <Dialog open={!!lightboxSrc} onOpenChange={(o) => !o && setLightboxSrc(null)}>
        <DialogContent className="max-w-[min(96vw,960px)] border-none bg-transparent p-0 shadow-none [&>button]:right-2 [&>button]:top-2 [&>button]:rounded-full [&>button]:bg-black/60 [&>button]:p-2 [&>button]:text-white [&>button]:opacity-100">
          <DialogTitle className="sr-only">{isAr ? "معاينة الصورة" : "Image preview"}</DialogTitle>
          {lightboxSrc ? (
            <div className="relative mx-auto max-h-[90vh] w-full overflow-hidden rounded-xl bg-black/40">
              <Image
                src={lightboxSrc}
                alt=""
                width={1200}
                height={900}
                className="mx-auto h-auto max-h-[90vh] w-full object-contain"
                unoptimized
              />
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Reference modal — fixed SAT-style math sheet */}
      <Dialog open={referenceOpen} onOpenChange={setReferenceOpen}>
        <DialogContent
          className={cn(
            "flex max-h-none flex-col gap-0 overflow-hidden border-[#CBD5E1] bg-white p-0 shadow-2xl",
            "[&>button]:hidden",
            "fixed start-auto end-3 top-3 h-[calc(100vh-1.5rem)] w-[min(92vw,400px)] max-w-[400px] translate-x-0 translate-y-0",
            "sm:end-4 sm:top-4 sm:h-[calc(100vh-2rem)]",
            "data-[state=open]:slide-in-from-right-8 data-[state=closed]:slide-out-to-right-8",
          )}
        >
          <div className="flex shrink-0 items-center justify-between border-b border-[#E2E8F0] bg-white px-4 py-3">
            <DialogTitle className="m-0 text-base font-semibold text-[#0F172A]">
              Reference
            </DialogTitle>
            <button
              type="button"
              onClick={() => setReferenceOpen(false)}
              className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-[#64748B] transition hover:bg-[#F1F5F9] hover:text-[#0F172A]"
              aria-label={isAr ? "إغلاق المرجع" : "Close reference"}
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto bg-white">
            <Image
              src={EXAM_REFERENCE_SHEET_URL}
              alt={isAr ? "ورقة المرجع الرياضي" : "Math reference sheet"}
              width={800}
              height={3200}
              className="h-auto w-full"
              unoptimized
              priority
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Header — single row: title + module | timer | tools + exit */}
      <header className="sticky top-0 z-30 border-b border-[#CBD5E1] bg-white px-3 py-1.5 shadow-sm sm:px-4 sm:py-2">
        <div
          dir="ltr"
          className="w-full gap-2"
          style={{
            display: "grid",
            gridTemplateColumns: "1fr auto 1fr",
            alignItems: "center",
            width: "100%",
          }}
        >
          <div className="min-w-0" style={{ minWidth: 0, justifySelf: "start" }}>
            <p className="truncate text-sm font-bold leading-tight text-[#0F172A] sm:text-base">{title}</p>
            {activeModuleLabel ? (
              <p className="truncate text-[11px] font-semibold leading-tight text-[#64748B] sm:text-xs">
                {activeModuleLabel}
              </p>
            ) : null}
          </div>

          {activeTimeLimitSec > 0 ? (
            <div
              className="flex flex-col items-center leading-none"
              style={{ justifySelf: "center" }}
            >
              {timerVisible ? (
                <span className="font-mono text-base font-bold tabular-nums text-[#0F172A] sm:text-lg">
                  {formatTime(secondsLeft)}
                </span>
              ) : (
                <span className="text-sm font-medium text-[#94A3B8]">••:••</span>
              )}
              <button
                type="button"
                onClick={() => setTimerVisible((v) => !v)}
                className="inline-flex items-center gap-1 text-[10px] font-medium text-[#64748B]"
              >
                {timerVisible ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                {timerVisible ? (isAr ? "إخفاء" : "Hide") : isAr ? "إظهار" : "Show"}
              </button>
            </div>
          ) : (
            <div />
          )}

          <div
            className="gap-1.5 sm:gap-2"
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "flex-end",
            }}
          >
            <div className="relative">
              <button
                type="button"
                onClick={() => setToolsOpen((v) => !v)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition sm:px-3",
                  toolsOpen || desmosOpen || highlightOn || referenceOpen
                    ? "border-sky-400 bg-sky-50 text-sky-800"
                    : "border-[#E2E8F0] bg-[#F0F7FF] text-[#334155] hover:border-sky-300",
                )}
              >
                <Wrench className="h-4 w-4" />
                <span className="hidden sm:inline">{isAr ? "أدوات" : "Tools"}</span>
              </button>
              {toolsOpen ? (
                <>
                  <button
                    type="button"
                    className="fixed inset-0 z-40"
                    aria-label="Close tools"
                    onClick={() => setToolsOpen(false)}
                  />
                  <div className="absolute end-0 top-full z-50 mt-1 w-44 rounded-xl border border-[#E2E8F0] bg-white p-1.5 shadow-lg">
                    <button
                      type="button"
                      onClick={() => {
                        setHighlightOn((v) => !v)
                        setToolsOpen(false)
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#334155] hover:bg-[#F1F5F9]"
                    >
                      <Highlighter className="h-4 w-4" />
                      {isAr ? "تعليم" : "Highlight"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDesmosOpen((v) => !v)
                        setToolsOpen(false)
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#334155] hover:bg-[#F1F5F9]"
                    >
                      <Calculator className="h-4 w-4" />
                      {isAr ? "آلة حاسبة" : "Calculator"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setReferenceOpen(true)
                        setToolsOpen(false)
                      }}
                      className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#334155] hover:bg-[#F1F5F9]"
                    >
                      <BookOpen className="h-4 w-4" />
                      {isAr ? "مرجع" : "Reference"}
                    </button>
                  </div>
                </>
              ) : null}
            </div>
            {onBack ? (
              <button
                type="button"
                onClick={handleBack}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] px-2.5 py-1.5 text-xs font-semibold text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#0F172A] sm:px-3"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden sm:inline">{isAr ? "خروج" : "Exit"}</span>
              </button>
            ) : null}
          </div>
        </div>
      </header>

      {/* Body — 50/50 split: Desmos (left) | questions (right) */}
      <div
        dir="ltr"
        className={cn(
          "relative min-h-0 flex-1 overflow-hidden",
          desmosOpen
            ? "grid grid-cols-1 grid-rows-[minmax(280px,42vh)_minmax(0,1fr)] sm:grid-cols-2 sm:grid-rows-[minmax(0,1fr)]"
            : "flex flex-col",
        )}
      >
        {desmosOpen ? (
          <div className="min-h-0 overflow-hidden border-b border-[#CBD5E1] sm:border-b-0 sm:border-e">
            <DesmosCalculatorPanel
              isAr={isAr}
              onClose={() => setDesmosOpen(false)}
              className="h-full min-h-0"
            />
          </div>
        ) : null}
        <main
          dir={dir}
          className={cn(
            "flex min-h-0 flex-col overflow-auto",
            desmosOpen ? "min-h-0" : "flex-1",
          )}
        >
          <div className="mx-auto w-full max-w-3xl flex-1 p-4 sm:p-6">
            <div className="mb-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => current && toggleFlag(current.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
                  isFlagged
                    ? "border-red-400 bg-red-50 text-red-700"
                    : "border-[#E2E8F0] text-[#64748B] hover:border-[#94A3B8]",
                )}
              >
                <Flag className={cn("h-3.5 w-3.5", isFlagged && "fill-red-500 text-red-500")} />
                {isAr ? "تعليم للمراجعة" : "Mark for Review"}
              </button>
              {highlightOn ? (
                <span className="text-[11px] text-amber-700">
                  {isAr ? "حدد نص السؤال للتعليم بالأصفر" : "Select question text to highlight"}
                </span>
              ) : null}
            </div>

            <div
              ref={questionBodyRef}
              onMouseUp={applyHighlight}
              onTouchEnd={applyHighlight}
              className="mb-6"
            >
              {showText ? (
                <div className="mb-4">
                  <MathContentDisplay content={qText} dir={dir} />
                </div>
              ) : null}
              {qImage ? (
                <button
                  type="button"
                  onClick={() => setLightboxSrc(qImage)}
                  className="relative mb-4 block w-full overflow-hidden rounded-xl border border-[#E2E8F0] bg-white text-start hover:ring-2 hover:ring-sky-300"
                >
                  <Image
                    src={qImage}
                    alt=""
                    width={900}
                    height={500}
                    className="mx-auto h-auto max-h-80 w-full object-contain"
                    unoptimized
                  />
                  <span className="absolute bottom-2 start-2 inline-flex items-center gap-1 rounded-md bg-black/55 px-2 py-1 text-[10px] text-white">
                    <ZoomIn className="h-3 w-3" />
                    {isAr ? "تكبير" : "Zoom"}
                  </span>
                </button>
              ) : null}
            </div>

            {isShort ? (
              <MathAnswerInput
                value={answers[current.id] ?? ""}
                onChange={(v) => setAnswer(current.id, v)}
                isAr={isAr}
                showPalette={!hideMathKeyboard}
                placeholder={isAr ? "اكتب إجابتك هنا..." : "Type your answer..."}
              />
            ) : (
              <div className="space-y-3">
                {choiceOptions.map((opt, i) => {
                  const label = LETTERS[i] || String(i + 1)
                  const text = optionLabel(opt, isAr, label)
                  const selected = answers[current.id] === opt.id
                  const optImg = mediaSrc(opt.image)
                  return (
                    <div
                      key={opt.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setAnswer(current.id, opt.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault()
                          setAnswer(current.id, opt.id)
                        }
                      }}
                      className={cn(
                        "flex w-full cursor-pointer items-center gap-3 rounded-xl border-2 bg-white px-4 py-3 text-start transition",
                        selected ? "border-sky-500 bg-sky-50" : "border-[#E2E8F0] hover:border-[#94A3B8]",
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 text-sm font-bold",
                          selected ? "border-sky-500 bg-sky-500 text-white" : "border-[#CBD5E1] text-[#64748B]",
                        )}
                      >
                        {label}
                      </span>
                      {optImg ? (
                        <button
                          type="button"
                          className="relative h-14 w-20 shrink-0 overflow-hidden rounded-lg border"
                          onClick={(e) => {
                            e.stopPropagation()
                            setLightboxSrc(optImg)
                          }}
                        >
                          <Image src={optImg} alt="" fill className="object-cover" unoptimized />
                        </button>
                      ) : null}
                      <span className="text-sm font-medium text-[#0F172A]">
                        <MathContentDisplay content={text} dir={dir} className="text-sm sm:text-sm" />
                      </span>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </main>
      </div>
      <footer className="relative z-40 border-t border-[#CBD5E1] bg-white px-3 py-2 sm:px-4 sm:py-2.5">
        <div
          className="mx-auto grid max-w-5xl grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-3"
          style={{ gridTemplateColumns: "1fr auto 1fr" }}
        >
          <div className="flex justify-self-start justify-start">
            <Button
              type="button"
              variant="outline"
              disabled={currentIndex <= 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="rounded-xl gap-1 px-2.5 sm:px-4"
            >
              <PrevIcon className="h-4 w-4" />
              {isAr ? "السابق" : "Previous"}
            </Button>
          </div>

          <div className="flex justify-self-center justify-center">
            <button
              type="button"
              onClick={() => setNavOpen(true)}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#0F172A] px-3 py-2 text-xs font-semibold text-white sm:gap-2 sm:px-5 sm:text-sm"
            >
              {isAr
                ? `السؤال ${currentIndex + 1} من ${total}`
                : `Question ${currentIndex + 1} of ${total}`}
              <ChevronLeft className="h-4 w-4 rotate-[-90deg]" />
            </button>
          </div>

          <div className="flex justify-self-end justify-end gap-2">
            {currentIndex >= total - 1 ? (
              <Button
                type="button"
                onClick={inActiveModule ? finishModule : finishExam}
                disabled={!canFinish}
                className="rounded-xl bg-[#0F172A] px-2.5 sm:px-4"
              >
                {inActiveModule
                  ? isAr
                    ? "إنهاء الوحدة"
                    : "Finish module"
                  : isAr
                    ? "إنهاء"
                    : "Finish"}
              </Button>
            ) : (
              <Button
                type="button"
                onClick={() => setCurrentIndex((i) => Math.min(total - 1, i + 1))}
                disabled={requireAnswerToProceed && !currentAnswered}
                className="rounded-xl bg-[#0F172A] gap-1 px-2.5 sm:px-4"
              >
                {isAr ? "التالي" : "Next"}
                <NextIcon className="h-4 w-4" />
              </Button>
            )}
          </div>
        </div>

        {/* Question map popup */}
        {navOpen ? (
          <>
            <button
              type="button"
              className="fixed inset-0 z-40 bg-black/30"
              aria-label="Close"
              onClick={() => setNavOpen(false)}
            />
            <div className="absolute bottom-14 start-1/2 z-50 w-[min(92vw,380px)] -translate-x-1/2 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-2xl">
              <div className="mb-3 flex items-center justify-between">
                <p className="text-sm font-semibold text-[#0F172A]">
                  {isAr ? "بنك الأسئلة" : "Question map"}
                </p>
                <button type="button" onClick={() => setNavOpen(false)} className="rounded p-1 text-[#64748B]">
                  <X className="h-4 w-4" />
                </button>
              </div>
              <div className="mb-3 flex flex-wrap gap-3 text-[10px] text-[#64748B]">
                <span className="inline-flex items-center gap-1">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white">
                    <Check className="h-3 w-3" />
                  </span>
                  {isAr ? "مجاب" : "Answered"}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white">
                    <Flag className="h-2.5 w-2.5 fill-white" />
                  </span>
                  {isAr ? "للمراجعة" : "For review"}
                </span>
              </div>
              <div className="flex flex-wrap justify-center gap-2">
                {displayQuestions.map((q, i) => {
                  const answered = !!answers[q.id]?.trim()
                  const isMarked = flagged.has(q.id)
                  const isCurrent = i === currentIndex
                  return (
                    <button
                      key={q.id}
                      type="button"
                      onClick={() => {
                        setCurrentIndex(i)
                        setNavOpen(false)
                      }}
                      className={cn(
                        "relative flex h-10 w-10 items-center justify-center rounded-lg text-sm font-bold transition",
                        isCurrent && "ring-2 ring-[#0F172A] ring-offset-1",
                        isMarked
                          ? "bg-red-500 text-white"
                          : answered
                            ? "bg-emerald-500 text-white"
                            : "bg-[#F1F5F9] text-[#475569]",
                      )}
                    >
                      {i + 1}
                      {answered && !isMarked ? (
                        <Check className="absolute -top-1 -end-1 h-3.5 w-3.5 rounded-full bg-white text-emerald-600" />
                      ) : null}
                      {isMarked ? (
                        <Flag className="absolute -top-1 -end-1 h-3 w-3 fill-white text-white drop-shadow" />
                      ) : null}
                    </button>
                  )
                })}
              </div>
              <p className="mt-3 text-center text-xs text-[#64748B]">
                {answeredCount} / {total} {isAr ? "مجاب" : "answered"}
                {requireAnswerToProceed && requireAllAnsweredToFinish && answeredCount < total ? (
                  <span className="mt-1 block text-amber-700">
                    {isAr ? "يجب الإجابة على جميع الأسئلة قبل الإنهاء" : "Answer all questions before finishing"}
                  </span>
                ) : null}
              </p>
            </div>
          </>
        ) : null}
      </footer>
    </div>
  )
}
