import { onCall, HttpsError } from 'firebase-functions/v2/https';
import { onDocumentWritten } from 'firebase-functions/v2/firestore';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { z } from 'zod';
import { db, FieldValue, Timestamp } from '../utils/firebase';
import { requireAdmin } from '../utils/auth';
import { writeAuditLog } from '../utils/audit';

export const generateAuditLog = onCall(async (request) => {
  const adminCtx = await requireAdmin(request);
  const parsed = z
    .object({
      action: z.string().min(2).max(80),
      targetType: z.string().min(2).max(50),
      targetId: z.string().min(1).max(120),
      metadata: z.record(z.string(), z.unknown()).optional(),
    })
    .safeParse(request.data);

  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid audit log payload.');
  }

  const logId = await writeAuditLog({
    actorUid: adminCtx.uid,
    actorRole: 'admin',
    ...parsed.data,
  });

  return { ok: true, logId };
});

export const updateExamStatistics = onDocumentWritten('results/{resultId}', async (event) => {
  const after = event.data?.after.data();
  const before = event.data?.before.data();
  const examId = (after?.examId ?? before?.examId) as string | undefined;
  if (!examId) return;

  const examResultsSnap = await db.collection('results').where('examId', '==', examId).get();
  const totalSubmissions = examResultsSnap.size;
  const totalPercentage = examResultsSnap.docs.reduce(
    (sum, doc) => sum + Number(doc.data().percentage ?? 0),
    0
  );
  const passCount = examResultsSnap.docs.filter((doc) => doc.data().resultStatus === 'pass').length;

  const averagePercentage = totalSubmissions > 0 ? Number((totalPercentage / totalSubmissions).toFixed(2)) : 0;
  const passRate = totalSubmissions > 0 ? Number(((passCount / totalSubmissions) * 100).toFixed(2)) : 0;

  await db.collection('exams').doc(examId).set(
    {
      stats: {
        submissionCount: totalSubmissions,
        averagePercentage,
        passRate,
        updatedAt: FieldValue.serverTimestamp(),
      },
    },
    { merge: true }
  );

  await db.collection('platformStats').doc('summary').set(
    {
      lastEvaluatedExamId: examId,
      updatedAt: FieldValue.serverTimestamp(),
    },
    { merge: true }
  );
});

export const cleanupExpiredTemporaryData = onSchedule('every 24 hours', async () => {
  const now = Timestamp.now();
  const expiredLimits = await db
    .collection('_rateLimits')
    .where('expiresAt', '<', now)
    .limit(300)
    .get();

  const batch = db.batch();
  expiredLimits.docs.forEach((doc) => batch.delete(doc.ref));
  await batch.commit();
});
