import { describe, expect, it } from 'vitest';
import { studentRegistrationSchema, loginSchema, examStep2Schema } from '@/schemas';
import { parseQuestionsCsv } from '@/utils/csv';
import { formatCountdown } from '@/utils/format';
import { DEPARTMENT_QUESTIONS } from '@/services/demo/starterContent';
import { DEPARTMENTS } from '@/types';

describe('PROCTORA Validation Schemas & Utilities', () => {
  it('validates strong student registration input and rejects mismatched passwords', () => {
    const valid = studentRegistrationSchema.safeParse({
      fullName: 'Aarav Sharma',
      email: 'aarav@university.edu',
      studentId: 'CS2026-041',
      department: 'Computer Science',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    expect(valid.success).toBe(true);

    const mismatched = studentRegistrationSchema.safeParse({
      fullName: 'Aarav Sharma',
      email: 'aarav@university.edu',
      studentId: 'CS2026-041',
      department: 'Computer Science',
      password: 'Password123',
      confirmPassword: 'Password999',
    });
    expect(mismatched.success).toBe(false);
  });

  it('rejects invalid login emails and short passwords', () => {
    const res = loginSchema.safeParse({ email: 'not-an-email', password: '123' });
    expect(res.success).toBe(false);
  });

  it('prevents passingMarks exceeding totalMarks in exam settings', () => {
    const res = examStep2Schema.safeParse({
      startTime: '2026-12-07T09:00',
      endTime: '2026-12-07T12:00',
      duration: 60,
      totalMarks: 20,
      passingMarks: 25,
      maxAttempts: 1,
      negativeMarking: 0,
      randomizeQuestions: false,
      resultPublication: 'manual',
    });
    expect(res.success).toBe(false);
  });

  it('parses CSV question rows with letter or numeric correct answers', () => {
    const csv = [
      'questionText,optionA,optionB,optionC,optionD,correctAnswer,marks,subject,topic,difficulty,explanation',
      '"What is 2+2?",3,4,5,6,B,5,Math,Arithmetic,easy,"Basic addition"',
      '"Which DB is serverless?",MySQL,Firestore,Oracle,SQLite,1,5,DBMS,NoSQL,medium,"Cloud Firestore"',
    ].join('\n');

    const { questions, errors } = parseQuestionsCsv(csv);
    expect(errors).toHaveLength(0);
    expect(questions).toHaveLength(2);
    expect(questions[0].correctAnswer).toBe(1);
    expect(questions[1].correctAnswer).toBe(1);
  });

  it('formats countdown timers cleanly', () => {
    expect(formatCountdown(65)).toBe('01:05');
    expect(formatCountdown(3661)).toBe('01:01:01');
  });

  it('provides an equal number of questions (5) and valid answer keys for every department', () => {
    for (const dept of DEPARTMENTS) {
      const deptQs = DEPARTMENT_QUESTIONS.filter((q) => q.department === dept);
      expect(deptQs).toHaveLength(5);
      for (const q of deptQs) {
        expect(q.options).toHaveLength(4);
        expect(q.correctAnswer).toBeGreaterThanOrEqual(0);
        expect(q.correctAnswer).toBeLessThanOrEqual(3);
        expect(q.explanation.length).toBeGreaterThan(5);
      }
    }
  });
});
