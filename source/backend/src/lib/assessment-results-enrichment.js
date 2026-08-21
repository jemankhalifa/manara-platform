/**
 * Helpers for listAssessmentResults enrichment (course exams + AssessmentAttempt).
 */

function parseIncludeAnswers(query) {
  const raw = query?.includeAnswers;
  if (raw === true || raw === 1) return true;
  if (typeof raw === 'string') {
    const v = raw.trim().toLowerCase();
    return v === '1' || v === 'true' || v === 'yes';
  }
  return false;
}

function resolveCorrectAnswerLabel(q) {
  if (!q) return null;
  const raw = q.correctAnswer != null ? String(q.correctAnswer) : '';
  if (q.options) {
    try {
      const opts = typeof q.options === 'string' ? JSON.parse(q.options) : q.options;
      if (Array.isArray(opts) && opts.length) {
        if (raw === 'msa' || String(q.type || '') === 'multiple_short_answer') {
          const accepted = opts
            .filter((o) => o && o.isCorrect !== false)
            .map((o) => String(o.textAr || o.text || o.textEn || '').trim())
            .filter(Boolean);
          if (accepted.length) return accepted.join(' | ');
        }
        const byId = opts.find((o) => String(o.id) === raw);
        if (byId) return String(byId.textAr || byId.text || byId.textEn || raw);
        const correctOpts = opts.filter((o) => o && o.isCorrect === true);
        if (correctOpts.length) {
          return correctOpts
            .map((o) => String(o.textAr || o.text || o.textEn || o.id || '').trim())
            .filter(Boolean)
            .join(' | ');
        }
      }
    } catch {
      /* ignore */
    }
  }
  return raw || null;
}

function mapGradedEntry(questionId, g, questionsById, timingsById) {
  const q = questionsById?.get(questionId);
  let timeSpentSec =
    g?.timeSpentSec != null && Number.isFinite(Number(g.timeSpentSec))
      ? Math.max(0, Math.round(Number(g.timeSpentSec)))
      : g?.timeSpent != null && Number.isFinite(Number(g.timeSpent))
        ? Math.max(0, Math.round(Number(g.timeSpent)))
        : null;
  if (timeSpentSec == null && timingsById && typeof timingsById === 'object') {
    const fromTimings = timingsById[questionId];
    if (fromTimings != null && Number.isFinite(Number(fromTimings))) {
      timeSpentSec = Math.max(0, Math.round(Number(fromTimings)));
    }
  }
  return {
    questionId,
    studentAnswer: g?.answer ?? null,
    correct: g?.correct === true,
    questionText: q?.question ?? q?.questionAr ?? null,
    correctAnswer: resolveCorrectAnswerLabel(q),
    timeSpentSec,
  };
}

function parseExamContentMeta(content, opts = {}) {
  const includeAnswers = !!opts.includeAnswers;
  const questionsById = opts.questionsById instanceof Map ? opts.questionsById : null;
  let startedAt = null;
  let answeredCount = null;
  let correctCount = null;
  let wrongCount = null;
  let attempts = null;
  let answerDetail = undefined;
  try {
    const parsed = content ? JSON.parse(content) : null;
    if (!parsed || typeof parsed !== 'object') {
      return { startedAt, answeredCount, correctCount, wrongCount, attempts, answerDetail };
    }
    if (parsed.startedAt) {
      const d = new Date(parsed.startedAt);
      if (!Number.isNaN(d.getTime())) startedAt = d;
    }
    if (parsed.attempts != null && Number.isFinite(Number(parsed.attempts))) {
      attempts = Number(parsed.attempts);
    }
    if (parsed.graded && typeof parsed.graded === 'object') {
      const entries = Object.entries(parsed.graded);
      answeredCount = entries.filter(([, g]) => g && g.answer != null && String(g.answer).length > 0).length;
      correctCount = entries.filter(([, g]) => g && g.correct === true).length;
      wrongCount = entries.filter(([, g]) => g && g.correct === false).length;
      if (includeAnswers) {
        const timingsFromContent =
          parsed.questionTimings && typeof parsed.questionTimings === 'object' && !Array.isArray(parsed.questionTimings)
            ? parsed.questionTimings
            : {};
        answerDetail = entries.map(([questionId, g]) =>
          mapGradedEntry(questionId, g, questionsById, timingsFromContent),
        );
      }
    }
  } catch (_) {
    /* ignore malformed content */
  }
  return { startedAt, answeredCount, correctCount, wrongCount, attempts, answerDetail };
}

function buildAnswerDetailFromAnswersJson(answersJson, questionsById) {
  if (!answersJson) return undefined;
  let parsed;
  try {
    parsed = typeof answersJson === 'string' ? JSON.parse(answersJson) : answersJson;
  } catch {
    return undefined;
  }
  if (!parsed || typeof parsed !== 'object') return undefined;

  const timingsFromJson =
    parsed.questionTimings && typeof parsed.questionTimings === 'object' && !Array.isArray(parsed.questionTimings)
      ? parsed.questionTimings
      : {};

  // Shape from course exam / quiz finish: { answers, graded }
  if (parsed.graded && typeof parsed.graded === 'object') {
    return Object.entries(parsed.graded).map(([questionId, g]) =>
      mapGradedEntry(questionId, g, questionsById, timingsFromJson),
    );
  }

  // Plain map of questionId -> answer
  const answersMap =
    parsed.answers && typeof parsed.answers === 'object' && !Array.isArray(parsed.answers)
      ? parsed.answers
      : !Array.isArray(parsed)
        ? parsed
        : null;

  if (answersMap && typeof answersMap === 'object' && !Array.isArray(answersMap)) {
    // Skip scorePercent-only payloads from old quiz finishes
    if (
      Object.keys(answersMap).every((k) =>
        ['scorePercent', 'history', 'startedAt', 'questionTimings'].includes(k),
      )
    ) {
      return undefined;
    }
    const timings =
      parsed.questionTimings && typeof parsed.questionTimings === 'object'
        ? parsed.questionTimings
        : {};
    const ids = questionsById?.size ? [...questionsById.keys()] : Object.keys(answersMap);
    return ids
      .filter((id) => !['scorePercent', 'history', 'startedAt', 'questionTimings', 'graded', 'answers'].includes(id))
      .map((questionId) => {
        const q = questionsById?.get(questionId);
        const studentAnswer = answersMap[questionId] ?? null;
        let correct = null;
        if (q?.correctAnswer != null && studentAnswer != null) {
          correct =
            String(studentAnswer).trim().toLowerCase() ===
            String(q.correctAnswer).trim().toLowerCase();
        }
        const timeRaw = timings[questionId];
        return {
          questionId,
          studentAnswer,
          correct,
          questionText: q?.question ?? q?.questionAr ?? null,
          correctAnswer: resolveCorrectAnswerLabel(q),
          timeSpentSec:
            timeRaw != null && Number.isFinite(Number(timeRaw))
              ? Math.max(0, Math.round(Number(timeRaw)))
              : null,
        };
      });
  }

  // Array of { questionId, answer }
  if (Array.isArray(parsed)) {
    return parsed.map((row) => {
      const questionId = String(row?.questionId ?? row?.id ?? '');
      const q = questionsById?.get(questionId);
      const studentAnswer = row?.answer ?? row?.studentAnswer ?? null;
      let correct = row?.correct ?? null;
      if (correct == null && q?.correctAnswer != null && studentAnswer != null) {
        correct =
          String(studentAnswer).trim().toLowerCase() ===
          String(q.correctAnswer).trim().toLowerCase();
      }
      const timeRaw = row?.timeSpentSec ?? row?.timeSpent ?? timingsFromJson[questionId];
      return {
        questionId,
        studentAnswer,
        correct: correct === true,
        questionText: q?.question ?? q?.questionAr ?? row?.questionText ?? null,
        correctAnswer: resolveCorrectAnswerLabel(q) ?? row?.correctAnswer ?? null,
        timeSpentSec:
          timeRaw != null && Number.isFinite(Number(timeRaw))
            ? Math.max(0, Math.round(Number(timeRaw)))
            : null,
      };
    });
  }

  return undefined;
}

async function loadQuestionsByAssignmentIds(prisma, assignmentIds) {
  const map = new Map();
  const ids = [...new Set((assignmentIds || []).filter(Boolean))];
  if (!ids.length) return map;
  const questions = await prisma.courseAssignmentQuestion.findMany({
    where: { assignmentId: { in: ids } },
    select: {
      id: true,
      assignmentId: true,
      question: true,
      questionAr: true,
      correctAnswer: true,
      options: true,
      type: true,
    },
  });
  for (const q of questions) {
    let byAssign = map.get(q.assignmentId);
    if (!byAssign) {
      byAssign = new Map();
      map.set(q.assignmentId, byAssign);
    }
    byAssign.set(q.id, q);
  }
  return map;
}

async function loadQuestionsByComprehensiveExamIds(prisma, examIds) {
  const map = new Map();
  const ids = [...new Set((examIds || []).filter(Boolean))];
  if (!ids.length) return map;
  const questions = await prisma.comprehensiveExamQuestion.findMany({
    where: { comprehensiveExamId: { in: ids } },
    select: {
      id: true,
      comprehensiveExamId: true,
      question: true,
      questionAr: true,
      correctAnswer: true,
      options: true,
      type: true,
      order: true,
    },
  });
  for (const q of questions) {
    let byExam = map.get(q.comprehensiveExamId);
    if (!byExam) {
      byExam = new Map();
      map.set(q.comprehensiveExamId, byExam);
    }
    byExam.set(q.id, q);
  }
  return map;
}

/** Load quiz questions keyed by lessonId (Quiz table + lesson content fallback). */
async function loadQuestionsByLessonIds(prisma, lessonIds) {
  const map = new Map();
  const ids = [...new Set((lessonIds || []).filter(Boolean))];
  if (!ids.length) return map;

  const [quizRows, lessons] = await Promise.all([
    prisma.quiz.findMany({
      where: { lessonId: { in: ids } },
      orderBy: { order: 'asc' },
      select: {
        id: true,
        lessonId: true,
        question: true,
        questionAr: true,
        correctAnswer: true,
        options: true,
        type: true,
        order: true,
      },
    }),
    prisma.lesson.findMany({
      where: { id: { in: ids } },
      select: { id: true, type: true, content: true, attachedQuiz: true },
    }),
  ]);

  for (const q of quizRows) {
    if (!q.lessonId) continue;
    let byLesson = map.get(q.lessonId);
    if (!byLesson) {
      byLesson = new Map();
      map.set(q.lessonId, byLesson);
    }
    byLesson.set(q.id, {
      id: q.id,
      question: q.question,
      questionAr: q.questionAr,
      correctAnswer: q.correctAnswer,
      options: q.options,
      type: q.type,
      order: q.order,
    });
  }

  for (const lesson of lessons) {
    let byLesson = map.get(lesson.id);
    if (!byLesson) {
      byLesson = new Map();
      map.set(lesson.id, byLesson);
    }
    const source = lesson.type === 'QUIZ' ? lesson.content : lesson.attachedQuiz || lesson.content;
    if (!source) continue;
    try {
      const parsed = JSON.parse(source);
      const questions = Array.isArray(parsed?.questions) ? parsed.questions : [];
      questions.forEach((q, i) => {
        const qid = String(q.id || `q-${i}`);
        if (byLesson.has(qid)) return;
        const opts = Array.isArray(q.options) ? q.options : [];
        const correctOpt = opts.find((o) => o.isCorrect) || opts[0];
        byLesson.set(qid, {
          id: qid,
          question: q.question || q.questionAr || '',
          questionAr: q.questionAr || null,
          correctAnswer: correctOpt
            ? String(correctOpt.id ?? correctOpt.textAr ?? correctOpt.text ?? '')
            : String(q.correctAnswer || q.correctAnswerText || ''),
          options: opts,
          type: q.type || 'multiple_choice',
          order: i,
        });
      });
    } catch {
      /* ignore */
    }
  }
  return map;
}

/** Build answerDetail from per-question QuizAttempt rows for a lesson session. */
function buildAnswerDetailFromQuizAttempts(attempts, questionsById) {
  if (!Array.isArray(attempts) || !attempts.length) return undefined;
  return attempts.map((a) => {
    const quiz = a.quiz;
    const questionId = String(quiz?.id || a.quizId || '');
    const q = questionsById?.get(questionId);
    return {
      questionId,
      studentAnswer: a.answer ?? null,
      correct: a.isCorrect === true,
      questionText: q?.question ?? q?.questionAr ?? quiz?.questionAr ?? quiz?.question ?? null,
      correctAnswer: q?.correctAnswer ?? quiz?.correctAnswer ?? null,
      timeSpentSec: null,
    };
  });
}

function sumQuestionTimingsSec(timings) {
  if (!timings || typeof timings !== 'object' || Array.isArray(timings)) return 0;
  let sum = 0;
  for (const v of Object.values(timings)) {
    const n = Number(v);
    if (Number.isFinite(n) && n > 0) sum += n;
  }
  return Math.max(0, Math.round(sum));
}

function parseAnswersJsonObject(answersJson) {
  if (!answersJson) return null;
  try {
    const parsed = typeof answersJson === 'string' ? JSON.parse(answersJson) : answersJson;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * Recover startedAt / timeTaken when startedAt was not persisted.
 * Prefers explicit startedAt, then answersJson.startedAt, then submittedAt - sum(questionTimings).
 */
function recoverAttemptTiming(answersJson, startedAt, submittedAt) {
  let start = null;
  if (startedAt) {
    const d = startedAt instanceof Date ? startedAt : new Date(startedAt);
    if (!Number.isNaN(d.getTime())) start = d;
  }
  const end = submittedAt
    ? submittedAt instanceof Date
      ? submittedAt
      : new Date(submittedAt)
    : null;
  const endValid = end && !Number.isNaN(end.getTime()) ? end : null;
  const parsed = parseAnswersJsonObject(answersJson);
  if (!start && parsed?.startedAt) {
    const d = new Date(parsed.startedAt);
    if (!Number.isNaN(d.getTime())) start = d;
  }
  const timingsSum = sumQuestionTimingsSec(parsed?.questionTimings);
  if (!start && endValid && timingsSum > 0) {
    start = new Date(endValid.getTime() - timingsSum * 1000);
  }
  let timeTaken = null;
  if (start && endValid && endValid.getTime() >= start.getTime()) {
    timeTaken = Math.round((endValid.getTime() - start.getTime()) / 1000);
  } else if (timingsSum > 0) {
    timeTaken = timingsSum;
  }
  return {
    startedAt: start,
    endedAt: endValid,
    timeTaken,
    timingsSum,
  };
}

function answersJsonLooksScoreOnly(answersJson) {
  const parsed = parseAnswersJsonObject(answersJson);
  if (!parsed) return true;
  if (parsed.graded && typeof parsed.graded === 'object') return false;
  if (parsed.answers && typeof parsed.answers === 'object' && !Array.isArray(parsed.answers)) {
    const keys = Object.keys(parsed.answers);
    if (keys.some((k) => !['scorePercent', 'history', 'startedAt', 'questionTimings'].includes(k))) {
      return false;
    }
  }
  if (Array.isArray(parsed) && parsed.length) return false;
  return true;
}

/**
 * Aggregate per-question correct/wrong counts from many attempt answer payloads.
 * @returns {Array<{ questionId, questionText, correctAnswer, correctCount, wrongCount, unansweredCount, totalAttempts, avgTimeSpentSec }>}
 */
function aggregateQuestionAnalysis(attempts, questionsById) {
  const stats = new Map();
  const ensure = (questionId) => {
    const id = String(questionId);
    let row = stats.get(id);
    if (!row) {
      const q = questionsById?.get(id);
      row = {
        questionId: id,
        questionText: q?.question ?? q?.questionAr ?? null,
        correctAnswer: resolveCorrectAnswerLabel(q),
        order: typeof q?.order === 'number' ? q.order : Number.MAX_SAFE_INTEGER,
        correctCount: 0,
        wrongCount: 0,
        unansweredCount: 0,
        totalAttempts: 0,
        timeSum: 0,
        timeSamples: 0,
      };
      stats.set(id, row);
    }
    return row;
  };

  if (questionsById?.size) {
    for (const id of questionsById.keys()) ensure(id);
  }

  for (const attempt of attempts || []) {
    const detail = buildAnswerDetailFromAnswersJson(attempt?.answersJson ?? attempt?.answers, questionsById);
    if (!detail?.length) continue;
    for (const d of detail) {
      const row = ensure(d.questionId);
      row.totalAttempts += 1;
      if (!row.questionText && d.questionText) row.questionText = d.questionText;
      if (!row.correctAnswer && d.correctAnswer) row.correctAnswer = d.correctAnswer;
      if (d.studentAnswer == null || String(d.studentAnswer).trim() === '') {
        row.unansweredCount += 1;
      } else if (d.correct === true) {
        row.correctCount += 1;
      } else {
        row.wrongCount += 1;
      }
      if (d.timeSpentSec != null && Number.isFinite(Number(d.timeSpentSec))) {
        row.timeSum += Math.max(0, Number(d.timeSpentSec));
        row.timeSamples += 1;
      }
    }
  }

  return [...stats.values()]
    .sort((a, b) => a.order - b.order || String(a.questionId).localeCompare(String(b.questionId)))
    .map((row, index) => ({
      questionId: row.questionId,
      questionNumber: index + 1,
      questionText: row.questionText,
      correctAnswer: row.correctAnswer,
      correctCount: row.correctCount,
      wrongCount: row.wrongCount,
      unansweredCount: row.unansweredCount,
      totalAttempts: row.totalAttempts,
      avgTimeSpentSec:
        row.timeSamples > 0 ? Math.round(row.timeSum / row.timeSamples) : null,
    }));
}

module.exports = {
  parseIncludeAnswers,
  parseExamContentMeta,
  buildAnswerDetailFromAnswersJson,
  loadQuestionsByAssignmentIds,
  loadQuestionsByComprehensiveExamIds,
  loadQuestionsByLessonIds,
  buildAnswerDetailFromQuizAttempts,
  sumQuestionTimingsSec,
  recoverAttemptTiming,
  answersJsonLooksScoreOnly,
  parseAnswersJsonObject,
  aggregateQuestionAnalysis,
  resolveCorrectAnswerLabel,
};
