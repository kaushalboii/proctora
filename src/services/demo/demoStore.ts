import {
  AuditLog,
  Exam,
  ExamAttempt,
  ExamResult,
  MonitoringEvent,
  QuestionItem,
  Submission,
  UserProfile,
} from '@/types';

const STORAGE_KEY = 'proctora_demo_sandbox_v1';

export interface DemoDatabaseState {
  users: UserProfile[];
  passwords: Record<string, string>;
  exams: Exam[];
  examQuestions: Record<string, QuestionItem[]>;
  questionBank: QuestionItem[];
  attempts: ExamAttempt[];
  submissions: Submission[];
  results: ExamResult[];
  auditLogs: AuditLog[];
  monitoringEvents: MonitoringEvent[];
  currentUserId: string | null;
}

function nowOffsetIso(minutesOffset: number): string {
  return new Date(Date.now() + minutesOffset * 60 * 1000).toISOString();
}

function buildInitialSeed(): DemoDatabaseState {
  const createdAt = nowOffsetIso(-60 * 24 * 14);
  const users: UserProfile[] = [
    {
      uid: 'admin-demo-001',
      fullName: 'Dr. Ananya Rao',
      email: 'admin@proctora.edu',
      studentId: 'ADMIN-001',
      department: 'Computer Science',
      role: 'admin',
      accountStatus: 'active',
      emailVerified: true,
      createdAt,
      updatedAt: createdAt,
    },
    {
      uid: 'student-demo-001',
      fullName: 'Aarav Sharma',
      email: 'student@proctora.edu',
      studentId: 'CS2026-041',
      department: 'Computer Science',
      role: 'student',
      accountStatus: 'active',
      emailVerified: true,
      createdAt: nowOffsetIso(-60 * 24 * 10),
      updatedAt: nowOffsetIso(-60 * 24 * 10),
    },
    {
      uid: 'student-demo-002',
      fullName: 'Priya Nair',
      email: 'priya.nair@proctora.edu',
      studentId: 'CS2026-042',
      department: 'Computer Science',
      role: 'student',
      accountStatus: 'active',
      emailVerified: true,
      createdAt: nowOffsetIso(-60 * 24 * 9),
      updatedAt: nowOffsetIso(-60 * 24 * 9),
    },
    {
      uid: 'student-demo-003',
      fullName: 'Rohan Verma',
      email: 'rohan.verma@proctora.edu',
      studentId: 'IT2026-018',
      department: 'Information Technology',
      role: 'student',
      accountStatus: 'active',
      emailVerified: true,
      createdAt: nowOffsetIso(-60 * 24 * 7),
      updatedAt: nowOffsetIso(-60 * 24 * 7),
    },
    {
      uid: 'student-demo-004',
      fullName: 'Meera Krishnan',
      email: 'meera.k@proctora.edu',
      studentId: 'DS2026-009',
      department: 'Data Science & AI',
      role: 'student',
      accountStatus: 'active',
      emailVerified: true,
      createdAt: nowOffsetIso(-60 * 24 * 5),
      updatedAt: nowOffsetIso(-60 * 24 * 5),
    },
    {
      uid: 'student-demo-005',
      fullName: 'Kabir Mehta',
      email: 'kabir.m@proctora.edu',
      studentId: 'EC2026-033',
      department: 'Electronics & Communication',
      role: 'student',
      accountStatus: 'inactive',
      emailVerified: false,
      createdAt: nowOffsetIso(-60 * 24 * 3),
      updatedAt: nowOffsetIso(-60 * 24 * 2),
    },
  ];

  const passwords: Record<string, string> = {
    'admin@proctora.edu': 'Admin@123',
    'student@proctora.edu': 'Student@123',
    'priya.nair@proctora.edu': 'Student@123',
    'rohan.verma@proctora.edu': 'Student@123',
    'meera.k@proctora.edu': 'Student@123',
    'kabir.m@proctora.edu': 'Student@123',
  };

  const questionBank: QuestionItem[] = [
    {
      questionId: 'qb-001',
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
      questionId: 'qb-002',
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
      explanation: 'Any data readable by the student browser can be inspected in DevTools; answer keys belong in server-only collections.',
    },
    {
      questionId: 'qb-003',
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
      questionId: 'qb-004',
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
      questionId: 'qb-005',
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
      questionId: 'qb-006',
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
      questionId: 'qb-007',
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
      questionId: 'qb-008',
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
      questionId: 'qb-009',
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
      questionId: 'qb-010',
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

  const exam1Questions: QuestionItem[] = [
    { ...questionBank[0], questionId: 'ex1-q1', order: 0 },
    { ...questionBank[1], questionId: 'ex1-q2', order: 1 },
    { ...questionBank[2], questionId: 'ex1-q3', order: 2 },
    { ...questionBank[4], questionId: 'ex1-q4', order: 3 },
    { ...questionBank[9], questionId: 'ex1-q5', order: 4 },
  ];

  const exam2Questions: QuestionItem[] = [
    { ...questionBank[5], questionId: 'ex2-q1', order: 0 },
    { ...questionBank[6], questionId: 'ex2-q2', order: 1 },
    { ...questionBank[7], questionId: 'ex2-q3', order: 2 },
    { ...questionBank[8], questionId: 'ex2-q4', order: 3 },
  ];

  const exam3Questions: QuestionItem[] = [
    { ...questionBank[2], questionId: 'ex3-q1', order: 0 },
    { ...questionBank[3], questionId: 'ex3-q2', order: 1 },
    { ...questionBank[0], questionId: 'ex3-q3', order: 2 },
    { ...questionBank[1], questionId: 'ex3-q4', order: 3 },
  ];

  const exams: Exam[] = [
    {
      examId: 'exam-cloud-midterm',
      title: 'Cloud Architecture & Serverless Security Assessment',
      description:
        'Mid-semester evaluation covering serverless computing, Firestore transactions, role-based access control, and idempotent API design.',
      subject: 'Cloud Computing & Architecture',
      department: 'Computer Science',
      instructions:
        'Read each question carefully. Your answers are saved automatically every few seconds. Submission is final and evaluated on the server.',
      duration: 30,
      totalMarks: 25,
      passingMarks: 15,
      questionCount: exam1Questions.length,
      startTime: nowOffsetIso(-120),
      endTime: nowOffsetIso(60 * 24 * 7),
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
      createdBy: 'admin-demo-001',
      resultsPublished: true,
      stats: { submissionCount: 2, averagePercentage: 84, passRate: 100 },
      createdAt: nowOffsetIso(-60 * 48),
      updatedAt: nowOffsetIso(-60 * 12),
    },
    {
      examId: 'exam-dsa-upcoming',
      title: 'Algorithms, Systems & Networking Readiness Test',
      description:
        'Scheduled departmental benchmark covering algorithmic complexity, graph shortest paths, operating system deadlocks, and TLS security.',
      subject: 'Data Structures & Algorithms',
      department: 'Computer Science',
      instructions:
        'Calculator not permitted. Timer starts when you click Start Examination and cannot exceed the scheduled closing window.',
      duration: 45,
      totalMarks: 20,
      passingMarks: 10,
      questionCount: exam2Questions.length,
      startTime: nowOffsetIso(60 * 24 * 2),
      endTime: nowOffsetIso(60 * 24 * 9),
      status: 'published',
      assignmentMode: 'all',
      assignedStudentIds: [],
      assignedDepartments: [],
      settings: {
        maxAttempts: 1,
        negativeMarking: 0.25,
        randomizeQuestions: true,
        resultPublication: 'manual',
        showAnswersAfterPublish: true,
      },
      createdBy: 'admin-demo-001',
      resultsPublished: false,
      stats: { submissionCount: 0, averagePercentage: 0, passRate: 0 },
      createdAt: nowOffsetIso(-60 * 24),
      updatedAt: nowOffsetIso(-60 * 6),
    },
    {
      examId: 'exam-dbms-completed',
      title: 'Database Systems & Cloud Indexing Evaluation',
      description:
        'Completed assessment evaluating ACID guarantees, composite Firestore indexing, and serverless data isolation.',
      subject: 'Database Management Systems',
      department: 'Computer Science',
      instructions: 'Standard multiple-choice assessment. Single attempt.',
      duration: 25,
      totalMarks: 20,
      passingMarks: 10,
      questionCount: exam3Questions.length,
      startTime: nowOffsetIso(-60 * 24 * 6),
      endTime: nowOffsetIso(-60 * 24 * 4),
      status: 'completed',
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
      createdBy: 'admin-demo-001',
      resultsPublished: true,
      stats: { submissionCount: 3, averagePercentage: 75, passRate: 66.7 },
      createdAt: nowOffsetIso(-60 * 24 * 8),
      updatedAt: nowOffsetIso(-60 * 24 * 4),
    },
    {
      examId: 'exam-cyber-draft',
      title: 'Enterprise Identity & App Check Audit (Draft)',
      description: 'Draft examination being prepared for upcoming Information Technology cohort.',
      subject: 'Cybersecurity Fundamentals',
      department: 'Information Technology',
      instructions: 'Draft instructions.',
      duration: 40,
      totalMarks: 20,
      passingMarks: 12,
      questionCount: 2,
      startTime: nowOffsetIso(60 * 24 * 10),
      endTime: nowOffsetIso(60 * 24 * 14),
      status: 'draft',
      assignmentMode: 'department',
      assignedStudentIds: [],
      assignedDepartments: ['Information Technology'],
      settings: {
        maxAttempts: 1,
        negativeMarking: 0,
        randomizeQuestions: false,
        resultPublication: 'manual',
        showAnswersAfterPublish: true,
      },
      createdBy: 'admin-demo-001',
      resultsPublished: false,
      stats: { submissionCount: 0, averagePercentage: 0, passRate: 0 },
      createdAt: nowOffsetIso(-60 * 10),
      updatedAt: nowOffsetIso(-60 * 2),
    },
  ];

  const attempts: ExamAttempt[] = [
    {
      attemptId: 'att-seed-001',
      examId: 'exam-dbms-completed',
      studentId: 'student-demo-001',
      startedAt: nowOffsetIso(-60 * 24 * 5),
      deadline: nowOffsetIso(-60 * 24 * 5 + 25),
      status: 'submitted',
      answers: { 'ex3-q1': 0, 'ex3-q2': 2, 'ex3-q3': 1, 'ex3-q4': 1 },
      flaggedQuestionIds: [],
      lastSavedAt: nowOffsetIso(-60 * 24 * 5 + 18),
      submissionId: 'sub-seed-001',
    },
    {
      attemptId: 'att-seed-002',
      examId: 'exam-dbms-completed',
      studentId: 'student-demo-002',
      startedAt: nowOffsetIso(-60 * 24 * 5),
      deadline: nowOffsetIso(-60 * 24 * 5 + 25),
      status: 'submitted',
      answers: { 'ex3-q1': 0, 'ex3-q2': 2, 'ex3-q3': 1, 'ex3-q4': 0 },
      flaggedQuestionIds: [],
      lastSavedAt: nowOffsetIso(-60 * 24 * 5 + 20),
      submissionId: 'sub-seed-002',
    },
    {
      attemptId: 'att-seed-003',
      examId: 'exam-dbms-completed',
      studentId: 'student-demo-003',
      startedAt: nowOffsetIso(-60 * 24 * 5),
      deadline: nowOffsetIso(-60 * 24 * 5 + 25),
      status: 'submitted',
      answers: { 'ex3-q1': 1, 'ex3-q2': 0, 'ex3-q3': 1, 'ex3-q4': 0 },
      flaggedQuestionIds: [],
      lastSavedAt: nowOffsetIso(-60 * 24 * 5 + 22),
      submissionId: 'sub-seed-003',
    },
  ];

  const submissions: Submission[] = [
    {
      submissionId: 'sub-seed-001',
      attemptId: 'att-seed-001',
      examId: 'exam-dbms-completed',
      studentId: 'student-demo-001',
      submittedAt: nowOffsetIso(-60 * 24 * 5 + 19),
      answers: { 'ex3-q1': 0, 'ex3-q2': 2, 'ex3-q3': 1, 'ex3-q4': 1 },
      evaluationStatus: 'evaluated',
      isAutoSubmit: false,
    },
    {
      submissionId: 'sub-seed-002',
      attemptId: 'att-seed-002',
      examId: 'exam-dbms-completed',
      studentId: 'student-demo-002',
      submittedAt: nowOffsetIso(-60 * 24 * 5 + 21),
      answers: { 'ex3-q1': 0, 'ex3-q2': 2, 'ex3-q3': 1, 'ex3-q4': 0 },
      evaluationStatus: 'evaluated',
      isAutoSubmit: false,
    },
    {
      submissionId: 'sub-seed-003',
      attemptId: 'att-seed-003',
      examId: 'exam-dbms-completed',
      studentId: 'student-demo-003',
      submittedAt: nowOffsetIso(-60 * 24 * 5 + 23),
      answers: { 'ex3-q1': 1, 'ex3-q2': 0, 'ex3-q3': 1, 'ex3-q4': 0 },
      evaluationStatus: 'evaluated',
      isAutoSubmit: false,
    },
  ];

  const results: ExamResult[] = [
    {
      resultId: 'att-seed-001',
      examId: 'exam-dbms-completed',
      examTitle: 'Database Systems & Cloud Indexing Evaluation',
      subject: 'Database Management Systems',
      department: 'Computer Science',
      studentId: 'student-demo-001',
      studentName: 'Aarav Sharma',
      studentRollId: 'CS2026-041',
      attemptId: 'att-seed-001',
      submissionId: 'sub-seed-001',
      obtainedMarks: 20,
      totalMarks: 20,
      percentage: 100,
      correctCount: 4,
      incorrectCount: 0,
      unansweredCount: 0,
      resultStatus: 'pass',
      published: true,
      publishedAt: nowOffsetIso(-60 * 24 * 4),
      evaluatedAt: nowOffsetIso(-60 * 24 * 5 + 19),
    },
    {
      resultId: 'att-seed-002',
      examId: 'exam-dbms-completed',
      examTitle: 'Database Systems & Cloud Indexing Evaluation',
      subject: 'Database Management Systems',
      department: 'Computer Science',
      studentId: 'student-demo-002',
      studentName: 'Priya Nair',
      studentRollId: 'CS2026-042',
      attemptId: 'att-seed-002',
      submissionId: 'sub-seed-002',
      obtainedMarks: 15,
      totalMarks: 20,
      percentage: 75,
      correctCount: 3,
      incorrectCount: 1,
      unansweredCount: 0,
      resultStatus: 'pass',
      published: true,
      publishedAt: nowOffsetIso(-60 * 24 * 4),
      evaluatedAt: nowOffsetIso(-60 * 24 * 5 + 21),
    },
    {
      resultId: 'att-seed-003',
      examId: 'exam-dbms-completed',
      examTitle: 'Database Systems & Cloud Indexing Evaluation',
      subject: 'Database Management Systems',
      department: 'Information Technology',
      studentId: 'student-demo-003',
      studentName: 'Rohan Verma',
      studentRollId: 'IT2026-018',
      attemptId: 'att-seed-003',
      submissionId: 'sub-seed-003',
      obtainedMarks: 5,
      totalMarks: 20,
      percentage: 25,
      correctCount: 1,
      incorrectCount: 3,
      unansweredCount: 0,
      resultStatus: 'fail',
      published: true,
      publishedAt: nowOffsetIso(-60 * 24 * 4),
      evaluatedAt: nowOffsetIso(-60 * 24 * 5 + 23),
    },
  ];

  const auditLogs: AuditLog[] = [
    {
      logId: 'log-001',
      actorUid: 'admin-demo-001',
      actorRole: 'admin',
      action: 'EXAM_CREATED',
      targetType: 'exam',
      targetId: 'exam-cloud-midterm',
      metadata: { title: 'Cloud Architecture & Serverless Security Assessment' },
      createdAt: nowOffsetIso(-60 * 48),
    },
    {
      logId: 'log-002',
      actorUid: 'admin-demo-001',
      actorRole: 'admin',
      action: 'RESULTS_PUBLISHED',
      targetType: 'exam',
      targetId: 'exam-dbms-completed',
      metadata: { affectedCount: 3 },
      createdAt: nowOffsetIso(-60 * 24 * 4),
    },
    {
      logId: 'log-003',
      actorUid: 'student-demo-001',
      actorRole: 'student',
      action: 'EXAM_SUBMITTED',
      targetType: 'submission',
      targetId: 'sub-seed-001',
      metadata: { examId: 'exam-dbms-completed' },
      createdAt: nowOffsetIso(-60 * 24 * 5 + 19),
    },
  ];

  return {
    users,
    passwords,
    exams,
    examQuestions: {
      'exam-cloud-midterm': exam1Questions,
      'exam-dsa-upcoming': exam2Questions,
      'exam-dbms-completed': exam3Questions,
      'exam-cyber-draft': [questionBank[4], questionBank[8]],
    },
    questionBank,
    attempts,
    submissions,
    results,
    auditLogs,
    monitoringEvents: [],
    currentUserId: null,
  };
}

export function loadDemoState(): DemoDatabaseState {
  if (typeof window === 'undefined') {
    return buildInitialSeed();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = buildInitialSeed();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as DemoDatabaseState;
  } catch {
    return buildInitialSeed();
  }
}

export function saveDemoState(state: DemoDatabaseState): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function resetDemoState(): DemoDatabaseState {
  const seed = buildInitialSeed();
  saveDemoState(seed);
  return seed;
}

export function appendDemoAuditLog(
  state: DemoDatabaseState,
  entry: Omit<AuditLog, 'logId' | 'createdAt'>
): void {
  state.auditLogs.unshift({
    ...entry,
    logId: `log_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    createdAt: new Date().toISOString(),
  });
}
