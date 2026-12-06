import { examService } from '@/services/exams/examService';
import { questionService } from '@/services/questions/questionService';
import { DEPARTMENTS, QuestionItem } from '@/types';

export interface DepartmentalQuestion extends QuestionItem {
  department: (typeof DEPARTMENTS)[number];
}

/**
 * Exactly 5 MCQs (with 4 options, correct answer key, and explanation)
 * for EACH of the 6 academic departments (30 questions total).
 */
export const DEPARTMENT_QUESTIONS: DepartmentalQuestion[] = [
  // 1. Computer Science (5)
  {
    questionId: 'qb-cs-001',
    department: 'Computer Science',
    subject: 'Data Structures & Algorithms',
    topic: 'Time Complexity',
    difficulty: 'easy',
    questionText: 'What is the worst-case time complexity of binary search on a sorted array of n elements?',
    options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
    correctAnswer: 1,
    marks: 5,
    explanation: 'Binary search halves the search interval on every comparison.',
  },
  {
    questionId: 'qb-cs-002',
    department: 'Computer Science',
    subject: 'Data Structures & Algorithms',
    topic: 'Graphs',
    difficulty: 'medium',
    questionText: 'Which data structure does Dijkstra’s shortest path algorithm use to greedily pick the next closest vertex?',
    options: ['Stack', 'Min-Priority Queue', 'Hash Set', 'Doubly Linked List'],
    correctAnswer: 1,
    marks: 5,
    explanation: 'A min-priority queue extracts the unvisited node with minimum tentative distance efficiently.',
  },
  {
    questionId: 'qb-cs-003',
    department: 'Computer Science',
    subject: 'Operating Systems',
    topic: 'Concurrency',
    difficulty: 'medium',
    questionText: 'Which condition is NOT one of the four Coffman conditions for deadlock?',
    options: ['Mutual exclusion', 'Hold and wait', 'Preemptive scheduling', 'Circular wait'],
    correctAnswer: 2,
    marks: 5,
    explanation: 'No preemption (not preemptive scheduling) is required for a deadlock.',
  },
  {
    questionId: 'qb-cs-004',
    department: 'Computer Science',
    subject: 'Software Engineering',
    topic: 'Idempotency',
    difficulty: 'hard',
    questionText: 'Why should an online examination submission endpoint be designed as idempotent?',
    options: [
      'To allow candidates to change answers after submission',
      'To prevent duplicate submissions and double evaluation during network retries',
      'To reduce CSS bundle size',
      'To skip authentication verification',
    ],
    correctAnswer: 1,
    marks: 5,
    explanation: 'Idempotent transactions ensure retries leave the exact same single submission.',
  },
  {
    questionId: 'qb-cs-005',
    department: 'Computer Science',
    subject: 'Operating Systems',
    topic: 'Memory Management',
    difficulty: 'easy',
    questionText: 'What hardware component translates virtual memory addresses to physical addresses?',
    options: ['ALU', 'MMU (Memory Management Unit)', 'DMA Controller', 'Program Counter'],
    correctAnswer: 1,
    marks: 5,
    explanation: 'The MMU performs virtual-to-physical address translation using page tables and the TLB.',
  },

  // 2. Information Technology (5)
  {
    questionId: 'qb-it-001',
    department: 'Information Technology',
    subject: 'Cloud Computing & Architecture',
    topic: 'Serverless Compute',
    difficulty: 'easy',
    questionText: 'Which characteristic best defines a serverless cloud function architecture?',
    options: [
      'Manually provisioning dedicated VMs before traffic spikes',
      'Event-driven execution with automatic scaling and pay-per-invocation billing',
      'Running a single stateful monolith on bare metal',
      'Requiring manual OS kernel patching on every worker',
    ],
    correctAnswer: 1,
    marks: 5,
    explanation: 'Serverless compute scales automatically on demand and bills only for actual execution.',
  },
  {
    questionId: 'qb-it-002',
    department: 'Information Technology',
    subject: 'Cloud Computing & Architecture',
    topic: 'Cloud Security',
    difficulty: 'medium',
    questionText: 'Why must examination answer keys never be stored in public client-readable documents?',
    options: [
      'JSON serialization fails on numeric arrays',
      'Browser network tools can inspect any payload readable by the client',
      'Firestore limits documents to 4 fields',
      'Browsers block HTTPS responses with strings',
    ],
    correctAnswer: 1,
    marks: 5,
    explanation: 'Answer keys must stay in admin-only or server-only documents inaccessible to students.',
  },
  {
    questionId: 'qb-it-003',
    department: 'Information Technology',
    subject: 'Computer Networks',
    topic: 'TLS & HTTPS',
    difficulty: 'easy',
    questionText: 'Which protocol encrypts application HTTP traffic in transit between browser and cloud?',
    options: ['ARP', 'TLS (Transport Layer Security)', 'ICMP', 'DHCP'],
    correctAnswer: 1,
    marks: 5,
    explanation: 'TLS provides confidentiality and integrity over TCP.',
  },
  {
    questionId: 'qb-it-004',
    department: 'Information Technology',
    subject: 'Cybersecurity Fundamentals',
    topic: 'Authorization',
    difficulty: 'medium',
    questionText: 'What is the most reliable way to enforce Administrator privileges in Firebase?',
    options: [
      'Saving role="admin" in browser localStorage',
      'Hiding the Admin button in React UI',
      'Verifying signed Firebase Auth custom claims in Security Rules and backend',
      'Passing ?role=admin in the URL',
    ],
    correctAnswer: 2,
    marks: 5,
    explanation: 'Signed JWT custom claims cannot be forged by the client.',
  },
  {
    questionId: 'qb-it-005',
    department: 'Information Technology',
    subject: 'Database Management Systems',
    topic: 'Transactions',
    difficulty: 'medium',
    questionText: 'Which ACID property guarantees an exam submission completes wholly or leaves state unchanged?',
    options: ['Atomicity', 'Consistency', 'Isolation', 'Durability'],
    correctAnswer: 0,
    marks: 5,
    explanation: 'Atomicity ensures all-or-nothing execution.',
  },

  // 3. Electronics & Communication (5)
  {
    questionId: 'qb-ec-001',
    department: 'Electronics & Communication',
    subject: 'Computer Networks',
    topic: 'Digital Modulation',
    difficulty: 'easy',
    questionText: 'According to the Nyquist sampling theorem, the minimum sampling rate to avoid aliasing is:',
    options: [
      'Equal to the highest signal frequency',
      'Twice the highest signal frequency',
      'Half the carrier frequency',
      'Four times the bandwidth',
    ],
    correctAnswer: 1,
    marks: 5,
    explanation: 'The Nyquist rate is 2 × f_max to accurately reconstruct a bandlimited signal.',
  },
  {
    questionId: 'qb-ec-002',
    department: 'Electronics & Communication',
    subject: 'Computer Networks',
    topic: 'Signal-to-Noise Ratio',
    difficulty: 'medium',
    questionText: 'Which theorem defines the maximum error-free channel capacity C = B log2(1 + S/N)?',
    options: ['Fourier Theorem', 'Shannon–Hartley Theorem', 'Gauss Law', 'Kirchhoff Voltage Law'],
    correctAnswer: 1,
    marks: 5,
    explanation: 'Shannon–Hartley relates channel capacity to bandwidth and signal-to-noise ratio.',
  },
  {
    questionId: 'qb-ec-003',
    department: 'Electronics & Communication',
    subject: 'Operating Systems',
    topic: 'Embedded Systems',
    difficulty: 'easy',
    questionText: 'Which digital logic gate outputs HIGH (1) only when all of its inputs are HIGH (1)?',
    options: ['OR gate', 'XOR gate', 'AND gate', 'NOR gate'],
    correctAnswer: 2,
    marks: 5,
    explanation: 'An AND gate outputs 1 if and only if every input is 1.',
  },
  {
    questionId: 'qb-ec-004',
    department: 'Electronics & Communication',
    subject: 'Computer Networks',
    topic: 'OSI Model',
    difficulty: 'medium',
    questionText: 'Which OSI layer handles MAC addressing and frame error detection on a local link?',
    options: ['Physical Layer', 'Data Link Layer', 'Transport Layer', 'Session Layer'],
    correctAnswer: 1,
    marks: 5,
    explanation: 'Layer 2 (Data Link Layer) manages MAC addresses and framing.',
  },
  {
    questionId: 'qb-ec-005',
    department: 'Electronics & Communication',
    subject: 'Cybersecurity Fundamentals',
    topic: 'Hardware Security',
    difficulty: 'hard',
    questionText: 'What is the primary role of a Trusted Platform Module (TPM) in embedded/client hardware?',
    options: [
      'Accelerate 3D graphics rendering',
      'Securely generate and store cryptographic keys in tamper-resistant hardware',
      'Increase RAM clock speed',
      'Manage Ethernet cable voltage',
    ],
    correctAnswer: 1,
    marks: 5,
    explanation: 'A TPM provides hardware-backed key storage and cryptographic attestation.',
  },

  // 4. Mechanical Engineering (5)
  {
    questionId: 'qb-me-001',
    department: 'Mechanical Engineering',
    subject: 'Software Engineering',
    topic: 'Thermodynamics',
    difficulty: 'easy',
    questionText: 'Which law of thermodynamics states that energy can neither be created nor destroyed, only transformed?',
    options: ['Zeroth Law', 'First Law', 'Second Law', 'Third Law'],
    correctAnswer: 1,
    marks: 5,
    explanation: 'The First Law of Thermodynamics expresses conservation of energy.',
  },
  {
    questionId: 'qb-me-002',
    department: 'Mechanical Engineering',
    subject: 'Software Engineering',
    topic: 'Mechanics of Materials',
    difficulty: 'medium',
    questionText: 'Within the elastic limit of a ductile material, Hooke’s law states that stress is proportional to:',
    options: ['Velocity', 'Strain', 'Thermal conductivity', 'Moment of inertia'],
    correctAnswer: 1,
    marks: 5,
    explanation: 'Hooke’s law relates stress = E × strain via Young’s modulus E.',
  },
  {
    questionId: 'qb-me-003',
    department: 'Mechanical Engineering',
    subject: 'Software Engineering',
    topic: 'Fluid Mechanics',
    difficulty: 'medium',
    questionText: 'Which dimensionless number predicts whether fluid flow in a pipe is laminar or turbulent?',
    options: ['Mach Number', 'Reynolds Number', 'Prandtl Number', 'Nusselt Number'],
    correctAnswer: 1,
    marks: 5,
    explanation: 'Reynolds number compares inertial forces to viscous forces.',
  },
  {
    questionId: 'qb-me-004',
    department: 'Mechanical Engineering',
    subject: 'Software Engineering',
    topic: 'Heat Transfer',
    difficulty: 'easy',
    questionText: 'Which mode of heat transfer requires no physical medium and can occur through a vacuum?',
    options: ['Conduction', 'Convection', 'Radiation', 'Advection'],
    correctAnswer: 2,
    marks: 5,
    explanation: 'Thermal radiation propagates as electromagnetic waves.',
  },
  {
    questionId: 'qb-me-005',
    department: 'Mechanical Engineering',
    subject: 'Software Engineering',
    topic: 'Manufacturing & CAD',
    difficulty: 'hard',
    questionText: 'In Finite Element Analysis (FEA), increasing mesh density around high-stress fillets primarily improves:',
    options: [
      'Material density',
      'Local stress-gradient accuracy',
      'Coolant flow rate',
      'Gear tooth pitch',
    ],
    correctAnswer: 1,
    marks: 5,
    explanation: 'Finer meshes capture steep stress concentrations accurately.',
  },

  // 5. Business Administration (5)
  {
    questionId: 'qb-ba-001',
    department: 'Business Administration',
    subject: 'Software Engineering',
    topic: 'Financial Accounting',
    difficulty: 'easy',
    questionText: 'Which fundamental accounting equation must always remain in balance on a Balance Sheet?',
    options: [
      'Revenue = Expenses + Profit',
      'Assets = Liabilities + Shareholders’ Equity',
      'Cash Flow = Net Income − Dividends',
      'Gross Margin = Sales − Tax',
    ],
    correctAnswer: 1,
    marks: 5,
    explanation: 'The accounting identity is Assets = Liabilities + Equity.',
  },
  {
    questionId: 'qb-ba-002',
    department: 'Business Administration',
    subject: 'Software Engineering',
    topic: 'Operations Management',
    difficulty: 'medium',
    questionText: 'In Critical Path Method (CPM) project scheduling, what is true of activities on the critical path?',
    options: [
      'They have the highest financial cost',
      'They have zero total float/slack',
      'They can be delayed without affecting the project deadline',
      'They require external contractors',
    ],
    correctAnswer: 1,
    marks: 5,
    explanation: 'Any delay on a critical-path task directly delays project completion.',
  },
  {
    questionId: 'qb-ba-003',
    department: 'Business Administration',
    subject: 'Database Management Systems',
    topic: 'Business Analytics',
    difficulty: 'easy',
    questionText: 'Which KPI measures the net profit generated relative to total investment cost?',
    options: ['ROI (Return on Investment)', 'Churn Rate', 'Inventory Turnover', 'Current Ratio'],
    correctAnswer: 0,
    marks: 5,
    explanation: 'ROI = (Net Gain / Investment Cost) × 100%.',
  },
  {
    questionId: 'qb-ba-004',
    department: 'Business Administration',
    subject: 'Cloud Computing & Architecture',
    topic: 'SaaS Economics',
    difficulty: 'medium',
    questionText: 'Why do educational institutions adopt serverless SaaS examination platforms over fixed on-premise servers?',
    options: [
      'Higher idle hardware maintenance costs',
      'Pay-per-use scalability during peak exam days with zero idle server overhead',
      'Manual software patching per classroom PC',
      'Eliminating user authentication',
    ],
    correctAnswer: 1,
    marks: 5,
    explanation: 'Serverless cloud platforms eliminate idle infrastructure costs while scaling for exam spikes.',
  },
  {
    questionId: 'qb-ba-005',
    department: 'Business Administration',
    subject: 'Cybersecurity Fundamentals',
    topic: 'Risk & Compliance',
    difficulty: 'hard',
    questionText: 'What is the primary governance purpose of maintaining immutable audit logs in institutional systems?',
    options: [
      'Increasing page load latency',
      'Providing verifiable accountability and compliance traceability for privileged actions',
      'Compressing user avatars',
      'Bypassing role-based access control',
    ],
    correctAnswer: 1,
    marks: 5,
    explanation: 'Audit logs ensure every administrative and exam action is traceable.',
  },

  // 6. Data Science & AI (5)
  {
    questionId: 'qb-ds-001',
    department: 'Data Science & AI',
    subject: 'Machine Learning',
    topic: 'Model Evaluation',
    difficulty: 'easy',
    questionText: 'Which metric is best suited for evaluating a binary classifier on a highly imbalanced fraud dataset?',
    options: ['Raw Accuracy', 'F1-Score / Precision-Recall AUC', 'R-Squared', 'Mean Absolute Error'],
    correctAnswer: 1,
    marks: 5,
    explanation: 'Accuracy is misleading on imbalanced classes; F1 and PR-AUC capture minority class performance.',
  },
  {
    questionId: 'qb-ds-002',
    department: 'Data Science & AI',
    subject: 'Machine Learning',
    topic: 'Overfitting',
    difficulty: 'medium',
    questionText: 'Which technique directly penalizes large model weights to reduce overfitting?',
    options: [
      'Removing validation splits',
      'L2 Regularization (Ridge)',
      'Increasing learning rate indefinitely',
      'Training on test labels',
    ],
    correctAnswer: 1,
    marks: 5,
    explanation: 'L2 regularization adds a squared weight penalty to the loss function.',
  },
  {
    questionId: 'qb-ds-003',
    department: 'Data Science & AI',
    subject: 'Machine Learning',
    topic: 'Unsupervised Learning',
    difficulty: 'easy',
    questionText: 'Which algorithm partitions unlabeled data into k clusters by minimizing within-cluster variance?',
    options: ['Linear Regression', 'K-Means Clustering', 'Naive Bayes', 'Logistic Regression'],
    correctAnswer: 1,
    marks: 5,
    explanation: 'K-Means iteratively assigns points to the nearest centroid and updates centroids.',
  },
  {
    questionId: 'qb-ds-004',
    department: 'Data Science & AI',
    subject: 'Database Management Systems',
    topic: 'NoSQL Indexing',
    difficulty: 'medium',
    questionText: 'In Cloud Firestore, when is a composite index explicitly required?',
    options: [
      'Single-field equality queries',
      'Fetching a document by ID',
      'Combining equality filters with range or sort clauses on a different field',
      'Deleting a document',
    ],
    correctAnswer: 2,
    marks: 5,
    explanation: 'Multi-field compound queries require composite indexes.',
  },
  {
    questionId: 'qb-ds-005',
    department: 'Data Science & AI',
    subject: 'Machine Learning',
    topic: 'Transformers & Attention',
    difficulty: 'hard',
    questionText: 'In scaled dot-product self-attention, why is the dot product divided by sqrt(d_k)?',
    options: [
      'To convert embeddings to integers',
      'To prevent large dot products from pushing softmax into regions with tiny gradients',
      'To reduce vocabulary size',
      'To remove positional encodings',
    ],
    correctAnswer: 1,
    marks: 5,
    explanation: 'Scaling by sqrt(d_k) keeps variance stable and avoids vanishing softmax gradients.',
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
  const missingQuestions = DEPARTMENT_QUESTIONS.filter((q) => !existingQIds.has(q.questionId));
  if (missingQuestions.length > 0) {
    await questionService.bulkImportQuestions(missingQuestions);
  }

  let examsCreated = 0;
  const now = Date.now();
  const startIso = new Date(now - 60 * 60 * 1000).toISOString();
  const endIso = new Date(now + 30 * 24 * 60 * 60 * 1000).toISOString();

  // Enforce 1 attempt on any previously seeded starter exams
  for (const ex of existingExams) {
    if (
      (ex.title.endsWith('— Core Assessment') ||
        ex.title === 'PROCTORA Institutional Benchmark Test (All Departments)') &&
      ex.settings.maxAttempts !== 1
    ) {
      await examService.updateExam(ex.examId, {
        settings: { ...ex.settings, maxAttempts: 1 },
      });
    }
  }

  // Create 1 published live assessment (5 questions = 25 marks) for EACH of the 6 departments
  for (const dept of DEPARTMENTS) {
    const deptTitle = `${dept} — Core Assessment`;
    const alreadyExists = existingExams.some((e) => e.title === deptTitle);
    if (alreadyExists) continue;

    const deptQuestions = DEPARTMENT_QUESTIONS.filter((q) => q.department === dept);
    await examService.createExam({
      title: deptTitle,
      description: `Departmental assessment for ${dept} containing ${deptQuestions.length} multiple-choice questions across core syllabus topics.`,
      subject: deptQuestions[0]?.subject ?? 'General',
      department: dept,
      instructions:
        'Read every question carefully. This assessment may be attempted only once. Your selected answers autosave continuously.',
      duration: 30,
      totalMarks: deptQuestions.reduce((s, q) => s + q.marks, 0),
      passingMarks: 15,
      startTime: startIso,
      endTime: endIso,
      status: 'published',
      assignmentMode: 'department',
      assignedStudentIds: [],
      assignedDepartments: [dept],
      settings: {
        maxAttempts: 1,
        negativeMarking: 0,
        randomizeQuestions: false,
        resultPublication: 'immediate',
        showAnswersAfterPublish: true,
      },
      questions: deptQuestions.map((q, idx) => ({
        ...q,
        questionId: `${q.questionId}-exam`,
        order: idx,
      })),
    });
    examsCreated += 1;
  }

  // Also ensure 1 cross-department general test (1 question from each of the 6 departments = 6 Qs)
  const generalTitle = 'PROCTORA Institutional Benchmark Test (All Departments)';
  if (!existingExams.some((e) => e.title === generalTitle)) {
    const onePerDept = DEPARTMENTS.map(
      (dept) => DEPARTMENT_QUESTIONS.find((q) => q.department === dept)!
    );
    await examService.createExam({
      title: generalTitle,
      description:
        'Institutional assessment open to all departments with balanced representation across every academic discipline.',
      subject: 'Cloud Computing & Architecture',
      department: 'Computer Science',
      instructions:
        'Open to all registered students across all departments (1 attempt allowed). Answers autosave automatically.',
      duration: 30,
      totalMarks: onePerDept.reduce((s, q) => s + q.marks, 0),
      passingMarks: 15,
      startTime: startIso,
      endTime: endIso,
      status: 'published',
      assignmentMode: 'all',
      assignedStudentIds: [],
      assignedDepartments: [],
      settings: {
        maxAttempts: 1,
        negativeMarking: 0,
        randomizeQuestions: false,
        resultPublication: 'immediate',
        showAnswersAfterPublish: true,
      },
      questions: onePerDept.map((q, idx) => ({
        ...q,
        questionId: `all-dept-q${idx + 1}`,
        order: idx,
      })),
    });
    examsCreated += 1;
  }

  return { questionsAdded: missingQuestions.length, examsCreated };
}
