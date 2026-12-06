import { examService } from '@/services/exams/examService';
import { questionService } from '@/services/questions/questionService';
import { QuestionItem } from '@/types';

export const STARTER_QUESTIONS: QuestionItem[] = [
  {
    questionId: 'qb-cloud-001',
    subject: 'Cloud Computing & Architecture',
    topic: 'Serverless Compute',
    difficulty: 'easy',
    questionText: 'Which characteristic best defines a serverless cloud function architecture?',
    options: [
      'Provisioning dedicated virtual machines manually before traffic spikes',
      'Event-driven execution with automatic scaling and pay-per-invocation billing',
      'Running a single monolithic stateful process on bare-metal hardware',
      'Requiring manual OS kernel patching on every worker node',
    ],
    correctAnswer: 1,
    marks: 5,
    explanation: 'Serverless functions scale automatically on demand and charge only for execution time.',
  },
  {
    questionId: 'qb-cloud-002',
    subject: 'Cloud Computing & Architecture',
    topic: 'Cloud Security',
    difficulty: 'medium',
    questionText: 'Why must examination answer keys never be stored in public client-readable documents?',
    options: [
      'Because JSON serialization fails on numeric arrays',
      'Because client bundles and public Firestore reads can be inspected via network tools',
      'Because Firestore limits documents to 4 fields',
      'Because browsers block HTTPS responses containing strings',
    ],
    correctAnswer: 1,
    marks: 5,
    explanation: 'Any data readable by the student browser can be inspected in DevTools; answer keys belong in admin-only collections.',
  },
  {
    questionId: 'qb-dbms-003',
    subject: 'Database Management Systems',
    topic: 'Transactions',
    difficulty: 'medium',
    questionText: 'Which ACID property guarantees that a multi-document exam submission either completes fully or leaves the database unchanged?',
    options: ['Atomicity', 'Consistency', 'Isolation', 'Durability'],
    correctAnswer: 0,
    marks: 5,
    explanation: 'Atomicity ensures an all-or-nothing execution unit for database transactions.',
  },
  {
    questionId: 'qb-dbms-004',
    subject: 'Database Management Systems',
    topic: 'NoSQL Indexing',
    difficulty: 'hard',
    questionText: 'In Cloud Firestore, when is a composite index explicitly required?',
    options: [
      'For every single-field equality query',
      'When querying by document ID only',
      'When combining equality filters on one field with range or sort clauses on another field',
      'When storing arrays inside a subcollection',
    ],
    correctAnswer: 2,
    marks: 5,
    explanation: 'Compound queries across multiple fields (equality + range/orderBy) require composite indexes.',
  },
  {
    questionId: 'qb-sec-005',
    subject: 'Cybersecurity Fundamentals',
    topic: 'Authorization',
    difficulty: 'medium',
    questionText: 'What is the most reliable way to enforce Administrator privileges in a Firebase application?',
    options: [
      'Checking a boolean flag saved in browser localStorage',
      'Hiding the Admin navigation link in React state',
      'Verifying Firebase Auth custom claims on Cloud Functions and Firestore Security Rules',
      'Passing ?role=admin in the URL query string',
    ],
    correctAnswer: 2,
    marks: 5,
    explanation: 'Signed JWT custom claims verified server-side and in Firestore rules cannot be forged by clients.',
  },
  {
    questionId: 'qb-dsa-006',
    subject: 'Data Structures & Algorithms',
    topic: 'Time Complexity',
    difficulty: 'easy',
    questionText: 'What is the worst-case time complexity of binary search on a sorted array of size n?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctAnswer: 1,
    marks: 5,
    explanation: 'Binary search halves the search interval at each comparison step.',
  },
  {
    questionId: 'qb-dsa-007',
    subject: 'Data Structures & Algorithms',
    topic: 'Graphs',
    difficulty: 'medium',
    questionText: 'Which traversal strategy is used by Dijkstra’s shortest path algorithm with non-negative edge weights?',
    options: [
      'Depth-first backtracking',
      'Greedy relaxation using a priority queue',
      'Randomized spanning tree sampling',
      'Post-order binary recursion',
    ],
    correctAnswer: 1,
    marks: 5,
    explanation: 'Dijkstra greedily selects the unvisited vertex with the smallest tentative distance via a min-priority queue.',
  },
  {
    questionId: 'qb-os-008',
    subject: 'Operating Systems',
    topic: 'Concurrency',
    difficulty: 'medium',
    questionText: 'Which condition is NOT one of the four Coffman conditions required for a deadlock?',
    options: ['Mutual exclusion', 'Hold and wait', 'Preemptive scheduling', 'Circular wait'],
    correctAnswer: 2,
    marks: 5,
    explanation: 'No preemption (not preemptive scheduling) is a Coffman condition for deadlock.',
  },
  {
    questionId: 'qb-net-009',
    subject: 'Computer Networks',
    topic: 'TLS & HTTPS',
    difficulty: 'easy',
    questionText: 'Which protocol layer provides encrypted transport between the browser and cloud endpoints?',
    options: ['ARP', 'TLS over TCP', 'ICMP', 'DNS'],
    correctAnswer: 1,
    marks: 5,
    explanation: 'Transport Layer Security (TLS) encrypts application traffic over TCP.',
  },
  {
    questionId: 'qb-se-010',
    subject: 'Software Engineering',
    topic: 'Idempotency',
    difficulty: 'hard',
    questionText: 'Why should an exam submission API endpoint be designed as idempotent?',
    options: [
      'To allow students to change answers after submission',
      'To prevent duplicate submissions and double evaluation if a client retries after a network timeout',
      'To reduce browser CSS bundle size',
      'To bypass authentication token verification',
    ],
    correctAnswer: 1,
    marks: 5,
    explanation: 'Idempotency guarantees repeated requests produce the exact same state and single result record.',
  },
];

export async function seedStarterExamSuite(): Promise<{
  questionsAdded: number;
  examsCreated: number;
}> {
  const [existingQuestions, existingExams] = await Promise.all([
    questionService.listQuestionBank(),
    examService.listExamsForAdmin(),
  ]);

  const existingQIds = new Set(existingQuestions.map((q) => q.questionId));
  const missingQuestions = STARTER_QUESTIONS.filter((q) => !existingQIds.has(q.questionId));
  if (missingQuestions.length > 0) {
    await questionService.bulkImportQuestions(missingQuestions);
  }

  let examsCreated = 0;
  const hasBenchmarkExam = existingExams.some((e) =>
    e.title.includes('PROCTORA Cloud & Security Benchmark Test')
  );

  if (!hasBenchmarkExam) {
    const now = Date.now();
    await examService.createExam({
      title: 'PROCTORA Cloud & Security Benchmark Test',
      description:
        'Live assessment covering serverless architecture, Cloud Firestore ACID transactions, custom-claim RBAC, and idempotent API design.',
      subject: 'Cloud Computing & Architecture',
      department: 'Computer Science',
      instructions:
        'Read each question carefully. Your answers autosave automatically. Once submitted, results are evaluated by the administrator.',
      duration: 30,
      totalMarks: 25,
      passingMarks: 15,
      startTime: new Date(now - 60 * 60 * 1000).toISOString(),
      endTime: new Date(now + 14 * 24 * 60 * 60 * 1000).toISOString(),
      status: 'published',
      assignmentMode: 'all',
      assignedStudentIds: [],
      assignedDepartments: [],
      settings: {
        maxAttempts: 2,
        negativeMarking: 0,
        randomizeQuestions: false,
        resultPublication: 'immediate',
        showAnswersAfterPublish: true,
      },
      questions: STARTER_QUESTIONS.slice(0, 5).map((q, idx) => ({
        ...q,
        questionId: `bench-q${idx + 1}`,
        order: idx,
      })),
    });
    examsCreated += 1;
  }

  const hasDsaExam = existingExams.some((e) =>
    e.title.includes('Algorithms, OS & Networking Readiness Test')
  );
  if (!hasDsaExam) {
    const now = Date.now();
    await examService.createExam({
      title: 'Algorithms, OS & Networking Readiness Test',
      description:
        'Core computer science assessment covering binary search complexity, Dijkstra shortest paths, deadlocks, and TLS security.',
      subject: 'Data Structures & Algorithms',
      department: 'Computer Science',
      instructions:
        'Read every option carefully before submitting. Negative marking does not apply.',
      duration: 25,
      totalMarks: 20,
      passingMarks: 10,
      startTime: new Date(now - 30 * 60 * 1000).toISOString(),
      endTime: new Date(now + 14 * 24 * 60 * 60 * 1000).toISOString(),
      status: 'published',
      assignmentMode: 'all',
      assignedStudentIds: [],
      assignedDepartments: [],
      settings: {
        maxAttempts: 1,
        negativeMarking: 0,
        randomizeQuestions: true,
        resultPublication: 'manual',
        showAnswersAfterPublish: true,
      },
      questions: STARTER_QUESTIONS.slice(5, 9).map((q, idx) => ({
        ...q,
        questionId: `dsa-q${idx + 1}`,
        order: idx,
      })),
    });
    examsCreated += 1;
  }

  return { questionsAdded: missingQuestions.length, examsCreated };
}
