export type WeeklyActivityEvent = {
  eventType: string;
  occurredAt: Date;
  numericValue: number | null;
};

const DAY_LABELS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

export function getSundayWeekStart(value: Date = new Date()): Date {
  const start = new Date(value);
  start.setUTCHours(0, 0, 0, 0);
  start.setUTCDate(start.getUTCDate() - start.getUTCDay());
  return start;
}

export function buildWeeklyActivity(
  weekStart: Date,
  events: WeeklyActivityEvent[],
) {
  const start = getSundayWeekStart(weekStart);
  const end = new Date(start);
  end.setUTCDate(end.getUTCDate() + 7);

  const days = DAY_LABELS.map((label, index) => {
    const date = new Date(start);
    date.setUTCDate(date.getUTCDate() + index);
    return {
      date: date.toISOString().slice(0, 10),
      label,
      quizzesTaken: 0,
      examsTaken: 0,
      assignmentsCompleted: 0,
      liveSessionsAttended: 0,
      liveSessionAbsences: 0,
      averageGradePercent: null as number | null,
      gradeCount: 0,
      gradeTotal: 0,
    };
  });

  for (const event of events) {
    const occurredAt = new Date(event.occurredAt);
    if (occurredAt < start || occurredAt >= end) continue;
    const dayIndex = Math.floor((occurredAt.getTime() - start.getTime()) / 86_400_000);
    const day = days[dayIndex];
    if (!day) continue;

    if (event.eventType === "QUIZ_TAKEN") day.quizzesTaken += 1;
    if (event.eventType === "EXAM_TAKEN") day.examsTaken += 1;
    if (event.eventType === "ASSIGNMENT_COMPLETED") day.assignmentsCompleted += 1;
    if (event.eventType === "LIVE_SESSION_ATTENDED") day.liveSessionsAttended += 1;
    if (event.eventType === "LIVE_SESSION_ABSENT") day.liveSessionAbsences += 1;
    if (event.eventType === "GRADE_ACHIEVED" && event.numericValue !== null) {
      day.gradeCount += 1;
      day.gradeTotal += event.numericValue;
      day.averageGradePercent = Math.round((day.gradeTotal / day.gradeCount) * 10) / 10;
    }
  }

  const publicDays = days.map(({ gradeCount: _count, gradeTotal: _total, ...day }) => day);
  return {
    weekStart: start.toISOString(),
    weekEnd: end.toISOString(),
    days: publicDays,
    totals: {
      quizzesTaken: publicDays.reduce((sum, day) => sum + day.quizzesTaken, 0),
      examsTaken: publicDays.reduce((sum, day) => sum + day.examsTaken, 0),
      assignmentsCompleted: publicDays.reduce((sum, day) => sum + day.assignmentsCompleted, 0),
      liveSessionsAttended: publicDays.reduce((sum, day) => sum + day.liveSessionsAttended, 0),
      liveSessionAbsences: publicDays.reduce((sum, day) => sum + day.liveSessionAbsences, 0),
    },
  };
}
