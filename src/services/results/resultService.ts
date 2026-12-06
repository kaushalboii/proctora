import { collection, getDocs, orderBy, query, where } from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions, isFirebaseConfigured } from '@/services/firebase/config';
import { appendDemoAuditLog, loadDemoState, saveDemoState } from '@/services/demo/demoStore';
import { ExamResult, Submission } from '@/types';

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

  async publishExamResults(examId: string, published: boolean): Promise<number> {
    if (isFirebaseConfigured && functions) {
      const fn = httpsCallable<{ examId: string; published: boolean }, { count: number }>(
        functions,
        'publishResults'
      );
      const res = await fn({ examId, published });
      return res.data.count;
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
