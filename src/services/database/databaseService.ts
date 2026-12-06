import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '@/services/firebase/config';
import { loadDemoState, resetDemoState } from '@/services/demo/demoStore';
import { AuditLog, MonitoringEvent } from '@/types';

function tsToIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export interface CollectionOverview {
  collection: string;
  count: number;
  accessPolicy: string;
  purpose: string;
}

export const databaseService = {
  async listAuditLogs(maxItems = 50): Promise<AuditLog[]> {
    if (isFirebaseConfigured && db) {
      const snap = await getDocs(
        query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(maxItems))
      );
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          logId: data.logId ?? d.id,
          actorUid: data.actorUid,
          actorRole: data.actorRole,
          action: data.action,
          targetType: data.targetType,
          targetId: data.targetId,
          metadata: data.metadata ?? {},
          createdAt: tsToIso(data.createdAt),
        };
      });
    }
    const state = loadDemoState();
    return state.auditLogs.slice(0, maxItems);
  },

  async listMonitoringEvents(maxItems = 50): Promise<MonitoringEvent[]> {
    if (isFirebaseConfigured && db) {
      const snap = await getDocs(
        query(collection(db, 'monitoringEvents'), orderBy('timestamp', 'desc'), limit(maxItems))
      );
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          eventId: d.id,
          attemptId: data.attemptId,
          examId: data.examId,
          studentId: data.studentId,
          eventType: data.eventType,
          timestamp: tsToIso(data.timestamp),
        };
      });
    }
    const state = loadDemoState();
    return state.monitoringEvents.slice(0, maxItems);
  },

  async getCollectionStats(): Promise<CollectionOverview[]> {
    if (isFirebaseConfigured && db) {
      const firestore = db;
      const settled = await Promise.allSettled([
        getDocs(collection(firestore, 'users')),
        getDocs(collection(firestore, 'exams')),
        getDocs(collection(firestore, 'questionBanks')),
        getDocs(collection(firestore, 'examAttempts')),
        getDocs(collection(firestore, 'submissions')),
        getDocs(collection(firestore, 'results')),
        getDocs(collection(firestore, 'auditLogs')),
      ]);
      const getCount = (idx: number) =>
        settled[idx].status === 'fulfilled' ? settled[idx].value.size : 0;

      return [
        {
          collection: 'users',
          count: getCount(0),
          accessPolicy: 'Owner Read / Admin Read+Write / Role Protected',
          purpose: 'Student & Administrator institutional profiles',
        },
        {
          collection: 'exams',
          count: getCount(1),
          accessPolicy: 'Assigned Students Read / Admin Write',
          purpose: 'Examination metadata, schedules & settings',
        },
        {
          collection: 'questionBanks',
          count: getCount(2),
          accessPolicy: 'Admin Only (Answer keys isolated)',
          purpose: 'Master repository of MCQ items & explanations',
        },
        {
          collection: 'examAttempts',
          count: getCount(3),
          accessPolicy: 'Owner Read / Student Active Write / Admin Full',
          purpose: 'Attempt deadlines & autosaved answers',
        },
        {
          collection: 'submissions',
          count: getCount(4),
          accessPolicy: 'Owner Read / Immutable Submission / Admin Evaluate',
          purpose: 'Finalized student answer sheets',
        },
        {
          collection: 'results',
          count: getCount(5),
          accessPolicy: 'Owner Read (Published only) / Admin Write',
          purpose: 'Evaluated scores & pass/fail records',
        },
        {
          collection: 'auditLogs',
          count: getCount(6),
          accessPolicy: 'Admin Read / Event Trail',
          purpose: 'Security & operational event trail',
        },
      ];
    }

    const state = loadDemoState();
    return [
      {
        collection: 'users',
        count: state.users.length,
        accessPolicy: 'Owner Read / Admin Read+Write / Role Protected',
        purpose: 'Student & Administrator institutional profiles',
      },
      {
        collection: 'exams',
        count: state.exams.length,
        accessPolicy: 'Assigned Students Read / Admin Write',
        purpose: 'Examination metadata, schedules & settings',
      },
      {
        collection: 'questionBanks',
        count: state.questionBank.length,
        accessPolicy: 'Admin Only (Answer keys isolated)',
        purpose: 'Master repository of MCQ items & explanations',
      },
      {
        collection: 'examAttempts',
        count: state.attempts.length,
        accessPolicy: 'Owner Read / Cloud Functions Write Only',
        purpose: 'Server-authoritative attempt deadlines & autosaved answers',
      },
      {
        collection: 'submissions',
        count: state.submissions.length,
        accessPolicy: 'Owner Read / Cloud Functions Write Only',
        purpose: 'Immutable finalized student answer sheets',
      },
      {
        collection: 'results',
        count: state.results.length,
        accessPolicy: 'Owner Read (Published only) / Cloud Functions Write Only',
        purpose: 'Server-evaluated scores & pass/fail records',
      },
      {
        collection: 'auditLogs',
        count: state.auditLogs.length,
        accessPolicy: 'Admin Read / Cloud Functions Write Only',
        purpose: 'Tamper-resistant security & operational event trail',
      },
    ];
  },

  resetSandbox() {
    return resetDemoState();
  },
};
