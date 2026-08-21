/**
 * Notification service - creates in-app notifications and optionally sends emails
 * for all platform events (enrollment, order, certificate, message, etc.)
 */
import prisma from '../config/database';
import { sendEmail } from './email.service';

export type NotificationEvent =
  | 'enrollment'
  | 'order_completed'
  | 'certificate_issued'
  | 'new_message'
  | 'assignment_graded'
  | 'assignment_submitted'
  | 'exam_submitted'
  | 'exam_result'
  | 'course_published'
  | 'review_approved'
  | 'payout_processed'
  | 'instructor_approved'
  | 'teacher_approved'
  | 'child_grade_update'
  | 'child_enrollment'
  | 'payment_request_approved'
  | 'payment_request_rejected'
  | 'new_quiz';

export type StaffSubmissionKind =
  | 'assignment'
  | 'exam'
  | 'comprehensive_exam'
  | 'quiz'
  | 'mathapex_test';

interface NotifyOptions {
  userId: string;
  title: string;
  titleAr?: string;
  message: string;
  messageAr?: string;
  type?: string;
  link?: string;
  sendEmail?: boolean;
  locale?: string;
}

export async function createNotification(opts: NotifyOptions): Promise<void> {
  const { userId, title, titleAr, message, messageAr, type = 'info', link } = opts;
  const locale = opts.locale || 'ar';
  const finalTitle = locale === 'ar' && titleAr ? titleAr : title;
  const finalMessage = locale === 'ar' && messageAr ? messageAr : message;

  await prisma.notification.create({
    data: {
      userId,
      title: finalTitle,
      message: finalMessage,
      type,
      channel: 'IN_APP',
      link: link || undefined,
    },
  });

  if (opts.sendEmail) {
    const settings = await prisma.notificationSetting.findUnique({
      where: { userId },
    });
    if (settings?.email !== false) {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { email: true },
      });
      if (user?.email) {
        await sendEmail({
          to: user.email,
          subject: finalTitle,
          text: finalMessage,
          html: `<p>${finalMessage.replace(/\n/g, '</p><p>')}</p>${link ? `<p><a href="${link}">عرض</a></p>` : ''}`,
        });
      }
    }
  }
}

export async function notifyEnrollment(userId: string, courseTitle: string, courseTitleAr?: string, locale = 'ar'): Promise<void> {
  await createNotification({
    userId,
    title: `Enrolled in ${courseTitle}`,
    titleAr: `تم التسجيل في ${courseTitleAr || courseTitle}`,
    message: `You have been enrolled in "${courseTitle}". Start learning now!`,
    messageAr: `تم تسجيلك في "${courseTitleAr || courseTitle}". ابدأ التعلم الآن!`,
    type: 'success',
    link: '/dashboard/courses',
    sendEmail: true,
    locale,
  });
}

/** Notify enrolled (or assigned) students that a new homework/quiz is available. */
export async function notifyStudentsNewQuiz(opts: {
  studentIds: string[];
  quizTitle: string;
  quizTitleAr?: string | null;
  courseTitle?: string | null;
  courseTitleAr?: string | null;
  courseId: string;
  lessonId: string;
  locale?: string;
}): Promise<void> {
  const locale = opts.locale || 'ar';
  const title = opts.quizTitle;
  const titleAr = opts.quizTitleAr || opts.quizTitle;
  const courseLabel = opts.courseTitle || '';
  const courseLabelAr = opts.courseTitleAr || opts.courseTitle || '';
  const link = `/learning/${opts.courseId}/quiz/${opts.lessonId}`;
  await Promise.all(
    opts.studentIds.map((userId) =>
      createNotification({
        userId,
        title: `New quiz: ${title}`,
        titleAr: `اختبار جديد: ${titleAr}`,
        message: courseLabel
          ? `A new quiz "${title}" is available in ${courseLabel}.`
          : `A new quiz "${title}" is available.`,
        messageAr: courseLabelAr
          ? `يتوفر اختبار جديد "${titleAr}" في ${courseLabelAr}.`
          : `يتوفر اختبار جديد "${titleAr}".`,
        type: 'new_quiz',
        link,
        sendEmail: false,
        locale,
      }).catch(() => undefined),
    ),
  );
}

export async function notifyOrderCompleted(userId: string, total: number, currency: string, locale = 'ar'): Promise<void> {
  await createNotification({
    userId,
    title: 'Order completed',
    titleAr: 'تم إتمام الطلب',
    message: `Your order has been completed. Total: ${currency} ${total}`,
    messageAr: `تم إتمام طلبك. الإجمالي: ${total} ${currency}`,
    type: 'success',
    link: '/dashboard/purchases',
    sendEmail: true,
    locale,
  });
}

export async function notifyCertificateIssued(userId: string, courseTitle: string, certNo: string, locale = 'ar'): Promise<void> {
  await createNotification({
    userId,
    title: 'Certificate issued',
    titleAr: 'تم إصدار الشهادة',
    message: `You earned a certificate for "${courseTitle}". Certificate #${certNo}`,
    messageAr: `حصلت على شهادة في "${courseTitle}". رقم الشهادة: ${certNo}`,
    type: 'success',
    link: '/dashboard/certificates',
    sendEmail: true,
    locale,
  });
}

export async function notifyNewMessage(userId: string, senderName: string, preview: string, locale = 'ar'): Promise<void> {
  await createNotification({
    userId,
    title: `New message from ${senderName}`,
    titleAr: `رسالة جديدة من ${senderName}`,
    message: preview,
    messageAr: preview,
    type: 'info',
    link: '/dashboard/messages',
    sendEmail: true,
    locale,
  });
}

export async function notifyAssignmentGraded(userId: string, assignmentTitle: string, grade: number, locale = 'ar'): Promise<void> {
  await createNotification({
    userId,
    title: 'Assignment graded',
    titleAr: 'تم تقييم الواجب',
    message: `Your assignment "${assignmentTitle}" has been graded: ${grade}`,
    messageAr: `تم تقييم واجبك "${assignmentTitle}": ${grade}`,
    type: 'info',
    link: '/dashboard/assignments',
    sendEmail: true,
    locale,
  });
}

export async function notifyExamResult(userId: string, examTitle: string, passed: boolean, score: number, locale = 'ar'): Promise<void> {
  await createNotification({
    userId,
    title: passed ? 'Exam passed' : 'Exam result',
    titleAr: passed ? 'نجحت في الامتحان' : 'نتيجة الامتحان',
    message: `"${examTitle}": ${passed ? 'Passed' : 'Did not pass'} (${score}%)`,
    messageAr: `"${examTitle}": ${passed ? 'نجحت' : 'لم تنجح'} (${score}%)`,
    type: passed ? 'success' : 'info',
    link: '/dashboard/exam-results',
    sendEmail: true,
    locale,
  });
}

export async function notifyInstructorApproved(userId: string, locale = 'ar'): Promise<void> {
  await createNotification({
    userId,
    title: 'Instructor account approved',
    titleAr: 'تم الموافقة على حساب المدرب',
    message: 'Your instructor account has been approved. You can now create courses.',
    messageAr: 'تمت الموافقة على حسابك كمدرب. يمكنك الآن إنشاء الدورات.',
    type: 'success',
    link: '/instructor-dashboard',
    sendEmail: true,
    locale,
  });
}

export async function notifyTeacherApproved(userId: string, locale = 'ar'): Promise<void> {
  await createNotification({
    userId,
    title: 'Teacher account approved',
    titleAr: 'تم الموافقة على حساب المدرس',
    message: 'Your teacher account has been approved.',
    messageAr: 'تمت الموافقة على حسابك كمدرس.',
    type: 'success',
    link: '/teacher-dashboard',
    sendEmail: true,
    locale,
  });
}

export async function notifyPayoutProcessed(userId: string, amount: number, currency: string, locale = 'ar'): Promise<void> {
  await createNotification({
    userId,
    title: 'Payout processed',
    titleAr: 'تم معالجة الدفع',
    message: `Your payout of ${currency} ${amount} has been processed.`,
    messageAr: `تم معالجة دفعتك بقيمة ${amount} ${currency}.`,
    type: 'success',
    link: '/instructor-dashboard',
    sendEmail: true,
    locale,
  });
}

export async function notifyParentChildGrade(parentId: string, childName: string, courseTitle: string, grade: number, locale = 'ar'): Promise<void> {
  await createNotification({
    userId: parentId,
    title: `${childName} received a grade`,
    titleAr: `حصل ${childName} على درجة`,
    message: `${childName} received ${grade} in ${courseTitle}`,
    messageAr: `حصل ${childName} على ${grade} في ${courseTitle}`,
    type: 'info',
    link: '/parent-dashboard/grades',
    sendEmail: true,
    locale,
  });
}

export async function notifyParentChildEnrollment(parentId: string, childName: string, courseTitle: string, locale = 'ar'): Promise<void> {
  await createNotification({
    userId: parentId,
    title: `${childName} enrolled in a course`,
    titleAr: `تسجيل ${childName} في دورة`,
    message: `${childName} has been enrolled in "${courseTitle}"`,
    messageAr: `تم تسجيل ${childName} في "${courseTitle}"`,
    type: 'info',
    link: '/parent-dashboard/children',
    sendEmail: true,
    locale,
  });
}

export async function notifyPaymentRequestApproved(userId: string, amount: number, locale = 'ar'): Promise<void> {
  await createNotification({
    userId,
    title: 'Payment request approved',
    titleAr: 'تمت الموافقة على طلب الدفع',
    message: `Your payment request of ${amount} has been approved.`,
    messageAr: `تمت الموافقة على طلب الدفع بقيمة ${amount}.`,
    type: 'success',
    link: '/dashboard',
    sendEmail: true,
    locale,
  });
}

export async function notifyPaymentRequestRejected(userId: string, reason?: string, locale = 'ar'): Promise<void> {
  await createNotification({
    userId,
    title: 'Payment request rejected',
    titleAr: 'تم رفض طلب الدفع',
    message: reason || 'Your payment request has been rejected.',
    messageAr: reason || 'تم رفض طلب الدفع.',
    type: 'error',
    link: '/dashboard',
    sendEmail: true,
    locale,
  });
}

export async function notifyAccessEndingSoonStudent(
  userId: string,
  label: string,
  labelAr: string,
  endsAt: Date,
  locale = 'ar'
): Promise<void> {
  const dateStr = endsAt.toLocaleDateString(locale === 'ar' ? 'ar-EG' : 'en-US');
  await createNotification({
    userId,
    title: 'Access ending soon',
    titleAr: 'ينتهي وصولك قريباً',
    message: `Your access to "${label}" ends on ${dateStr}. Renew to keep learning.`,
    messageAr: `ينتهي وصولك إلى "${labelAr}" في ${dateStr}. جدّد الاشتراك للاستمرار.`,
    type: 'access_ending_soon',
    link: '/dashboard/billing',
    sendEmail: false,
    locale,
  });
}

export async function notifyAccessEndingSoonAdmin(
  adminId: string,
  studentCount: number,
  earliestEndsAt: Date,
  locale = 'ar'
): Promise<void> {
  const dateStr = earliestEndsAt.toLocaleDateString(locale === 'ar' ? 'ar-EG' : 'en-US');
  await createNotification({
    userId: adminId,
    title: 'Students access ending soon',
    titleAr: 'طلاب ينتهي وصولهم قريباً',
    message: `${studentCount} student(s) have access ending soon (earliest: ${dateStr}).`,
    messageAr: `${studentCount} طالب(طلاب) ينتهي وصولهم قريباً (أقرب تاريخ: ${dateStr}).`,
    type: 'access_ending_soon_admin',
    link: '/admin/access-ending-soon',
    sendEmail: false,
    locale,
  });
}

function staffSubmissionLabels(kind: StaffSubmissionKind): {
  titleEn: string;
  titleAr: string;
  nounEn: string;
  nounAr: string;
} {
  switch (kind) {
    case 'assignment':
      return {
        titleEn: 'Student submitted an assignment',
        titleAr: 'طالب سلّم واجباً',
        nounEn: 'assignment',
        nounAr: 'الواجب',
      };
    case 'quiz':
      return {
        titleEn: 'Student submitted a quiz',
        titleAr: 'طالب سلّم اختباراً',
        nounEn: 'quiz',
        nounAr: 'الاختبار',
      };
    case 'mathapex_test':
      return {
        titleEn: 'Student submitted a test',
        titleAr: 'طالب سلّم اختباراً',
        nounEn: 'test',
        nounAr: 'الاختبار',
      };
    case 'comprehensive_exam':
      return {
        titleEn: 'Student submitted a comprehensive exam',
        titleAr: 'طالب سلّم امتحاناً شاملاً',
        nounEn: 'exam',
        nounAr: 'الامتحان',
      };
    case 'exam':
    default:
      return {
        titleEn: 'Student submitted an exam',
        titleAr: 'طالب سلّم امتحاناً',
        nounEn: 'exam',
        nounAr: 'الامتحان',
      };
  }
}

export async function notifyStaffStudentSubmission(opts: {
  recipientId: string;
  studentName: string;
  title: string;
  score?: number | null;
  kind: StaffSubmissionKind;
  link: string;
  locale?: string;
}): Promise<void> {
  const labels = staffSubmissionLabels(opts.kind);
  const scoreRounded =
    opts.score != null && Number.isFinite(Number(opts.score))
      ? Math.round(Number(opts.score) * 100) / 100
      : null;
  const scoreEn =
    scoreRounded != null
      ? ` — Result: ${scoreRounded}%`
      : opts.kind === 'assignment'
        ? ' — awaiting grade'
        : '';
  const scoreAr =
    scoreRounded != null
      ? ` — النتيجة: ${scoreRounded}%`
      : opts.kind === 'assignment'
        ? ' — بانتظار التصحيح'
        : '';
  await createNotification({
    userId: opts.recipientId,
    title: labels.titleEn,
    titleAr: labels.titleAr,
    message: `${opts.studentName} submitted ${labels.nounEn} "${opts.title}"${scoreEn}`,
    messageAr: `${opts.studentName} سلّم ${labels.nounAr} "${opts.title}"${scoreAr}`,
    type: opts.kind === 'assignment' ? 'assignment_submitted' : 'exam_submitted',
    link: opts.link,
    sendEmail: false,
    locale: opts.locale ?? 'ar',
  });
}

/**
 * Notify tenant ADMINs + TEACHERs/INSTRUCTORs (and optional course instructor)
 * that a student submitted work. Fire-and-forget safe: callers should .catch(() => {}).
 *
 * Uses params.tenantId directly (does not rely on AsyncLocalStorage tenant context),
 * so it works from deferred Promise chains after the request handler returns.
 */
export async function notifyAdminsAndInstructorOnSubmission(params: {
  tenantId: string | null | undefined;
  instructorId?: string | null;
  studentId: string;
  studentName: string;
  title: string;
  score?: number | null;
  kind: StaffSubmissionKind;
  adminLink?: string;
  instructorLink?: string;
  teacherLink?: string;
  locale?: string;
}): Promise<void> {
  let tenantId = params.tenantId || null;
  if (!tenantId && params.instructorId) {
    const instructor = await prisma.user.findUnique({
      where: { id: params.instructorId },
      select: { tenantId: true },
    });
    tenantId = instructor?.tenantId || null;
  }
  if (!tenantId) {
    const student = await prisma.user.findUnique({
      where: { id: params.studentId },
      select: { tenantId: true },
    });
    tenantId = student?.tenantId || null;
  }
  if (!tenantId) return;

  const recipients = new Map<string, string>();
  const adminLink = params.adminLink || '/admin/student-results';
  const instructorLink = params.instructorLink || '/instructor-dashboard/student-results';
  const teacherLink = params.teacherLink || '/teacher-dashboard/student-results';

  const staff = await prisma.user.findMany({
    where: {
      tenantId,
      role: { in: ['ADMIN', 'TEACHER', 'INSTRUCTOR'] },
      status: 'ACTIVE',
    },
    select: { id: true, role: true },
  });
  for (const user of staff) {
    if (user.role === 'ADMIN') recipients.set(user.id, adminLink);
    else if (user.role === 'TEACHER') recipients.set(user.id, teacherLink);
    else recipients.set(user.id, instructorLink);
  }
  if (params.instructorId) {
    const instructorUser = await prisma.user.findUnique({
      where: { id: params.instructorId },
      select: { id: true, role: true },
    });
    if (instructorUser) {
      const link =
        instructorUser.role === 'TEACHER'
          ? teacherLink
          : instructorUser.role === 'ADMIN'
            ? adminLink
            : instructorLink;
      recipients.set(instructorUser.id, link);
    }
  }
  recipients.delete(params.studentId);
  if (recipients.size === 0) return;

  await Promise.all(
    [...recipients.entries()].map(([recipientId, link]) =>
      notifyStaffStudentSubmission({
        recipientId,
        studentName: params.studentName,
        title: params.title,
        score: params.score,
        kind: params.kind,
        link,
        locale: params.locale,
      }).catch((err) => {
        console.error('[notifyAdminsAndInstructorOnSubmission] recipient failed', {
          recipientId,
          message: err instanceof Error ? err.message : String(err),
        });
      })
    )
  );
}

export async function resolveStudentDisplayName(studentId: string): Promise<string> {
  const user = await prisma.user.findUnique({
    where: { id: studentId },
    select: { name: true, email: true },
  });
  if (!user) return 'Student';
  return (user.name || '').trim() || user.email || 'Student';
}

