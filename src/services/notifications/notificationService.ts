import { collection, getDocs, query, where } from 'firebase/firestore';
import { db, isFirebaseConfigured } from '@/services/firebase/config';
import { examService } from '@/services/exams/examService';
import { resultService } from '@/services/results/resultService';
import { NotificationItem, UserProfile } from '@/types';

const READ_STORAGE_PREFIX = 'proctora_read_notifs_';

function getReadSet(uid: string): Set<string> {
  try {
    const raw = window.localStorage.getItem(`${READ_STORAGE_PREFIX}${uid}`);
    return new Set(raw ? (JSON.parse(raw) as string[]) : []);
  } catch {
    return new Set();
  }
}

function saveReadSet(uid: string, ids: Set<string>): void {
  try {
    window.localStorage.setItem(`${READ_STORAGE_PREFIX}${uid}`, JSON.stringify(Array.from(ids)));
  } catch {
    // ignore storage errors
  }
}

export interface LiveNotification extends NotificationItem {
  linkTo?: string;
}

export const notificationService = {
  async listNotifications(user: UserProfile): Promise<LiveNotification[]> {
    const readIds = getReadSet(user.uid);
    const items: LiveNotification[] = [];

    try {
      if (user.role === 'student') {
        const [exams, results] = await Promise.all([
          examService.listExamsForStudent(user.uid, user.department),
          resultService.listResultsForStudent(user.uid),
        ]);

        const now = Date.now();
        exams
          .filter((e) => e.status === 'published' && Date.parse(e.endTime) > now)
          .slice(0, 5)
          .forEach((ex) => {
            const id = `exam_avail_${ex.examId}`;
            const isOpen = Date.parse(ex.startTime) <= now;
            items.push({
              id,
              title: isOpen ? 'Live Examination Available' : 'Upcoming Examination Scheduled',
              message: `${ex.title} (${ex.questionCount} questions · ${ex.duration}m)`,
              time: new Date(ex.startTime).toLocaleDateString(),
              read: readIds.has(id),
              type: isOpen ? 'info' : 'warning',
              linkTo: `/student/exams/${ex.examId}`,
            });
          });

        results.slice(0, 4).forEach((res) => {
          const id = `result_pub_${res.resultId}`;
          items.push({
            id,
            title: 'Result Published',
            message: `${res.examTitle}: ${res.obtainedMarks}/${res.totalMarks} (${res.percentage}%)`,
            time: res.publishedAt ? new Date(res.publishedAt).toLocaleDateString() : 'Published',
            read: readIds.has(id),
            type: res.resultStatus === 'pass' ? 'success' : 'warning',
            linkTo: '/student/results',
          });
        });
      } else {
        // Admin live notifications from Firestore / Demo store
        const [submissions, exams] = await Promise.all([
          resultService.listSubmissionsForAdmin(),
          examService.listExamsForAdmin(),
        ]);

        const pendingCount = submissions.filter((s) => s.evaluationStatus === 'pending').length;
        if (pendingCount > 0) {
          const id = `admin_pending_${pendingCount}`;
          items.push({
            id,
            title: 'Pending Submissions to Evaluate',
            message: `${pendingCount} student submission(s) awaiting evaluation/publication.`,
            time: 'Action needed',
            read: readIds.has(id),
            type: 'warning',
            linkTo: '/admin/results',
          });
        }

        submissions.slice(0, 4).forEach((sub) => {
          const exam = exams.find((e) => e.examId === sub.examId);
          const id = `admin_sub_${sub.submissionId}`;
          items.push({
            id,
            title: 'Student Submission Received',
            message: `${exam?.title ?? sub.examId} (${sub.evaluationStatus})`,
            time: new Date(sub.submittedAt).toLocaleDateString(),
            read: readIds.has(id),
            type: 'success',
            linkTo: '/admin/results',
          });
        });

        if (isFirebaseConfigured && db) {
          const stuSnap = await getDocs(
            query(collection(db, 'users'), where('role', '==', 'student'))
          ).catch(() => null);
          const sortedStudents = (stuSnap?.docs ?? [])
            .map((d) => ({ id: d.id, data: d.data() }))
            .sort((a, b) => {
              const ta =
                typeof a.data.createdAt?.toMillis === 'function'
                  ? a.data.createdAt.toMillis()
                  : 0;
              const tb =
                typeof b.data.createdAt?.toMillis === 'function'
                  ? b.data.createdAt.toMillis()
                  : 0;
              return tb - ta;
            })
            .slice(0, 3);
          sortedStudents.forEach(({ id: docId, data: u }) => {
            const id = `admin_stu_${docId}`;
            items.push({
              id,
              title: 'Registered Student',
              message: `${u.fullName} (${u.department})`,
              time: 'Active',
              read: readIds.has(id),
              type: 'info',
              linkTo: '/admin/students',
            });
          });
        }
      }
    } catch {
      // ignore transient query errors for bell indicator
    }

    return items;
  },

  markRead(uid: string, notificationId: string): void {
    const set = getReadSet(uid);
    set.add(notificationId);
    saveReadSet(uid, set);
  },

  markAllRead(uid: string, ids: string[]): void {
    const set = getReadSet(uid);
    ids.forEach((id) => set.add(id));
    saveReadSet(uid, set);
  },
};
