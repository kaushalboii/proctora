import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { db, FieldValue, Timestamp } from '../utils/firebase';
import { requireAdmin, requireAuth, enforceRateLimit } from '../utils/auth';
import { writeAuditLog } from '../utils/audit';

const questionSchema = z.object({
  questionId: z.string().min(1),
  questionText: z.string().min(3),
  options: z.array(z.string().min(1)).length(4),
  correctAnswer: z.number().int().min(0).max(3),
  marks: z.number().positive(),
  explanation: z.string().optional().default(''),
  subject: z.string().optional().default('General'),
  topic: z.string().optional().default('General'),
  difficulty: z.enum(['easy', 'medium', 'hard']).optional().default('medium'),
  order: z.number().int().nonnegative().optional(),
});

const examSettingsSchema = z.object({
  maxAttempts: z.number().int().min(1).max(10).default(1),
  negativeMarking: z.number().min(0).max(5).default(0),
  randomizeQuestions: z.boolean().default(false),
  resultPublication: z.enum(['immediate', 'manual']).default('manual'),
  showAnswersAfterPublish: z.boolean().default(true),
});

const createExamSchema = z.object({
  title: z.string().trim().min(3).max(160),
  description: z.string().trim().min(5).max(2000),
  subject: z.string().trim().min(2).max(100),
  department: z.string().trim().min(2).max(100),
  instructions: z.string().trim().max(4000).default(''),
  duration: z.number().int().min(1).max(480),
  totalMarks: z.number().positive(),
  passingMarks: z.number().nonnegative(),
  startTime: z.string().datetime(),
  endTime: z.string().datetime(),
  status: z.enum(['draft', 'published']).default('draft'),
  assignmentMode: z.enum(['all', 'selected', 'department']).default('all'),
  assignedStudentIds: z.array(z.string()).default([]),
  assignedDepartments: z.array(z.string()).default([]),
  settings: examSettingsSchema,
  questions: z.array(questionSchema).default([]),
});

const updateExamSchema = createExamSchema.partial().extend({
  examId: z.string().min(1),
});

function deterministicShuffle<T>(items: T[], seedInput: string): T[] {
  const arr = [...items];
  let seed = 0;
  for (let i = 0; i < seedInput.length; i += 1) {
    seed = (seed * 31 + seedInput.charCodeAt(i)) >>> 0;
  }
  for (let i = arr.length - 1; i > 0; i -= 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

export const createExam = onCall(async (request) => {
  const adminCtx = await requireAdmin(request);
  const parsed = createExamSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid examination payload.', parsed.error.flatten());
  }

  const data = parsed.data;
  const startMs = Date.parse(data.startTime);
  const endMs = Date.parse(data.endTime);
  if (endMs <= startMs) {
    throw new HttpsError('invalid-argument', 'Examination end time must be after start time.');
  }
  if (data.passingMarks > data.totalMarks) {
    throw new HttpsError('invalid-argument', 'Passing marks cannot exceed total marks.');
  }
  if (data.status === 'published' && data.questions.length === 0) {
    throw new HttpsError('failed-precondition', 'Cannot publish an examination with zero questions.');
  }

  const examRef = db.collection('exams').doc();
  const batch = db.batch();

  batch.set(examRef, {
    examId: examRef.id,
    title: data.title,
    description: data.description,
    subject: data.subject,
    department: data.department,
    instructions: data.instructions,
    duration: data.duration,
    totalMarks: data.totalMarks,
    passingMarks: data.passingMarks,
    questionCount: data.questions.length,
    startTime: Timestamp.fromMillis(startMs),
    endTime: Timestamp.fromMillis(endMs),
    status: data.status,
    assignmentMode: data.assignmentMode,
    assignedStudentIds: data.assignedStudentIds,
    assignedDepartments: data.assignedDepartments,
    settings: data.settings,
    createdBy: adminCtx.uid,
    resultsPublished: data.settings.resultPublication === 'immediate',
    createdAt: FieldValue.serverTimestamp(),
    updatedAt: FieldValue.serverTimestamp(),
  });

  data.questions.forEach((q, idx) => {
    const qRef = examRef.collection('privateQuestions').doc(q.questionId);
    batch.set(qRef, {
      ...q,
      order: q.order ?? idx,
      updatedAt: FieldValue.serverTimestamp(),
    });
  });

  await batch.commit();
  await writeAuditLog({
    actorUid: adminCtx.uid,
    actorRole: 'admin',
    action: 'EXAM_CREATED',
    targetType: 'exam',
    targetId: examRef.id,
    metadata: { title: data.title, status: data.status, questionCount: data.questions.length },
  });

  return { ok: true, examId: examRef.id };
});

export const updateExam = onCall(async (request) => {
  const adminCtx = await requireAdmin(request);
  const parsed = updateExamSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid update payload.', parsed.error.flatten());
  }

  const { examId, questions, startTime, endTime, ...rest } = parsed.data;
  const examRef = db.collection('exams').doc(examId);
  const examSnap = await examRef.get();
  if (!examSnap.exists) {
    throw new HttpsError('not-found', 'Examination not found.');
  }

  const updates: Record<string, unknown> = {
    ...rest,
    updatedAt: FieldValue.serverTimestamp(),
  };

  if (startTime) updates.startTime = Timestamp.fromMillis(Date.parse(startTime));
  if (endTime) updates.endTime = Timestamp.fromMillis(Date.parse(endTime));
  if (questions) {
    updates.questionCount = questions.length;
    const existingQs = await examRef.collection('privateQuestions').get();
    const batch = db.batch();
    existingQs.docs.forEach((doc) => batch.delete(doc.ref));
    questions.forEach((q, idx) => {
      batch.set(examRef.collection('privateQuestions').doc(q.questionId), {
        ...q,
        order: q.order ?? idx,
        updatedAt: FieldValue.serverTimestamp(),
      });
    });
    batch.update(examRef, updates);
    await batch.commit();
  } else {
    await examRef.update(updates);
  }

  await writeAuditLog({
    actorUid: adminCtx.uid,
    actorRole: 'admin',
    action: 'EXAM_UPDATED',
    targetType: 'exam',
    targetId: examId,
  });

  return { ok: true, examId };
});

export const publishExam = onCall(async (request) => {
  const adminCtx = await requireAdmin(request);
  const schema = z.object({
    examId: z.string().min(1),
    status: z.enum(['published', 'archived', 'draft']).default('published'),
  });
  const parsed = schema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid publish payload.');
  }

  const { examId, status } = parsed.data;
  const examRef = db.collection('exams').doc(examId);
  const examSnap = await examRef.get();
  if (!examSnap.exists) {
    throw new HttpsError('not-found', 'Examination not found.');
  }

  if (status === 'published') {
    const qSnap = await examRef.collection('privateQuestions').limit(1).get();
    if (qSnap.empty) {
      throw new HttpsError('failed-precondition', 'Add at least one question before publishing.');
    }
  }

  await examRef.update({ status, updatedAt: FieldValue.serverTimestamp() });
  await writeAuditLog({
    actorUid: adminCtx.uid,
    actorRole: 'admin',
    action: 'EXAM_STATUS_CHANGED',
    targetType: 'exam',
    targetId: examId,
    metadata: { status },
  });

  return { ok: true, examId, status };
});

export const startExam = onCall(async (request) => {
  const ctx = await requireAuth(request);
  await enforceRateLimit(ctx.uid, 'startExam', 20);

  const parsed = z.object({ examId: z.string().min(1) }).safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'examId is required.');
  }

  const { examId } = parsed.data;
  const examSnap = await db.collection('exams').doc(examId).get();
  if (!examSnap.exists) {
    throw new HttpsError('not-found', 'Examination not found.');
  }
  const exam = examSnap.data()!;
  if (!['published', 'active'].includes(exam.status)) {
    throw new HttpsError('failed-precondition', 'This examination is not currently available.');
  }

  const userSnap = await db.collection('users').doc(ctx.uid).get();
  const userDept = userSnap.data()?.department ?? '';
  const assigned =
    exam.assignmentMode === 'all' ||
    (exam.assignmentMode === 'selected' && (exam.assignedStudentIds ?? []).includes(ctx.uid)) ||
    (exam.assignmentMode === 'department' && (exam.assignedDepartments ?? []).includes(userDept));

  if (!assigned) {
    throw new HttpsError('permission-denied', 'You are not assigned to this examination.');
  }

  const nowMs = Date.now();
  const startMs = exam.startTime.toMillis();
  const endMs = exam.endTime.toMillis();
  if (nowMs < startMs) {
    throw new HttpsError('failed-precondition', 'This examination has not started yet.');
  }
  if (nowMs >= endMs) {
    throw new HttpsError('deadline-exceeded', 'The examination window has closed.');
  }

  const attemptsQuery = await db
    .collection('examAttempts')
    .where('examId', '==', examId)
    .where('studentId', '==', ctx.uid)
    .get();

  const inProgress = attemptsQuery.docs.find((d) => d.data().status === 'in_progress');
  if (inProgress) {
    const data = inProgress.data();
    if (nowMs < data.deadline.toMillis()) {
      return {
        ok: true,
        attemptId: inProgress.id,
        resumed: true,
        deadlineMs: data.deadline.toMillis(),
      };
    }
  }

  const maxAttempts = exam.settings?.maxAttempts ?? 1;
  if (attemptsQuery.size >= maxAttempts) {
    throw new HttpsError('failed-precondition', 'Maximum number of allowed attempts reached.');
  }

  const durationMs = Number(exam.duration) * 60 * 1000;
  const deadlineMs = Math.min(nowMs + durationMs, endMs);

  const attemptRef = db.collection('examAttempts').doc();
  await attemptRef.set({
    attemptId: attemptRef.id,
    examId,
    studentId: ctx.uid,
    startedAt: FieldValue.serverTimestamp(),
    deadline: Timestamp.fromMillis(deadlineMs),
    status: 'in_progress',
    answers: {},
    flaggedQuestionIds: [],
    lastSavedAt: FieldValue.serverTimestamp(),
  });

  await writeAuditLog({
    actorUid: ctx.uid,
    actorRole: ctx.role,
    action: 'EXAM_ATTEMPT_STARTED',
    targetType: 'examAttempt',
    targetId: attemptRef.id,
    metadata: { examId, deadlineMs },
  });

  return {
    ok: true,
    attemptId: attemptRef.id,
    resumed: false,
    deadlineMs,
  };
});

export const getExamQuestions = onCall(async (request) => {
  const ctx = await requireAuth(request);
  const parsed = z.object({ attemptId: z.string().min(1) }).safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'attemptId is required.');
  }

  const { attemptId } = parsed.data;
  const attemptSnap = await db.collection('examAttempts').doc(attemptId).get();
  if (!attemptSnap.exists) {
    throw new HttpsError('not-found', 'Attempt not found.');
  }

  const attempt = attemptSnap.data()!;
  if (attempt.studentId !== ctx.uid && ctx.role !== 'admin') {
    throw new HttpsError('permission-denied', 'Unauthorized attempt access.');
  }

  const examSnap = await db.collection('exams').doc(attempt.examId).get();
  if (!examSnap.exists) {
    throw new HttpsError('not-found', 'Examination not found.');
  }
  const exam = examSnap.data()!;

  const qSnap = await examSnap.ref.collection('privateQuestions').orderBy('order', 'asc').get();
  // Strip correctAnswer and explanation before returning to student client
  let sanitized = qSnap.docs.map((doc) => {
    const q = doc.data();
    return {
      questionId: q.questionId ?? doc.id,
      questionText: q.questionText,
      options: q.options,
      marks: q.marks,
      subject: q.subject,
      topic: q.topic,
      difficulty: q.difficulty,
      order: q.order ?? 0,
    };
  });

  if (exam.settings?.randomizeQuestions && ctx.role !== 'admin') {
    sanitized = deterministicShuffle(sanitized, attemptId);
  }

  const nowMs = Date.now();
  const deadlineMs = attempt.deadline.toMillis();

  return {
    ok: true,
    attempt: {
      attemptId: attempt.attemptId,
      examId: attempt.examId,
      status: attempt.status,
      deadlineMs,
      serverNowMs: nowMs,
      remainingSeconds: Math.max(0, Math.floor((deadlineMs - nowMs) / 1000)),
      answers: attempt.answers ?? {},
      flaggedQuestionIds: attempt.flaggedQuestionIds ?? [],
    },
    exam: {
      examId: exam.examId,
      title: exam.title,
      subject: exam.subject,
      duration: exam.duration,
      totalMarks: exam.totalMarks,
      instructions: exam.instructions,
    },
    questions: sanitized,
  };
});
