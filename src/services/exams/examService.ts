import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  orderBy,
  query,
  where,
  addDoc,
  updateDoc,
  writeBatch,
  Timestamp,
  serverTimestamp,
} from 'firebase/firestore';
import { httpsCallable } from 'firebase/functions';
import {
  auth,
  db,
  functions,
  isFirebaseConfigured,
  useCloudFunctions,
} from '@/services/firebase/config';
import { appendDemoAuditLog, loadDemoState, saveDemoState } from '@/services/demo/demoStore';
import {
  Exam,
  ExamAttempt,
  ExamSettings,
  ExamStatus,
  QuestionItem,
  SanitizedQuestion,
} from '@/types';

function tsToIso(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (typeof (val as { toDate?: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

function mapExamDoc(id: string, d: Record<string, unknown>): Exam {
  return {
    examId: (d.examId as string) ?? id,
    title: String(d.title ?? ''),
    description: String(d.description ?? ''),
    subject: String(d.subject ?? ''),
    department: String(d.department ?? ''),
    instructions: String(d.instructions ?? ''),
    duration: Number(d.duration ?? 30),
    totalMarks: Number(d.totalMarks ?? 0),
    passingMarks: Number(d.passingMarks ?? 0),
    questionCount: Number(d.questionCount ?? 0),
    startTime: tsToIso(d.startTime),
    endTime: tsToIso(d.endTime),
    status: (d.status as ExamStatus) ?? 'draft',
    assignmentMode: (d.assignmentMode as Exam['assignmentMode']) ?? 'all',
    assignedStudentIds: (d.assignedStudentIds as string[]) ?? [],
    assignedDepartments: (d.assignedDepartments as string[]) ?? [],
    settings: (d.settings as ExamSettings) ?? {
      maxAttempts: 1,
      negativeMarking: 0,
      randomizeQuestions: false,
      resultPublication: 'manual',
      showAnswersAfterPublish: true,
    },
    createdBy: String(d.createdBy ?? ''),
    resultsPublished: Boolean(d.resultsPublished),
    stats: d.stats as Exam['stats'],
    createdAt: tsToIso(d.createdAt),
    updatedAt: tsToIso(d.updatedAt),
  };
}

export interface CreateExamPayload {
  title: string;
  description: string;
  subject: string;
  department: string;
  instructions: string;
  duration: number;
  totalMarks: number;
  passingMarks: number;
  startTime: string;
  endTime: string;
  status: 'draft' | 'published';
  assignmentMode: 'all' | 'selected' | 'department';
  assignedStudentIds: string[];
  assignedDepartments: string[];
  settings: ExamSettings;
  questions: QuestionItem[];
}

export const examService = {
  async listExamsForAdmin(): Promise<Exam[]> {
    if (isFirebaseConfigured && db) {
      const snap = await getDocs(query(collection(db, 'exams'), orderBy('createdAt', 'desc')));
      return snap.docs.map((d) => mapExamDoc(d.id, d.data()));
    }
    const state = loadDemoState();
    return [...state.exams].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  },

  async listExamsForStudent(uid: string, department: string): Promise<Exam[]> {
    const normDept = department.trim().toLowerCase();
    if (isFirebaseConfigured && db) {
      const snap = await getDocs(
        query(collection(db, 'exams'), where('status', 'in', ['published', 'active', 'completed']))
      );
      return snap.docs
        .map((d) => mapExamDoc(d.id, d.data()))
        .filter(
          (e) =>
            e.assignmentMode === 'all' ||
            (e.assignmentMode === 'selected' && e.assignedStudentIds.includes(uid)) ||
            (e.assignmentMode === 'department' &&
              (e.assignedDepartments.some((d) => d.trim().toLowerCase() === normDept) ||
                e.department.trim().toLowerCase() === normDept))
        );
    }
    const state = loadDemoState();
    return state.exams.filter(
      (e) =>
        ['published', 'active', 'completed'].includes(e.status) &&
        (e.assignmentMode === 'all' ||
          (e.assignmentMode === 'selected' && e.assignedStudentIds.includes(uid)) ||
          (e.assignmentMode === 'department' &&
            (e.assignedDepartments.some((d) => d.trim().toLowerCase() === normDept) ||
              e.department.trim().toLowerCase() === normDept)))
    );
  },

  async getExamById(examId: string): Promise<Exam | null> {
    if (isFirebaseConfigured && db) {
      const snap = await getDoc(doc(db, 'exams', examId));
      if (!snap.exists()) return null;
      return mapExamDoc(snap.id, snap.data());
    }
    const state = loadDemoState();
    return state.exams.find((e) => e.examId === examId) ?? null;
  },

  async getExamPrivateQuestions(examId: string): Promise<QuestionItem[]> {
    if (isFirebaseConfigured && db) {
      const snap = await getDocs(
        query(collection(db, 'exams', examId, 'privateQuestions'), orderBy('order', 'asc'))
      );
      return snap.docs.map((d) => d.data() as QuestionItem);
    }
    const state = loadDemoState();
    return state.examQuestions[examId] ?? [];
  },

  async createExam(payload: CreateExamPayload): Promise<string> {
    if (isFirebaseConfigured && useCloudFunctions && functions) {
      const fn = httpsCallable<CreateExamPayload, { ok: boolean; examId: string }>(
        functions,
        'createExam'
      );
      const res = await fn(payload);
      return res.data.examId;
    }

    if (isFirebaseConfigured && db) {
      const firestore = db;
      const examRef = doc(collection(firestore, 'exams'));
      const batch = writeBatch(firestore);
      const startMs = Date.parse(payload.startTime);
      const endMs = Date.parse(payload.endTime);

      batch.set(examRef, {
        examId: examRef.id,
        title: payload.title,
        description: payload.description,
        subject: payload.subject,
        department: payload.department,
        instructions: payload.instructions,
        duration: payload.duration,
        totalMarks: payload.totalMarks,
        passingMarks: payload.passingMarks,
        questionCount: payload.questions.length,
        startTime: Timestamp.fromMillis(startMs),
        endTime: Timestamp.fromMillis(endMs),
        status: payload.status,
        assignmentMode: payload.assignmentMode,
        assignedStudentIds: payload.assignedStudentIds,
        assignedDepartments: payload.assignedDepartments,
        settings: payload.settings,
        createdBy: auth?.currentUser?.uid ?? 'admin',
        resultsPublished: payload.settings.resultPublication === 'immediate',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      payload.questions.forEach((q, idx) => {
        const order = q.order ?? idx;
        batch.set(doc(firestore, 'exams', examRef.id, 'privateQuestions', q.questionId), {
          ...q,
          order,
          updatedAt: serverTimestamp(),
        });
        // Sanitized copy without correctAnswer or explanation
        batch.set(doc(firestore, 'exams', examRef.id, 'studentQuestions', q.questionId), {
          questionId: q.questionId,
          questionText: q.questionText,
          options: q.options,
          marks: q.marks,
          subject: q.subject,
          topic: q.topic,
          difficulty: q.difficulty,
          order,
        });
      });

      await batch.commit();
      await addDoc(collection(firestore, 'auditLogs'), {
        actorUid: auth?.currentUser?.uid ?? 'admin',
        actorRole: 'admin',
        action: 'EXAM_CREATED',
        targetType: 'exam',
        targetId: examRef.id,
        metadata: { title: payload.title, status: payload.status },
        createdAt: serverTimestamp(),
      }).catch(() => {});
      return examRef.id;
    }

    const state = loadDemoState();
    const examId = `exam-${Date.now()}`;
    const now = new Date().toISOString();
    const newExam: Exam = {
      examId,
      title: payload.title,
      description: payload.description,
      subject: payload.subject,
      department: payload.department,
      instructions: payload.instructions,
      duration: payload.duration,
      totalMarks: payload.totalMarks,
      passingMarks: payload.passingMarks,
      questionCount: payload.questions.length,
      startTime: new Date(payload.startTime).toISOString(),
      endTime: new Date(payload.endTime).toISOString(),
      status: payload.status,
      assignmentMode: payload.assignmentMode,
      assignedStudentIds: payload.assignedStudentIds,
      assignedDepartments: payload.assignedDepartments,
      settings: payload.settings,
      createdBy: state.currentUserId ?? 'admin-demo-001',
      resultsPublished: payload.settings.resultPublication === 'immediate',
      stats: { submissionCount: 0, averagePercentage: 0, passRate: 0 },
      createdAt: now,
      updatedAt: now,
    };

    state.exams.unshift(newExam);
    state.examQuestions[examId] = payload.questions.map((q, idx) => ({ ...q, order: idx }));
    appendDemoAuditLog(state, {
      actorUid: state.currentUserId ?? 'admin-demo-001',
      actorRole: 'admin',
      action: 'EXAM_CREATED',
      targetType: 'exam',
      targetId: examId,
      metadata: { title: payload.title, status: payload.status },
    });
    saveDemoState(state);
    return examId;
  },

  async updateExam(examId: string, payload: Partial<CreateExamPayload>): Promise<void> {
    if (isFirebaseConfigured && useCloudFunctions && functions) {
      const fn = httpsCallable(functions, 'updateExam');
      await fn({ examId, ...payload });
      return;
    }

    if (isFirebaseConfigured && db) {
      const firestore = db;
      const examRef = doc(firestore, 'exams', examId);
      const { questions, startTime, endTime, ...rest } = payload;
      const updates: Record<string, unknown> = {
        ...rest,
        updatedAt: serverTimestamp(),
      };
      if (startTime) updates.startTime = Timestamp.fromMillis(Date.parse(startTime));
      if (endTime) updates.endTime = Timestamp.fromMillis(Date.parse(endTime));

      if (questions) {
        updates.questionCount = questions.length;
        const [privSnap, stuSnap] = await Promise.all([
          getDocs(collection(firestore, 'exams', examId, 'privateQuestions')),
          getDocs(collection(firestore, 'exams', examId, 'studentQuestions')),
        ]);
        const batch = writeBatch(firestore);
        privSnap.docs.forEach((d) => batch.delete(d.ref));
        stuSnap.docs.forEach((d) => batch.delete(d.ref));
        questions.forEach((q, idx) => {
          const order = q.order ?? idx;
          batch.set(doc(firestore, 'exams', examId, 'privateQuestions', q.questionId), {
            ...q,
            order,
            updatedAt: serverTimestamp(),
          });
          batch.set(doc(firestore, 'exams', examId, 'studentQuestions', q.questionId), {
            questionId: q.questionId,
            questionText: q.questionText,
            options: q.options,
            marks: q.marks,
            subject: q.subject,
            topic: q.topic,
            difficulty: q.difficulty,
            order,
          });
        });
        batch.update(examRef, updates);
        await batch.commit();
      } else {
        await updateDoc(examRef, updates);
      }
      return;
    }

    const state = loadDemoState();
    const idx = state.exams.findIndex((e) => e.examId === examId);
    if (idx === -1) throw new Error('Examination not found.');
    const existing = state.exams[idx];
    const { questions, ...rest } = payload;

    state.exams[idx] = {
      ...existing,
      ...rest,
      questionCount: questions ? questions.length : existing.questionCount,
      updatedAt: new Date().toISOString(),
    };

    if (questions) {
      state.examQuestions[examId] = questions.map((q, i) => ({ ...q, order: i }));
    }

    appendDemoAuditLog(state, {
      actorUid: state.currentUserId ?? 'admin-demo-001',
      actorRole: 'admin',
      action: 'EXAM_UPDATED',
      targetType: 'exam',
      targetId: examId,
      metadata: {},
    });
    saveDemoState(state);
  },

  async publishExam(examId: string, status: 'published' | 'archived' | 'draft'): Promise<void> {
    if (isFirebaseConfigured && useCloudFunctions && functions) {
      const fn = httpsCallable(functions, 'publishExam');
      await fn({ examId, status });
      return;
    }

    if (isFirebaseConfigured && db) {
      const firestore = db;
      const privSnap = await getDocs(collection(firestore, 'exams', examId, 'privateQuestions'));
      if (status === 'published' && privSnap.empty) {
        throw new Error('Add at least one question before publishing.');
      }
      const batch = writeBatch(firestore);
      // Ensure sanitized studentQuestions stay synced whenever an exam is published
      if (status === 'published') {
        privSnap.docs.forEach((qd, idx) => {
          const q = qd.data() as QuestionItem;
          const qId = q.questionId || qd.id;
          batch.set(doc(firestore, 'exams', examId, 'studentQuestions', qId), {
            questionId: qId,
            questionText: q.questionText,
            options: q.options,
            marks: q.marks,
            subject: q.subject,
            topic: q.topic,
            difficulty: q.difficulty,
            order: q.order ?? idx,
          });
        });
      }
      batch.update(doc(firestore, 'exams', examId), { status, updatedAt: serverTimestamp() });
      await batch.commit();
      return;
    }

    const state = loadDemoState();
    const idx = state.exams.findIndex((e) => e.examId === examId);
    if (idx === -1) throw new Error('Examination not found.');
    if (status === 'published' && (state.examQuestions[examId]?.length ?? 0) === 0) {
      throw new Error('Cannot publish an examination with zero questions.');
    }

    state.exams[idx].status = status;
    state.exams[idx].updatedAt = new Date().toISOString();
    appendDemoAuditLog(state, {
      actorUid: state.currentUserId ?? 'admin-demo-001',
      actorRole: 'admin',
      action: 'EXAM_STATUS_CHANGED',
      targetType: 'exam',
      targetId: examId,
      metadata: { status },
    });
    saveDemoState(state);
  },

  async duplicateExam(examId: string): Promise<string> {
    const existing = await this.getExamById(examId);
    if (!existing) throw new Error('Examination not found.');
    const questions = await this.getExamPrivateQuestions(examId);

    return this.createExam({
      title: `${existing.title} (Copy)`,
      description: existing.description,
      subject: existing.subject,
      department: existing.department,
      instructions: existing.instructions,
      duration: existing.duration,
      totalMarks: existing.totalMarks,
      passingMarks: existing.passingMarks,
      startTime: existing.startTime,
      endTime: existing.endTime,
      status: 'draft',
      assignmentMode: existing.assignmentMode,
      assignedStudentIds: existing.assignedStudentIds,
      assignedDepartments: existing.assignedDepartments,
      settings: existing.settings,
      questions: questions.map((q, i) => ({
        ...q,
        questionId: `q_dup_${Date.now()}_${i}`,
      })),
    });
  },

  async deleteDraftExam(examId: string): Promise<void> {
    if (isFirebaseConfigured && db) {
      const snap = await getDoc(doc(db, 'exams', examId));
      if (snap.exists() && snap.data().status !== 'draft') {
        throw new Error('Only draft examinations can be deleted.');
      }
      await deleteDoc(doc(db, 'exams', examId));
      return;
    }

    const state = loadDemoState();
    const exam = state.exams.find((e) => e.examId === examId);
    if (!exam) throw new Error('Examination not found.');
    if (exam.status !== 'draft') {
      throw new Error('Only draft examinations can be deleted. Archive active/published exams instead.');
    }
    state.exams = state.exams.filter((e) => e.examId !== examId);
    delete state.examQuestions[examId];
    appendDemoAuditLog(state, {
      actorUid: state.currentUserId ?? 'admin-demo-001',
      actorRole: 'admin',
      action: 'EXAM_DELETED',
      targetType: 'exam',
      targetId: examId,
      metadata: { title: exam.title },
    });
    saveDemoState(state);
  },

  async listAttemptsForStudent(studentUid: string): Promise<ExamAttempt[]> {
    if (isFirebaseConfigured && db) {
      const snap = await getDocs(
        query(collection(db, 'examAttempts'), where('studentId', '==', studentUid))
      );
      return snap.docs.map((d) => {
        const data = d.data();
        return {
          attemptId: data.attemptId ?? d.id,
          examId: data.examId,
          studentId: data.studentId,
          startedAt: tsToIso(data.startedAt),
          deadline: tsToIso(data.deadline),
          status: data.status,
          answers: data.answers ?? {},
          flaggedQuestionIds: data.flaggedQuestionIds ?? [],
          lastSavedAt: tsToIso(data.lastSavedAt),
          submissionId: data.submissionId,
        };
      });
    }
    const state = loadDemoState();
    return state.attempts.filter((a) => a.studentId === studentUid);
  },

  async startExam(examId: string, studentUid: string): Promise<{ attemptId: string; deadlineMs: number }> {
    if (isFirebaseConfigured && useCloudFunctions && functions) {
      const fn = httpsCallable<{ examId: string }, { attemptId: string; deadlineMs: number }>(
        functions,
        'startExam'
      );
      const res = await fn({ examId });
      return { attemptId: res.data.attemptId, deadlineMs: res.data.deadlineMs };
    }

    if (isFirebaseConfigured && db) {
      const firestore = db;
      const examSnap = await getDoc(doc(firestore, 'exams', examId));
      if (!examSnap.exists()) throw new Error('Examination not found.');
      const exam = mapExamDoc(examSnap.id, examSnap.data());
      if (!['published', 'active'].includes(exam.status)) {
        throw new Error('This examination is not currently open.');
      }

      const nowMs = Date.now();
      const startMs = Date.parse(exam.startTime);
      const endMs = Date.parse(exam.endTime);
      if (nowMs < startMs) throw new Error('This examination has not started yet.');
      if (nowMs >= endMs) throw new Error('The examination schedule window has closed.');

      const attemptsSnap = await getDocs(
        query(
          collection(firestore, 'examAttempts'),
          where('examId', '==', examId),
          where('studentId', '==', studentUid)
        )
      );
      const existing = attemptsSnap.docs.map((d) => ({ id: d.id, ...d.data() })) as Array<
        Record<string, any>
      >;
      const inProgress = existing.find(
        (a) => a.status === 'in_progress' && a.deadline.toMillis() > nowMs
      );
      if (inProgress) {
        return {
          attemptId: inProgress.attemptId ?? inProgress.id,
          deadlineMs: inProgress.deadline.toMillis(),
        };
      }

      // Auto-finalize any expired in_progress attempt so saved answers are never lost
      const expiredInProgress = existing.filter(
        (a) => a.status === 'in_progress' && a.deadline.toMillis() <= nowMs
      );
      for (const exp of expiredInProgress) {
        const expAttemptId = exp.attemptId ?? exp.id;
        const subRef = doc(collection(firestore, 'submissions'));
        const expBatch = writeBatch(firestore);
        expBatch.update(doc(firestore, 'examAttempts', expAttemptId), {
          status: 'auto_submitted',
          submissionId: subRef.id,
          submittedAt: serverTimestamp(),
        });
        expBatch.set(subRef, {
          submissionId: subRef.id,
          attemptId: expAttemptId,
          examId,
          studentId: studentUid,
          answers: exp.answers ?? {},
          evaluationStatus: 'pending',
          isAutoSubmit: true,
          submittedAt: serverTimestamp(),
        });
        await expBatch.commit().catch(() => {});
      }

      if (existing.length >= exam.settings.maxAttempts) {
        throw new Error('This examination can only be attempted once and has already been used.');
      }

      const deadlineMs = Math.min(nowMs + exam.duration * 60 * 1000, endMs);
      const attemptRef = doc(collection(firestore, 'examAttempts'));
      await writeBatch(firestore)
        .set(attemptRef, {
          attemptId: attemptRef.id,
          examId,
          studentId: studentUid,
          startedAt: serverTimestamp(),
          deadline: Timestamp.fromMillis(deadlineMs),
          status: 'in_progress',
          answers: {},
          flaggedQuestionIds: [],
          lastSavedAt: serverTimestamp(),
        })
        .commit();

      return { attemptId: attemptRef.id, deadlineMs };
    }

    // Demo Sandbox
    const state = loadDemoState();
    const exam = state.exams.find((e) => e.examId === examId);
    if (!exam) throw new Error('Examination not found.');
    if (!['published', 'active'].includes(exam.status)) {
      throw new Error('This examination is not currently open.');
    }

    const nowMs = Date.now();
    const startMs = Date.parse(exam.startTime);
    const endMs = Date.parse(exam.endTime);
    if (nowMs < startMs) throw new Error('This examination has not started yet.');
    if (nowMs >= endMs) throw new Error('The examination schedule window has closed.');

    const existingAttempts = state.attempts.filter(
      (a) => a.examId === examId && a.studentId === studentUid
    );
    const inProgress = existingAttempts.find(
      (a) => a.status === 'in_progress' && Date.parse(a.deadline) > nowMs
    );
    if (inProgress) {
      return { attemptId: inProgress.attemptId, deadlineMs: Date.parse(inProgress.deadline) };
    }

    if (existingAttempts.length >= exam.settings.maxAttempts) {
      throw new Error('Maximum allowed attempts reached for this examination.');
    }

    const deadlineMs = Math.min(nowMs + exam.duration * 60 * 1000, endMs);
    const attemptId = `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const nowIso = new Date(nowMs).toISOString();

    state.attempts.push({
      attemptId,
      examId,
      studentId: studentUid,
      startedAt: nowIso,
      deadline: new Date(deadlineMs).toISOString(),
      status: 'in_progress',
      answers: {},
      flaggedQuestionIds: [],
      lastSavedAt: nowIso,
    });
    appendDemoAuditLog(state, {
      actorUid: studentUid,
      actorRole: 'student',
      action: 'EXAM_ATTEMPT_STARTED',
      targetType: 'examAttempt',
      targetId: attemptId,
      metadata: { examId, deadlineMs },
    });
    saveDemoState(state);

    return { attemptId, deadlineMs };
  },

  async getExamQuestions(attemptId: string, studentUid: string): Promise<{
    attempt: {
      attemptId: string;
      examId: string;
      status: string;
      deadlineMs: number;
      serverNowMs: number;
      remainingSeconds: number;
      answers: Record<string, number>;
      flaggedQuestionIds: string[];
    };
    exam: Pick<Exam, 'examId' | 'title' | 'subject' | 'duration' | 'totalMarks' | 'instructions'>;
    questions: SanitizedQuestion[];
  }> {
    if (isFirebaseConfigured && useCloudFunctions && functions) {
      const fn = httpsCallable(functions, 'getExamQuestions');
      const res = await fn({ attemptId });
      return res.data as ReturnType<typeof examService.getExamQuestions> extends Promise<infer T>
        ? T
        : never;
    }

    if (isFirebaseConfigured && db) {
      const attemptSnap = await getDoc(doc(db, 'examAttempts', attemptId));
      if (!attemptSnap.exists()) throw new Error('Examination attempt not found.');
      const attempt = attemptSnap.data();
      if (attempt.studentId !== studentUid) throw new Error('Unauthorized access to attempt.');

      const examSnap = await getDoc(doc(db, 'exams', attempt.examId));
      if (!examSnap.exists()) throw new Error('Examination not found.');
      const exam = mapExamDoc(examSnap.id, examSnap.data());

      // Reads sanitized studentQuestions (never privateQuestions!) without dropping docs missing order
      const qSnap = await getDocs(collection(db, 'exams', exam.examId, 'studentQuestions'));
      let sanitized: SanitizedQuestion[] = qSnap.docs
        .map((d, idx) => {
          const data = d.data() as Partial<SanitizedQuestion>;
          return {
            questionId: data.questionId ?? d.id,
            subject: data.subject ?? exam.subject,
            topic: data.topic ?? 'General',
            difficulty: data.difficulty ?? 'medium',
            questionText: data.questionText ?? '',
            options: (data.options ?? ['', '', '', '']) as [string, string, string, string],
            marks: Number(data.marks ?? 5),
            order: typeof data.order === 'number' ? data.order : idx,
          };
        })
        .sort((a, b) => a.order - b.order);

      if (sanitized.length === 0) {
        throw new Error(
          'Questions for this examination are not synced yet. Ask the administrator to re-publish or seed the exam.'
        );
      }
      if (exam.settings.randomizeQuestions) {
        sanitized = [...sanitized].sort((a, b) =>
          (a.questionId + attemptId).localeCompare(b.questionId + attemptId)
        );
      }

      const nowMs = Date.now();
      const deadlineMs = attempt.deadline.toMillis();

      return {
        attempt: {
          attemptId: attempt.attemptId ?? attemptId,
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
    }

    const state = loadDemoState();
    const attempt = state.attempts.find((a) => a.attemptId === attemptId);
    if (!attempt) throw new Error('Examination attempt not found.');
    if (attempt.studentId !== studentUid) throw new Error('Unauthorized access to attempt.');

    const exam = state.exams.find((e) => e.examId === attempt.examId);
    if (!exam) throw new Error('Examination not found.');

    const rawQuestions = state.examQuestions[exam.examId] ?? [];
    let sanitized: SanitizedQuestion[] = rawQuestions.map((q, idx) => ({
      questionId: q.questionId,
      subject: q.subject,
      topic: q.topic,
      difficulty: q.difficulty,
      questionText: q.questionText,
      options: q.options,
      marks: q.marks,
      order: q.order ?? idx,
    }));

    if (exam.settings.randomizeQuestions) {
      sanitized = [...sanitized].sort((a, b) =>
        (a.questionId + attemptId).localeCompare(b.questionId + attemptId)
      );
    }

    const nowMs = Date.now();
    const deadlineMs = Date.parse(attempt.deadline);

    return {
      attempt: {
        attemptId: attempt.attemptId,
        examId: attempt.examId,
        status: attempt.status,
        deadlineMs,
        serverNowMs: nowMs,
        remainingSeconds: Math.max(0, Math.floor((deadlineMs - nowMs) / 1000)),
        answers: attempt.answers,
        flaggedQuestionIds: attempt.flaggedQuestionIds,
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
  },

  async saveExamAnswers(
    attemptId: string,
    studentUid: string,
    answers: Record<string, number>,
    flaggedQuestionIds: string[]
  ): Promise<void> {
    if (isFirebaseConfigured && useCloudFunctions && functions) {
      const fn = httpsCallable(functions, 'saveExamAnswers');
      await fn({ attemptId, answers, flaggedQuestionIds });
      return;
    }

    if (isFirebaseConfigured && db) {
      await updateDoc(doc(db, 'examAttempts', attemptId), {
        answers,
        flaggedQuestionIds,
        lastSavedAt: serverTimestamp(),
      });
      return;
    }

    const state = loadDemoState();
    const idx = state.attempts.findIndex((a) => a.attemptId === attemptId);
    if (idx === -1) throw new Error('Attempt not found.');
    const attempt = state.attempts[idx];
    if (attempt.studentId !== studentUid) throw new Error('Unauthorized.');
    if (attempt.status !== 'in_progress') throw new Error('Attempt already submitted.');
    if (Date.now() > Date.parse(attempt.deadline) + 5000) {
      throw new Error('Server deadline has expired.');
    }

    state.attempts[idx] = {
      ...attempt,
      answers,
      flaggedQuestionIds,
      lastSavedAt: new Date().toISOString(),
    };
    saveDemoState(state);
  },

  async submitExam(
    attemptId: string,
    studentUid: string,
    answers: Record<string, number>,
    isAutoSubmit = false
  ): Promise<{ submissionId: string; resultId: string; alreadySubmitted: boolean }> {
    if (isFirebaseConfigured && useCloudFunctions && functions) {
      const fnName = isAutoSubmit ? 'autoSubmitExpiredExam' : 'submitExam';
      const fn = httpsCallable(functions, fnName);
      const res = await fn(isAutoSubmit ? { attemptId } : { attemptId, answers });
      return res.data as { submissionId: string; resultId: string; alreadySubmitted: boolean };
    }

    if (isFirebaseConfigured && db) {
      const firestore = db;
      const attemptRef = doc(firestore, 'examAttempts', attemptId);
      const attemptSnap = await getDoc(attemptRef);
      if (!attemptSnap.exists()) throw new Error('Attempt not found.');
      const attempt = attemptSnap.data();
      if (attempt.studentId !== studentUid) throw new Error('Unauthorized.');
      if (attempt.status === 'submitted' || attempt.status === 'auto_submitted') {
        return {
          submissionId: attempt.submissionId ?? '',
          resultId: attemptId,
          alreadySubmitted: true,
        };
      }

      const submissionRef = doc(collection(firestore, 'submissions'));
      const batch = writeBatch(firestore);
      batch.update(attemptRef, {
        status: isAutoSubmit ? 'auto_submitted' : 'submitted',
        answers,
        submissionId: submissionRef.id,
        submittedAt: serverTimestamp(),
      });
      batch.set(submissionRef, {
        submissionId: submissionRef.id,
        attemptId,
        examId: attempt.examId,
        studentId: studentUid,
        answers,
        evaluationStatus: 'pending',
        isAutoSubmit,
        submittedAt: serverTimestamp(),
      });
      await batch.commit();

      return { submissionId: submissionRef.id, resultId: '', alreadySubmitted: false };
    }

    // Demo Sandbox atomic server-side evaluation
    const state = loadDemoState();
    const idx = state.attempts.findIndex((a) => a.attemptId === attemptId);
    if (idx === -1) throw new Error('Attempt not found.');
    const attempt = state.attempts[idx];
    if (attempt.studentId !== studentUid) throw new Error('Unauthorized.');

    if (attempt.status === 'submitted' || attempt.status === 'auto_submitted') {
      const existingRes = state.results.find((r) => r.attemptId === attemptId);
      return {
        submissionId: attempt.submissionId ?? '',
        resultId: existingRes?.resultId ?? '',
        alreadySubmitted: true,
      };
    }

    const nowMs = Date.now();
    const deadlineMs = Date.parse(attempt.deadline);
    if (!isAutoSubmit && nowMs > deadlineMs + 15000) {
      throw new Error('Submission rejected: server deadline expired.');
    }

    const exam = state.exams.find((e) => e.examId === attempt.examId);
    if (!exam) throw new Error('Examination not found.');
    const student = state.users.find((u) => u.uid === studentUid);
    const questions = state.examQuestions[exam.examId] ?? [];

    const finalAnswers = answers ?? attempt.answers;
    const submissionId = `sub_${Date.now()}`;
    const nowIso = new Date().toISOString();

    state.attempts[idx] = {
      ...attempt,
      status: isAutoSubmit ? 'auto_submitted' : 'submitted',
      answers: finalAnswers,
      submissionId,
      lastSavedAt: nowIso,
    };

    state.submissions.unshift({
      submissionId,
      attemptId,
      examId: exam.examId,
      studentId: studentUid,
      submittedAt: nowIso,
      answers: finalAnswers,
      evaluationStatus: 'evaluated',
      isAutoSubmit,
    });

    let obtainedMarks = 0;
    let totalMarks = 0;
    let correctCount = 0;
    let incorrectCount = 0;
    let unansweredCount = 0;

    for (const q of questions) {
      totalMarks += q.marks;
      const sel = finalAnswers[q.questionId];
      if (sel === undefined || sel === null) {
        unansweredCount += 1;
      } else if (sel === q.correctAnswer) {
        correctCount += 1;
        obtainedMarks += q.marks;
      } else {
        incorrectCount += 1;
        obtainedMarks -= exam.settings.negativeMarking;
      }
    }

    obtainedMarks = Math.max(0, Number(obtainedMarks.toFixed(2)));
    const effectiveTotal = totalMarks > 0 ? totalMarks : exam.totalMarks;
    const percentage = Number(((obtainedMarks / effectiveTotal) * 100).toFixed(2));
    const immediate = exam.settings.resultPublication === 'immediate';

    const resultId = attemptId;
    state.results.unshift({
      resultId,
      examId: exam.examId,
      examTitle: exam.title,
      subject: exam.subject,
      department: student?.department ?? exam.department,
      studentId: studentUid,
      studentName: student?.fullName ?? 'Student',
      studentRollId: student?.studentId ?? '',
      attemptId,
      submissionId,
      obtainedMarks,
      totalMarks: effectiveTotal,
      percentage,
      correctCount,
      incorrectCount,
      unansweredCount,
      resultStatus: obtainedMarks >= exam.passingMarks ? 'pass' : 'fail',
      published: immediate,
      publishedAt: immediate ? nowIso : null,
      evaluatedAt: nowIso,
    });

    const examResults = state.results.filter((r) => r.examId === exam.examId);
    const examIdx = state.exams.findIndex((e) => e.examId === exam.examId);
    if (examIdx !== -1 && examResults.length > 0) {
      const avg = examResults.reduce((s, r) => s + r.percentage, 0) / examResults.length;
      const passRate =
        (examResults.filter((r) => r.resultStatus === 'pass').length / examResults.length) * 100;
      state.exams[examIdx].stats = {
        submissionCount: examResults.length,
        averagePercentage: Number(avg.toFixed(1)),
        passRate: Number(passRate.toFixed(1)),
      };
    }

    appendDemoAuditLog(state, {
      actorUid: studentUid,
      actorRole: isAutoSubmit ? 'system' : 'student',
      action: isAutoSubmit ? 'EXAM_AUTO_SUBMITTED' : 'EXAM_SUBMITTED',
      targetType: 'submission',
      targetId: submissionId,
      metadata: { examId: exam.examId, attemptId },
    });

    saveDemoState(state);
    return { submissionId, resultId, alreadySubmitted: false };
  },

  async recordMonitoringEvent(
    attemptId: string,
    examId: string,
    studentId: string,
    eventType: 'tab_hidden' | 'tab_visible' | 'window_blur'
  ): Promise<void> {
    if (isFirebaseConfigured && db) {
      await addDoc(collection(db, 'monitoringEvents'), {
        attemptId,
        examId,
        studentId,
        eventType,
        timestamp: serverTimestamp(),
      }).catch(() => {});
      return;
    }

    const state = loadDemoState();
    state.monitoringEvents.unshift({
      eventId: `mon_${Date.now()}`,
      attemptId,
      examId,
      studentId,
      eventType,
      timestamp: new Date().toISOString(),
    });
    saveDemoState(state);
  },
};
