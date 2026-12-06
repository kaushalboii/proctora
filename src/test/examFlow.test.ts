import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/services/firebase/config', () => ({
  isFirebaseConfigured: false,
  forceDemoMode: false,
  useEmulators: false,
  useCloudFunctions: false,
  app: null,
  auth: null,
  db: null,
  functions: null,
  storage: null,
  firebaseConfig: {},
}));

import { resetDemoState } from '@/services/demo/demoStore';
import { authService } from '@/services/auth/authService';
import { examService } from '@/services/exams/examService';
import { resultService } from '@/services/results/resultService';
import { studentService } from '@/services/students/studentService';

describe('PROCTORA Core Security & Assessment Workflows', () => {
  beforeEach(() => {
    window.localStorage.clear();
    resetDemoState();
  });

  it('registers a student strictly with student role and prevents admin portal login', async () => {
    const profile = await authService.registerStudent({
      fullName: 'Neha Kulkarni',
      email: 'neha.k@proctora.edu',
      studentId: 'CS2026-099',
      department: 'Computer Science',
      password: 'Password123',
    });

    expect(profile.role).toBe('student');
    expect(profile.accountStatus).toBe('active');

    await expect(
      authService.login({
        email: 'neha.k@proctora.edu',
        password: 'Password123',
        expectedRole: 'admin',
      })
    ).rejects.toThrow(/Administrator privileges/i);
  });

  it('strips answer keys from getExamQuestions and evaluates submission idempotently on server', async () => {
    const student = await authService.login({
      email: 'student@proctora.edu',
      password: 'Student@123',
      expectedRole: 'student',
    });

    const { attemptId } = await examService.startExam('exam-cloud-midterm', student.uid);
    const payload = await examService.getExamQuestions(attemptId, student.uid);

    expect(payload.questions.length).toBeGreaterThan(0);
    // Ensure answer keys & explanations are never leaked to student client
    for (const q of payload.questions) {
      expect((q as unknown as Record<string, unknown>).correctAnswer).toBeUndefined();
      expect((q as unknown as Record<string, unknown>).explanation).toBeUndefined();
    }

    // Autosave partial answers and restore
    const partial = { [payload.questions[0].questionId]: 1 };
    await examService.saveExamAnswers(attemptId, student.uid, partial, [
      payload.questions[0].questionId,
    ]);
    const restored = await examService.getExamQuestions(attemptId, student.uid);
    expect(restored.attempt.answers[payload.questions[0].questionId]).toBe(1);
    expect(restored.attempt.flaggedQuestionIds).toContain(payload.questions[0].questionId);

    // Submit & verify idempotency
    const firstSubmit = await examService.submitExam(attemptId, student.uid, partial, false);
    const secondSubmit = await examService.submitExam(attemptId, student.uid, partial, false);
    expect(firstSubmit.alreadySubmitted).toBe(false);
    expect(secondSubmit.alreadySubmitted).toBe(true);
    expect(secondSubmit.submissionId).toBe(firstSubmit.submissionId);

    // Ensure published results appear for the student
    const studentResults = await resultService.listResultsForStudent(student.uid);
    expect(studentResults.some((r) => r.attemptId === attemptId)).toBe(true);
  });

  it('prevents deactivated students from logging in', async () => {
    await studentService.updateStudentStatus('student-demo-001', 'inactive');
    await expect(
      authService.login({
        email: 'student@proctora.edu',
        password: 'Student@123',
        expectedRole: 'student',
      })
    ).rejects.toThrow(/deactivated/i);
  });

  it('enforces single-attempt exams and supports 1-click evaluateAndPublishAllResults', async () => {
    const student = await authService.login({
      email: 'student@proctora.edu',
      password: 'Student@123',
      expectedRole: 'student',
    });

    const examId = await examService.createExam({
      title: 'Single Attempt Verification Exam',
      description: 'Tests 1-attempt restriction and 1-click publish all.',
      subject: 'Cloud Computing & Architecture',
      department: 'Computer Science',
      instructions: 'One attempt only.',
      duration: 20,
      totalMarks: 5,
      passingMarks: 5,
      startTime: new Date(Date.now() - 60000).toISOString(),
      endTime: new Date(Date.now() + 3600000).toISOString(),
      status: 'published',
      assignmentMode: 'all',
      assignedStudentIds: [],
      assignedDepartments: [],
      settings: {
        maxAttempts: 1,
        negativeMarking: 0,
        randomizeQuestions: false,
        resultPublication: 'manual',
        showAnswersAfterPublish: true,
      },
      questions: [
        {
          questionId: 'single-q1',
          subject: 'Cloud Computing & Architecture',
          topic: 'Security',
          difficulty: 'easy',
          questionText: 'Where should answer keys be stored?',
          options: ['Browser JS', 'Admin-only collection', 'URL params', 'CSS'],
          correctAnswer: 1,
          marks: 5,
          explanation: 'Admin-only collection.',
          order: 0,
        },
      ],
    });

    const { attemptId } = await examService.startExam(examId, student.uid);
    await examService.submitExam(attemptId, student.uid, { 'single-q1': 1 }, false);

    // Second attempt must be blocked
    await expect(examService.startExam(examId, student.uid)).rejects.toThrow(/attempts reached/i);

    // Before 1-click publish, student does not see manual result
    const beforePub = await resultService.listResultsForStudent(student.uid);
    expect(beforePub.some((r) => r.examId === examId)).toBe(false);

    // Admin clicks 1-click Evaluate & Publish All Results
    await resultService.evaluateAndPublishAllResults();
    const afterPub = await resultService.listResultsForStudent(student.uid);
    const matched = afterPub.find((r) => r.examId === examId);
    expect(matched).toBeDefined();
    expect(matched?.obtainedMarks).toBe(5);
    expect(matched?.resultStatus).toBe('pass');
  });
});
