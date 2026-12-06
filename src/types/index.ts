export type UserRole = 'admin' | 'student';

export type AccountStatus = 'active' | 'inactive' | 'suspended';

export interface UserProfile {
  uid: string;
  fullName: string;
  email: string;
  studentId: string;
  department: string;
  role: UserRole;
  accountStatus: AccountStatus;
  emailVerified?: boolean;
  createdAt: string;
  updatedAt: string;
}

export type ExamStatus = 'draft' | 'published' | 'active' | 'completed' | 'archived';

export type AssignmentMode = 'all' | 'selected' | 'department';

export type QuestionDifficulty = 'easy' | 'medium' | 'hard';

export interface ExamSettings {
  maxAttempts: number;
  negativeMarking: number;
  randomizeQuestions: boolean;
  resultPublication: 'immediate' | 'manual';
  showAnswersAfterPublish: boolean;
}

export interface QuestionItem {
  questionId: string;
  subject: string;
  topic: string;
  difficulty: QuestionDifficulty;
  questionText: string;
  options: [string, string, string, string];
  correctAnswer: number;
  marks: number;
  explanation: string;
  order?: number;
}

export interface SanitizedQuestion {
  questionId: string;
  subject: string;
  topic: string;
  difficulty: QuestionDifficulty;
  questionText: string;
  options: [string, string, string, string];
  marks: number;
  order: number;
}

export interface Exam {
  examId: string;
  title: string;
  description: string;
  subject: string;
  department: string;
  instructions: string;
  duration: number; // minutes
  totalMarks: number;
  passingMarks: number;
  questionCount: number;
  startTime: string; // ISO string
  endTime: string; // ISO string
  status: ExamStatus;
  assignmentMode: AssignmentMode;
  assignedStudentIds: string[];
  assignedDepartments: string[];
  settings: ExamSettings;
  createdBy: string;
  resultsPublished: boolean;
  stats?: {
    submissionCount: number;
    averagePercentage: number;
    passRate: number;
  };
  createdAt: string;
  updatedAt: string;
}

export type AttemptStatus = 'in_progress' | 'submitted' | 'auto_submitted';

export interface ExamAttempt {
  attemptId: string;
  examId: string;
  studentId: string;
  startedAt: string;
  deadline: string; // ISO string (server-authoritative)
  status: AttemptStatus;
  answers: Record<string, number>;
  flaggedQuestionIds: string[];
  lastSavedAt: string;
  submissionId?: string;
}

export interface Submission {
  submissionId: string;
  attemptId: string;
  examId: string;
  studentId: string;
  submittedAt: string;
  answers: Record<string, number>;
  evaluationStatus: 'pending' | 'evaluated';
  isAutoSubmit: boolean;
}

export interface ExamResult {
  resultId: string;
  examId: string;
  examTitle: string;
  subject: string;
  department: string;
  studentId: string;
  studentName: string;
  studentRollId: string;
  attemptId: string;
  submissionId: string;
  obtainedMarks: number;
  totalMarks: number;
  percentage: number;
  correctCount: number;
  incorrectCount: number;
  unansweredCount: number;
  resultStatus: 'pass' | 'fail';
  published: boolean;
  publishedAt: string | null;
  evaluatedAt: string;
}

export interface AuditLog {
  logId: string;
  actorUid: string;
  actorRole: 'admin' | 'student' | 'system';
  action: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface MonitoringEvent {
  eventId: string;
  attemptId: string;
  examId: string;
  studentId: string;
  eventType: 'tab_hidden' | 'tab_visible' | 'window_blur';
  timestamp: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'info' | 'success' | 'warning';
}

export const DEPARTMENTS = [
  'Computer Science',
  'Information Technology',
  'Electronics & Communication',
  'Mechanical Engineering',
  'Business Administration',
  'Data Science & AI',
] as const;

export const SUBJECTS = [
  'Data Structures & Algorithms',
  'Cloud Computing & Architecture',
  'Database Management Systems',
  'Operating Systems',
  'Computer Networks',
  'Software Engineering',
  'Machine Learning',
  'Cybersecurity Fundamentals',
] as const;
