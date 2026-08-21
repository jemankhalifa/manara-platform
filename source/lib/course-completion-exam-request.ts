/**
 * Course completion → certification exam request via mailto (tenant contact email).
 * Gated by tenant feature `course_completion_exam_request` (super admin, default off).
 */

export const COURSE_COMPLETION_EXAM_REQUEST_FEATURE = "course_completion_exam_request" as const

export function isCourseCompletionExamRequestEnabled(
  features?: Record<string, boolean | undefined> | null,
): boolean {
  return features?.[COURSE_COMPLETION_EXAM_REQUEST_FEATURE] === true
}

export function courseCompletionExamRequestButtonLabel(locale: string): string {
  return locale === "ar"
    ? "لقد أنهيت الدورة التدريبية وأرغب في إكمال إجراءات الامتحان"
    : "I have finished the training course and want to complete the exam procedures"
}

export interface CourseCompletionExamMailtoParams {
  locale: string
  toEmail: string
  studentName: string
  studentEmail: string
  courseTitle: string
  courseId: string
  platformName: string
}

export function buildCourseCompletionExamMailtoHref(params: CourseCompletionExamMailtoParams): string {
  const {
    locale,
    toEmail,
    studentName,
    studentEmail,
    courseTitle,
    courseId,
    platformName,
  } = params
  const ar = locale === "ar"

  const subject = ar
    ? `طلب إتمام الدورة وإجراءات الامتحان — ${courseTitle}`
    : `Course completion & exam procedures — ${courseTitle}`

  const body = ar
    ? `السلام عليكم فريق ${platformName}،

أنا الطالب/ة: ${studentName}
البريد الإلكتروني: ${studentEmail}

أؤكد أنني أنهيت الدورة التدريبية التالية وأرغب في إكمال إجراءات الامتحان:
• الدورة: ${courseTitle}
• معرف الدورة: ${courseId}

يرجى التواصل معي لاستلام متطلبات الامتحان (مثل السيرة الذاتية والصور الشخصية) وتحديد موعد الامتحان المراقب (Zoom / Google Form).

مع الشكر،
${studentName}`
    : `Hello ${platformName} team,

I have finished the training course below and would like to complete the exam procedures.

Student name: ${studentName}
Email: ${studentEmail}
Course: ${courseTitle}
Course ID: ${courseId}

Please follow up with me regarding exam prerequisites (e.g. CV, personal photos) and scheduling my proctored exam (Zoom / Google Form).

Thank you,
${studentName}`

  const q = new URLSearchParams()
  q.set("subject", subject)
  q.set("body", body)
  return `mailto:${encodeURIComponent(toEmail.trim())}?${q.toString()}`
}
