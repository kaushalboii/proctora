import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { z } from 'zod';
import { db, FieldValue } from '../utils/firebase';
import { requireAdmin } from '../utils/auth';
import { writeAuditLog } from '../utils/audit';

export interface EvaluateInput {
  submissionId: string;
  attemptId: string;
  examId: string;
  studentId: string;
  answers: Record<string, number>;
}

export async function evaluateSubmissionCore(input: EvaluateInput) {
  const examRef = db.collection('exams').doc(input.examId);
  const [examSnap, questionsSnap, studentSnap] = await Promise.all([
    examRef.get(),
    examRef.collection('privateQuestions').get(),
    db.collection('users').doc(input.studentId).get(),
  ]);

  if (!examSnap.exists) {
    throw new HttpsError('not-found', 'Examination not found for evaluation.');
  }

  const exam = examSnap.data()!;
  const negativeMarking = Number(exam.settings?.negativeMarking ?? 0);
  const passingMarks = Number(exam.passingMarks ?? 0);

  let obtainedMarks = 0;
  let totalMarks = 0;
  let correctCount = 0;
  let incorrectCount = 0;
  let unansweredCount = 0;

  for (const qDoc of questionsSnap.docs) {
    const q = qDoc.data();
    const qId = q.questionId ?? qDoc.id;
    const marks = Number(q.marks ?? 1);
    totalMarks += marks;

    const selected = input.answers[qId];
    if (selected === undefined || selected === null) {
      unansweredCount += 1;
    } else if (selected === q.correctAnswer) {
      correctCount += 1;
      obtainedMarks += marks;
    } else {
      incorrectCount += 1;
      obtainedMarks -= negativeMarking;
    }
  }

  obtainedMarks = Math.max(0, Number(obtainedMarks.toFixed(2)));
  const effectiveTotal = totalMarks > 0 ? totalMarks : Number(exam.totalMarks ?? 1);
  const percentage = Number(((obtainedMarks / effectiveTotal) * 100).toFixed(2));
  const resultStatus = obtainedMarks >= passingMarks ? 'pass' : 'fail';
  const immediatePublish = exam.settings?.resultPublication === 'immediate';

  const resultRef = db.collection('results').doc(input.attemptId);
  await resultRef.set({
    resultId: resultRef.id,
    examId: input.examId,
    examTitle: exam.title,
    subject: exam.subject,
    department: studentSnap.data()?.department ?? exam.department,
    studentId: input.studentId,
    studentName: studentSnap.data()?.fullName ?? 'Student',
    studentRollId: studentSnap.data()?.studentId ?? '',
    attemptId: input.attemptId,
    submissionId: input.submissionId,
    obtainedMarks,
    totalMarks: effectiveTotal,
    percentage,
    correctCount,
    incorrectCount,
    unansweredCount,
    resultStatus,
    published: immediatePublish,
    publishedAt: immediatePublish ? FieldValue.serverTimestamp() : null,
    evaluatedAt: FieldValue.serverTimestamp(),
  });

  await db.collection('submissions').doc(input.submissionId).update({
    evaluationStatus: 'evaluated',
  });

  return {
    resultId: resultRef.id,
    obtainedMarks,
    totalMarks: effectiveTotal,
    percentage,
    resultStatus,
    published: immediatePublish,
  };
}

export const evaluateExam = onCall(async (request) => {
  const adminCtx = await requireAdmin(request);
  const parsed = z.object({ submissionId: z.string().min(1) }).safeParse(request.data);
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'submissionId is required.');
  }

  const subSnap = await db.collection('submissions').doc(parsed.data.submissionId).get();
  if (!subSnap.exists) {
    throw new HttpsError('not-found', 'Submission not found.');
  }
  const sub = subSnap.data()!;
  const result = await evaluateSubmissionCore({
    submissionId: sub.submissionId,
    attemptId: sub.attemptId,
    examId: sub.examId,
    studentId: sub.studentId,
    answers: sub.answers ?? {},
  });

  await writeAuditLog({
    actorUid: adminCtx.uid,
    actorRole: 'admin',
    action: 'SUBMISSION_EVALUATED',
    targetType: 'result',
    targetId: result.resultId,
  });

  return { ok: true, ...result };
});

export const publishResults = onCall(async (request) => {
  const adminCtx = await requireAdmin(request);
  const parsed = z
    .object({
      examId: z.string().min(1),
      published: z.boolean().default(true),
    })
    .safeParse(request.data);

  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid publishResults payload.');
  }

  const { examId, published } = parsed.data;
  const resultsSnap = await db.collection('results').where('examId', '==', examId).get();

  const batch = db.batch();
  resultsSnap.docs.forEach((doc) => {
    batch.update(doc.ref, {
      published,
      publishedAt: published ? FieldValue.serverTimestamp() : null,
    });
  });

  batch.update(db.collection('exams').doc(examId), {
    resultsPublished: published,
    updatedAt: FieldValue.serverTimestamp(),
  });

  await batch.commit();

  await writeAuditLog({
    actorUid: adminCtx.uid,
    actorRole: 'admin',
    action: published ? 'RESULTS_PUBLISHED' : 'RESULTS_UNPUBLISHED',
    targetType: 'exam',
    targetId: examId,
    metadata: { affectedCount: resultsSnap.size },
  });

  return { ok: true, examId, published, count: resultsSnap.size };
});
