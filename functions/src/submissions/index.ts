import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { z } from 'zod';
import { db, FieldValue, Timestamp } from '../utils/firebase';
import { requireAuth, enforceRateLimit } from '../utils/auth';
import { writeAuditLog } from '../utils/audit';
import { evaluateSubmissionCore } from '../results';

const saveAnswersSchema = z.object({
  attemptId: z.string().min(1),
  answers: z.record(z.string(), z.number().int().min(0).max(3)),
  flaggedQuestionIds: z.array(z.string()).default([]),
});

const submitSchema = z.object({
  attemptId: z.string().min(1),
  answers: z.record(z.string(), z.number().int().min(0).max(3)).optional(),
});

export const saveExamAnswers = onCall(async (request) => {
  const ctx = await requireAuth(request);
  await enforceRateLimit(ctx.uid, 'saveExamAnswers', 120);

  const parsed = saveAnswersSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid answers payload.');
  }

  const { attemptId, answers, flaggedQuestionIds } = parsed.data;
  const attemptRef = db.collection('examAttempts').doc(attemptId);

  await db.runTransaction(async (tx) => {
    const snap = await tx.get(attemptRef);
    if (!snap.exists) {
      throw new HttpsError('not-found', 'Examination attempt not found.');
    }
    const attempt = snap.data()!;
    if (attempt.studentId !== ctx.uid) {
      throw new HttpsError('permission-denied', 'Cannot modify another student attempt.');
    }
    if (attempt.status !== 'in_progress') {
      throw new HttpsError('failed-precondition', 'Attempt has already been submitted.');
    }
    const nowMs = Date.now();
    if (nowMs > attempt.deadline.toMillis() + 5000) {
      throw new HttpsError('deadline-exceeded', 'Server examination deadline has expired.');
    }

    tx.update(attemptRef, {
      answers,
      flaggedQuestionIds,
      lastSavedAt: FieldValue.serverTimestamp(),
    });
  });

  return { ok: true, savedAtMs: Date.now() };
});

export async function finalizeAndEvaluateAttempt(
  attemptId: string,
  actorUid: string,
  overrideAnswers?: Record<string, number>,
  isAutoSubmit = false
): Promise<{ submissionId: string; resultId: string; alreadySubmitted: boolean }> {
  const attemptRef = db.collection('examAttempts').doc(attemptId);

  const txResult = await db.runTransaction(async (tx) => {
    const attemptSnap = await tx.get(attemptRef);
    if (!attemptSnap.exists) {
      throw new HttpsError('not-found', 'Attempt not found.');
    }
    const attempt = attemptSnap.data()!;

    // Idempotency: return existing submission if already submitted
    if (attempt.status === 'submitted' || attempt.status === 'auto_submitted') {
      return {
        alreadySubmitted: true,
        submissionId: attempt.submissionId as string,
        examId: attempt.examId as string,
        studentId: attempt.studentId as string,
        answers: (attempt.answers ?? {}) as Record<string, number>,
      };
    }

    const nowMs = Date.now();
    const deadlineMs = attempt.deadline.toMillis();
    // Allow small 15s network grace for manual submit right at 00:00, reject late manual submissions
    if (!isAutoSubmit && nowMs > deadlineMs + 15000) {
      throw new HttpsError('deadline-exceeded', 'Submission rejected: server deadline expired.');
    }

    const finalAnswers = overrideAnswers ?? attempt.answers ?? {};
    const submissionRef = db.collection('submissions').doc();
    const nextStatus = isAutoSubmit ? 'auto_submitted' : 'submitted';

    tx.update(attemptRef, {
      status: nextStatus,
      answers: finalAnswers,
      submissionId: submissionRef.id,
      submittedAt: FieldValue.serverTimestamp(),
    });

    tx.set(submissionRef, {
      submissionId: submissionRef.id,
      attemptId,
      examId: attempt.examId,
      studentId: attempt.studentId,
      answers: finalAnswers,
      evaluationStatus: 'pending',
      isAutoSubmit,
      submittedAt: FieldValue.serverTimestamp(),
    });

    return {
      alreadySubmitted: false,
      submissionId: submissionRef.id,
      examId: attempt.examId as string,
      studentId: attempt.studentId as string,
      answers: finalAnswers as Record<string, number>,
    };
  });

  if (txResult.alreadySubmitted) {
    const existingResult = await db
      .collection('results')
      .where('attemptId', '==', attemptId)
      .limit(1)
      .get();
    return {
      submissionId: txResult.submissionId,
      resultId: existingResult.docs[0]?.id ?? '',
      alreadySubmitted: true,
    };
  }

  const evalRes = await evaluateSubmissionCore({
    submissionId: txResult.submissionId,
    attemptId,
    examId: txResult.examId,
    studentId: txResult.studentId,
    answers: txResult.answers,
  });

  await writeAuditLog({
    actorUid,
    actorRole: isAutoSubmit ? 'system' : 'student',
    action: isAutoSubmit ? 'EXAM_AUTO_SUBMITTED' : 'EXAM_SUBMITTED',
    targetType: 'submission',
    targetId: txResult.submissionId,
    metadata: { examId: txResult.examId, attemptId, resultId: evalRes.resultId },
  });

  return {
    submissionId: txResult.submissionId,
    resultId: evalRes.resultId,
    alreadySubmitted: false,
  };
}

export const submitExam = onCall(async (request) => {
  const ctx = await requireAuth(request);
  await enforceRateLimit(ctx.uid, 'submitExam', 15);

  const parsed = submitSchema.safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid submission payload.');
  }

  const { attemptId, answers } = parsed.data;
  const attemptSnap = await db.collection('examAttempts').doc(attemptId).get();
  if (!attemptSnap.exists) {
    throw new HttpsError('not-found', 'Attempt not found.');
  }
  if (attemptSnap.data()!.studentId !== ctx.uid) {
    throw new HttpsError('permission-denied', 'Cannot submit another student attempt.');
  }

  const res = await finalizeAndEvaluateAttempt(attemptId, ctx.uid, answers, false);
  return { ok: true, ...res };
});

export const autoSubmitExpiredExam = onCall(async (request) => {
  const ctx = await requireAuth(request);
  const parsed = z.object({ attemptId: z.string().min(1) }).safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'attemptId is required.');
  }

  const attemptSnap = await db.collection('examAttempts').doc(parsed.data.attemptId).get();
  if (!attemptSnap.exists) {
    throw new HttpsError('not-found', 'Attempt not found.');
  }
  const attempt = attemptSnap.data()!;
  if (attempt.studentId !== ctx.uid && ctx.role !== 'admin') {
    throw new HttpsError('permission-denied', 'Unauthorized.');
  }
  if (Date.now() < attempt.deadline.toMillis()) {
    throw new HttpsError('failed-precondition', 'Attempt deadline has not expired yet.');
  }

  const res = await finalizeAndEvaluateAttempt(parsed.data.attemptId, ctx.uid, undefined, true);
  return { ok: true, ...res };
});

export const sweepExpiredExamAttempts = onSchedule('every 5 minutes', async () => {
  const now = Timestamp.now();
  const expiredSnap = await db
    .collection('examAttempts')
    .where('status', '==', 'in_progress')
    .where('deadline', '<', now)
    .limit(100)
    .get();

  for (const doc of expiredSnap.docs) {
    await finalizeAndEvaluateAttempt(doc.id, 'system-scheduler', undefined, true);
  }
});
