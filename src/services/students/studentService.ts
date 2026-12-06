import {
  collection,
  doc,
  getDocs,
  query,
  updateDoc,
  where,
  serverTimestamp,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import { db, functions, isFirebaseConfigured, useCloudFunctions } from '@/services/firebase/config';
import { appendDemoAuditLog, loadDemoState, saveDemoState } from '@/services/demo/demoStore';
import { AccountStatus, ExamResult, UserProfile } from '@/types';

function tsToIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export const studentService = {
  async listStudents(): Promise<UserProfile[]> {
    if (isFirebaseConfigured && db) {
      const snap = await getDocs(query(collection(db, 'users'), where('role', '==', 'student')));
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          uid: data.uid ?? d.id,
          fullName: data.fullName,
          email: data.email,
          studentId: data.studentId,
          department: data.department,
          role: data.role,
          accountStatus: data.accountStatus,
          createdAt: tsToIso(data.createdAt),
          updatedAt: tsToIso(data.updatedAt),
        };
      });
    }

    const state = loadDemoState();
    return state.users.filter((u) => u.role === 'student');
  },

  async updateStudentDetails(
    uid: string,
    updates: { fullName: string; studentId: string; department: string }
  ): Promise<void> {
    if (isFirebaseConfigured && db) {
      await updateDoc(doc(db, 'users', uid), {
        ...updates,
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const state = loadDemoState();
    const idx = state.users.findIndex((u) => u.uid === uid);
    if (idx === -1) throw new Error('Student not found.');
    state.users[idx] = {
      ...state.users[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    appendDemoAuditLog(state, {
      actorUid: state.currentUserId ?? 'admin-demo-001',
      actorRole: 'admin',
      action: 'STUDENT_DETAILS_UPDATED',
      targetType: 'user',
      targetId: uid,
      metadata: updates,
    });
    saveDemoState(state);
  },

  async updateStudentStatus(uid: string, accountStatus: AccountStatus): Promise<void> {
    if (isFirebaseConfigured && useCloudFunctions && functions) {
      const fn = httpsCallable(functions, 'updateAccountStatus');
      await fn({ targetUid: uid, accountStatus });
      return;
    }

    if (isFirebaseConfigured && db) {
      await updateDoc(doc(db, 'users', uid), {
        accountStatus,
        updatedAt: serverTimestamp(),
      });
      return;
    }

    const state = loadDemoState();
    const idx = state.users.findIndex((u) => u.uid === uid);
    if (idx === -1) throw new Error('Student not found.');
    state.users[idx].accountStatus = accountStatus;
    state.users[idx].updatedAt = new Date().toISOString();
    appendDemoAuditLog(state, {
      actorUid: state.currentUserId ?? 'admin-demo-001',
      actorRole: 'admin',
      action: 'ACCOUNT_STATUS_UPDATED',
      targetType: 'user',
      targetId: uid,
      metadata: { accountStatus },
    });
    saveDemoState(state);
  },

  async getStudentHistory(studentUid: string): Promise<ExamResult[]> {
    if (isFirebaseConfigured && db) {
      const snap = await getDocs(
        query(collection(db, 'results'), where('studentId', '==', studentUid))
      );
      return snap.docs.map((d) => d.data() as ExamResult);
    }
    const state = loadDemoState();
    return state.results.filter((r) => r.studentId === studentUid);
  },
};
