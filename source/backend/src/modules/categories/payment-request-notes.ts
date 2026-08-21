/** Parsed from PaymentRequest.notes for chapter / lesson / category bundle / manual payment rows */
export function parsePaymentRequestNotesMeta(notes: string | null): {
  kind?: string;
  chapterId?: string;
  lessonId?: string;
  courseId?: string;
  categoryId?: string;
  courseIds?: string[];
  globalPlanId?: string;
  planName?: string;
  paymentMethod?: string;
  referenceCode?: string;
  receiptUrl?: string;
} | null {
  if (!notes?.trim()) return null;
  try {
    const o = JSON.parse(notes) as Record<string, unknown>;
    if (o && typeof o === 'object') {
      if (
        typeof o.kind === 'string' ||
        typeof o.paymentMethod === 'string' ||
        typeof o.referenceCode === 'string' ||
        typeof o.receiptUrl === 'string'
      ) {
        return o as {
          kind?: string;
          chapterId?: string;
          lessonId?: string;
          courseId?: string;
          categoryId?: string;
          courseIds?: string[];
          globalPlanId?: string;
          planName?: string;
          paymentMethod?: string;
          referenceCode?: string;
          receiptUrl?: string;
        };
      }
    }
  } catch {
    /* plain-text notes */
  }
  return null;
}
