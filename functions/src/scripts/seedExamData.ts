/**
 * Seeds Firestore with:
 * 1) Synced user profiles for all existing Firebase Authentication users (preserving authenticated emails/roles)
 * 2) 10 Starter Question Bank MCQs
 * 3) 2 Live Published Examinations (both privateQuestions & sanitized studentQuestions)
 *
 * Usage:
 *   $env:GOOGLE_APPLICATION_CREDENTIALS="C:\path\to\serviceAccount.json"
 *   npm.cmd --prefix functions run seed:data
 */
import * as admin from 'firebase-admin';

if (!admin.apps.length) {
  admin.initializeApp();
}

const STARTER_QUESTIONS = [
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

async function main() {
  const db = admin.firestore();
  const auth = admin.auth();
  const FieldValue = admin.firestore.FieldValue;
  const Timestamp = admin.firestore.Timestamp;

  // 1. Sync all Firebase Auth users into Firestore users/{uid}
  const listRes = await auth.listUsers(100);
  let adminUid = 'cli-seed';
  for (const user of listRes.users) {
    const isAdmin = user.customClaims?.role === 'admin';
    if (isAdmin) adminUid = user.uid;
    const userRef = db.collection('users').doc(user.uid);
    const snap = await userRef.get();
    if (!snap.exists) {
      const emailPrefix = (user.email ?? 'user').split('@')[0];
      await userRef.set({
        uid: user.uid,
        fullName: user.displayName || emailPrefix,
        email: user.email ?? '',
        studentId: isAdmin ? 'ADMIN-001' : `STU-${user.uid.slice(0, 6).toUpperCase()}`,
        department: 'Computer Science',
        role: isAdmin ? 'admin' : 'student',
        accountStatus: user.disabled ? 'inactive' : 'active',
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });
      if (!isAdmin) {
        await auth.setCustomUserClaims(user.uid, { role: 'student' });
      }
      console.log(`Synced user ${user.email} (${isAdmin ? 'admin' : 'student'})`);
    }
  }

  // 2. Seed Question Bank
  const qBatch = db.batch();
  for (const q of STARTER_QUESTIONS) {
    qBatch.set(db.collection('questionBanks').doc(q.questionId), q, { merge: true });
  }
  await qBatch.commit();
  console.log(`Seeded ${STARTER_QUESTIONS.length} Question Bank items.`);

  // 3. Seed Live Exam
  const examId = 'exam-proctora-benchmark';
  const examRef = db.collection('exams').doc(examId);
  const examSnap = await examRef.get();
  if (!examSnap.exists) {
    const now = Date.now();
    const questions = STARTER_QUESTIONS.slice(0, 5);
    const batch = db.batch();
    batch.set(examRef, {
      examId,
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
      questionCount: questions.length,
      startTime: Timestamp.fromMillis(now - 60 * 60 * 1000),
      endTime: Timestamp.fromMillis(now + 14 * 24 * 60 * 60 * 1000),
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
      createdBy: adminUid,
      resultsPublished: true,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    });

    questions.forEach((q, idx) => {
      const qId = `bench-q${idx + 1}`;
      batch.set(examRef.collection('privateQuestions').doc(qId), {
        ...q,
        questionId: qId,
        order: idx,
        updatedAt: FieldValue.serverTimestamp(),
      });
      batch.set(examRef.collection('studentQuestions').doc(qId), {
        questionId: qId,
        questionText: q.questionText,
        options: q.options,
        marks: q.marks,
        subject: q.subject,
        topic: q.topic,
        difficulty: q.difficulty,
        order: idx,
      });
    });

    await batch.commit();
    console.log('Seeded live published exam: PROCTORA Cloud & Security Benchmark Test');
  } else {
    console.log('Live exam already exists, skipping.');
  }
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
