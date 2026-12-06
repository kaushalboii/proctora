import {
  collection,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  where,
  writeBatch,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import {
  db,
  functions,
  isFirebaseConfigured,
  useCloudFunctions,
} from '@/services/firebase/config';
import { appendDemoAuditLog, loadDemoState, saveDemoState } from '@/services/demo/demoStore';
import { ExamResult, QuestionItem, Submission } from '@/types';

function tsToIso(val: unknown): string | null {
  if (!val) return null;
  if (typeof val === 'string') return val;
  if (typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return null;
}

export const resultService = {
  async listResultsForAdmin(): Promise<ExamResult[]> {
    if (isFirebaseConfigured && db) {
      const snap = await getDocs(query(collection(db, 'results'), orderBy('evaluatedAt', 'desc')));
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as ExamResult),
          resultId: data.resultId ?? d.id,
          publishedAt: tsToIso(data.publishedAt),
          evaluatedAt: tsToIso(data.evaluatedAt) ?? new Date().toISOString(),
        };
      });
    }
    const state = loadDemoState();
    return [...state.results];
  },

  async listResultsForStudent(studentUid: string): Promise<ExamResult[]> {
    if (isFirebaseConfigured && db) {
      const snap = await getDocs(
        query(
          collection(db, 'results'),
          where('studentId', '==', studentUid),
          where('published', '==', true)
        )
      );
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as ExamResult),
          resultId: data.resultId ?? d.id,
          publishedAt: tsToIso(data.publishedAt),
          evaluatedAt: tsToIso(data.evaluatedAt) ?? new Date().toISOString(),
        };
      });
    }
    const state = loadDemoState();
    return state.results.filter((r) => r.studentId === studentUid && r.published);
  },

  async listSubmissionsForAdmin(): Promise<Submission[]> {
    if (isFirebaseConfigured && db) {
      const snap = await getDocs(query(collection(db, 'submissions'), orderBy('submittedAt', 'desc')));
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          ...(data as Submission),
          submissionId: data.submissionId ?? d.id,
          submittedAt: tsToIso(data.submittedAt) ?? new Date().toISOString(),
        };
      });
    }
    const state = loadDemoState();
    return [...state.submissions];
  },

  async listSubmissionsForStudent(studentUid: string): Promise<Submission[]> {
    if (isFirebaseConfigured && db) {
      const snap = await getDocs(
        query(collection(db, 'submissions'), where('studentId', '==', studentUid))
      );
      return snap.docs
        .map((d) => {
          const data = d.data();
          return {
            ...(data as Submission),
            submissionId: data.submissionId ?? d.id,
            submittedAt: tsToIso(data.submittedAt) ?? new Date().toISOString(),
          };
        })
        .sort((a, b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt));
    }
    const state = loadDemoState();
    return state.submissions.filter((s) => s.studentId === studentUid);
  },

  /**
   * Used on the free Firebase Spark plan where Cloud Functions are not deployed:
   * an authenticated Administrator evaluates pending student submissions using privateQuestions.
   */
  async evaluatePendingSubmissions(): Promise<number> {
    if (!isFirebaseConfigured || !db || useCloudFunctions) return 0;
    const firestore = db;

    const pendingSnap = await getDocs(
      query(collection(firestore, 'submissions'), where('evaluationStatus', '==', 'pending'))
    );
    if (pendingSnap.empty) return 0;

    let evaluated = 0;
    for (const subDoc of pendingSnap.docs) {
      const sub = subDoc.data();
      const [examSnap, qSnap, studentSnap] = await Promise.all([
        getDoc(doc(firestore, 'exams', sub.examId)),
        getDocs(collection(firestore, 'exams', sub.examId, 'privateQuestions')),
        getDoc(doc(firestore, 'users', sub.studentId)),
      ]);
      if (!examSnap.exists()) continue;

      const exam = examSnap.data();
      const negativeMarking = Number(exam.settings?.negativeMarking ?? 0);
      const passingMarks = Number(exam.passingMarks ?? 0);
      const answers = (sub.answers ?? {}) as Record<string, number>;

      let obtainedMarks = 0;
      let totalMarks = 0;
      let correctCount = 0;
      let incorrectCount = 0;
      let unansweredCount = 0;

      qSnap.docs.forEach((qd) => {
        const q = qd.data() as QuestionItem;
        const qId = q.questionId || qd.id;
        const marks = Number(q.marks ?? 1);
        totalMarks += marks;
        const sel = answers[qId];
        if (sel === undefined || sel === null) {
          unansweredCount += 1;
        } else if (sel === q.correctAnswer) {
          correctCount += 1;
          obtainedMarks += marks;
        } else {
          incorrectCount += 1;
          obtainedMarks -= negativeMarking;
        }
      });

      obtainedMarks = Math.max(0, Number(obtainedMarks.toFixed(2)));
      const effectiveTotal = totalMarks > 0 ? totalMarks : Number(exam.totalMarks ?? 1);
      const percentage = Number(((obtainedMarks / effectiveTotal) * 100).toFixed(2));
      const immediate = exam.settings?.resultPublication === 'immediate';

      const batch = writeBatch(firestore);
      batch.set(doc(firestore, 'results', sub.attemptId), {
        resultId: sub.attemptId,
        examId: sub.examId,
        examTitle: exam.title,
        subject: exam.subject,
        department: studentSnap.data()?.department ?? exam.department,
        studentId: sub.studentId,
        studentName: studentSnap.data()?.fullName ?? 'Student',
        studentRollId: studentSnap.data()?.studentId ?? '',
        attemptId: sub.attemptId,
        submissionId: sub.submissionId ?? subDoc.id,
        obtainedMarks,
        totalMarks: effectiveTotal,
        percentage,
        correctCount,
        incorrectCount,
        unansweredCount,
        resultStatus: obtainedMarks >= passingMarks ? 'pass' : 'fail',
        published: immediate,
        publishedAt: immediate ? serverTimestamp() : null,
        evaluatedAt: serverTimestamp(),
      });
      batch.update(subDoc.ref, { evaluationStatus: 'evaluated' });
      await batch.commit();
      evaluated += 1;
    }

    // Recompute aggregate stats on affected exams so dashboard charts reflect live Firestore scores
    const affectedExamIds = Array.from(new Set(pendingSnap.docs.map((d) => String(d.data().examId))));
    for (const exId of affectedExamIds) {
      const exResSnap = await getDocs(
        query(collection(firestore, 'results'), where('examId', '==', exId))
      );
      if (!exResSnap.empty) {
        const count = exResSnap.size;
        const avg =
          exResSnap.docs.reduce((s, d) => s + Number(d.data().percentage ?? 0), 0) / count;
        const passRate =
          (exResSnap.docs.filter((d) => d.data().resultStatus === 'pass').length / count) * 100;
        await writeBatch(firestore)
          .update(doc(firestore, 'exams', exId), {
            stats: {
              submissionCount: count,
              averagePercentage: Number(avg.toFixed(1)),
              passRate: Number(passRate.toFixed(1)),
            },
          })
          .commit()
          .catch(() => {});
      }
    }

    return evaluated;
  },

  /**
   * One-click action for Administrators:
   * Evaluates ALL pending student submissions against pre-aligned answer keys AND publishes ALL results across all exams.
   */
  async evaluateAndPublishAllResults(): Promise<{ evaluated: number; published: number }> {
    if (isFirebaseConfigured && db) {
      const firestore = db;
      const evaluated = await this.evaluatePendingSubmissions();

      if (useCloudFunctions && functions) {
        // Also ensure all exams with results are published via Cloud Function
        const allResSnap = await getDocs(collection(firestore, 'results'));
        const unpublishedExamIds = Array.from(
          new Set(
            allResSnap.docs
              .filter((d) => !d.data().published)
              .map((d) => String(d.data().examId))
          )
        );
        const fn = httpsCallable<{ examId: string; published: boolean }, { count: number }>(
          functions,
          'publishResults'
        );
        let pubCount = 0;
        for (const examId of unpublishedExamIds) {
          const r = await fn({ examId, published: true });
          pubCount += r.data.count;
        }
        return { evaluated, published: pubCount || allResSnap.size };
      }

      const [allResultsSnap, allExamsSnap] = await Promise.all([
        getDocs(collection(firestore, 'results')),
        getDocs(collection(firestore, 'exams')),
      ]);

      const batch = writeBatch(firestore);
      let publishedCount = 0;
      allResultsSnap.docs.forEach((d) => {
        publishedCount += 1;
        if (!d.data().published) {
          batch.update(d.ref, {
            published: true,
            publishedAt: serverTimestamp(),
          });
        }
      });

      allExamsSnap.docs.forEach((d) => {
        if (!d.data().resultsPublished) {
          batch.update(d.ref, {
            resultsPublished: true,
            updatedAt: serverTimestamp(),
          });
        }
      });

      await batch.commit();
      return { evaluated, published: publishedCount };
    }

    // Demo Sandbox
    const state = loadDemoState();
    const nowIso = new Date().toISOString();
    let count = 0;
    state.results = state.results.map((r) => {
      count += 1;
      return r.published ? r : { ...r, published: true, publishedAt: nowIso };
    });
    state.exams = state.exams.map((e) => ({ ...e, resultsPublished: true }));
    appendDemoAuditLog(state, {
      actorUid: state.currentUserId ?? 'admin-demo-001',
      actorRole: 'admin',
      action: 'ALL_RESULTS_PUBLISHED',
      targetType: 'result',
      targetId: 'all',
      metadata: { count },
    });
    saveDemoState(state);
    return { evaluated: 0, published: count };
  },

  async publishExamResults(examId: string, published: boolean): Promise<number> {
    if (isFirebaseConfigured && useCloudFunctions && functions) {
      const fn = httpsCallable<{ examId: string; published: boolean }, { count: number }>(
        functions,
        'publishResults'
      );
      const res = await fn({ examId, published });
      return res.data.count;
    }

    if (isFirebaseConfigured && db) {
      const firestore = db;
      await this.evaluatePendingSubmissions();
      const resultsSnap = await getDocs(
        query(collection(firestore, 'results'), where('examId', '==', examId))
      );
      const batch = writeBatch(firestore);
      resultsSnap.docs.forEach((d) => {
        batch.update(d.ref, {
          published,
          publishedAt: published ? serverTimestamp() : null,
        });
      });
      batch.update(doc(firestore, 'exams', examId), {
        resultsPublished: published,
        updatedAt: serverTimestamp(),
      });
      await batch.commit();
      return resultsSnap.size;
    }

    const state = loadDemoState();
    const nowIso = new Date().toISOString();
    let count = 0;
    state.results = state.results.map((r) => {
      if (r.examId === examId) {
        count += 1;
        return { ...r, published, publishedAt: published ? nowIso : null };
      }
      return r;
    });
    const examIdx = state.exams.findIndex((e) => e.examId === examId);
    if (examIdx !== -1) {
      state.exams[examIdx].resultsPublished = published;
    }
    appendDemoAuditLog(state, {
      actorUid: state.currentUserId ?? 'admin-demo-001',
      actorRole: 'admin',
      action: published ? 'RESULTS_PUBLISHED' : 'RESULTS_UNPUBLISHED',
      targetType: 'exam',
      targetId: examId,
      metadata: { affectedCount: count },
    });
    saveDemoState(state);
    return count;
  },
};
