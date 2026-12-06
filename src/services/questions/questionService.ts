import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '@/services/firebase/config';
import { appendDemoAuditLog, loadDemoState, saveDemoState } from '@/services/demo/demoStore';
import { QuestionItem } from '@/types';

export const questionService = {
  async listQuestionBank(): Promise<QuestionItem[]> {
    if (isFirebaseConfigured && db) {
      const snap = await getDocs(collection(db, 'questionBanks'));
      return snap.docs.map((d) => ({ ...(d.data() as QuestionItem), questionId: d.id }));
    }
    const state = loadDemoState();
    return [...state.questionBank];
  },

  async saveQuestion(item: Omit<QuestionItem, 'questionId'> & { questionId?: string }): Promise<QuestionItem> {
    const questionId = item.questionId || `qb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const fullItem: QuestionItem = { ...item, questionId };

    if (isFirebaseConfigured && db) {
      await setDoc(doc(db, 'questionBanks', questionId), fullItem, { merge: true });
      return fullItem;
    }

    const state = loadDemoState();
    const idx = state.questionBank.findIndex((q) => q.questionId === questionId);
    if (idx >= 0) {
      state.questionBank[idx] = fullItem;
    } else {
      state.questionBank.unshift(fullItem);
    }
    appendDemoAuditLog(state, {
      actorUid: state.currentUserId ?? 'admin-demo-001',
      actorRole: 'admin',
      action: idx >= 0 ? 'QUESTION_UPDATED' : 'QUESTION_CREATED',
      targetType: 'questionBank',
      targetId: questionId,
      metadata: { subject: fullItem.subject },
    });
    saveDemoState(state);
    return fullItem;
  },

  async deleteQuestion(questionId: string): Promise<void> {
    if (isFirebaseConfigured && db) {
      await deleteDoc(doc(db, 'questionBanks', questionId));
      return;
    }
    const state = loadDemoState();
    state.questionBank = state.questionBank.filter((q) => q.questionId !== questionId);
    appendDemoAuditLog(state, {
      actorUid: state.currentUserId ?? 'admin-demo-001',
      actorRole: 'admin',
      action: 'QUESTION_DELETED',
      targetType: 'questionBank',
      targetId: questionId,
      metadata: {},
    });
    saveDemoState(state);
  },

  async bulkImportQuestions(items: QuestionItem[]): Promise<number> {
    const firestore = db;
    if (isFirebaseConfigured && firestore) {
      const batch = writeBatch(firestore);
      items.forEach((item) => {
        const ref = doc(firestore, 'questionBanks', item.questionId);
        batch.set(ref, item, { merge: true });
      });
      await batch.commit();
      return items.length;
    }

    const state = loadDemoState();
    state.questionBank.unshift(...items);
    appendDemoAuditLog(state, {
      actorUid: state.currentUserId ?? 'admin-demo-001',
      actorRole: 'admin',
      action: 'QUESTION_BANK_CSV_IMPORT',
      targetType: 'questionBank',
      targetId: 'bulk',
      metadata: { count: items.length },
    });
    saveDemoState(state);
    return items.length;
  },
};
