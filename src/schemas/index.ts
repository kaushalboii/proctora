import { z } from 'zod';

export const studentRegistrationSchema = z
  .object({
    fullName: z.string().trim().min(3, 'Full name must be at least 3 characters').max(120),
    email: z.string().trim().email('Enter a valid institutional email address'),
    studentId: z
      .string()
      .trim()
      .min(3, 'Student ID must be at least 3 characters')
      .max(40)
      .regex(/^[A-Za-z0-9_-]+$/, 'Student ID can only contain letters, numbers, hyphens, or underscores'),
    department: z.string().trim().min(2, 'Please select a department'),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Z]/, 'Include at least one uppercase letter')
      .regex(/[a-z]/, 'Include at least one lowercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

export const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters'),
  rememberSession: z.boolean().optional(),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
});

export const questionFormSchema = z.object({
  questionText: z.string().trim().min(5, 'Question text must be at least 5 characters'),
  subject: z.string().trim().min(2, 'Subject is required'),
  topic: z.string().trim().min(2, 'Topic is required'),
  difficulty: z.enum(['easy', 'medium', 'hard']),
  optionA: z.string().trim().min(1, 'Option A is required'),
  optionB: z.string().trim().min(1, 'Option B is required'),
  optionC: z.string().trim().min(1, 'Option C is required'),
  optionD: z.string().trim().min(1, 'Option D is required'),
  correctAnswer: z.coerce.number().int().min(0).max(3),
  marks: z.coerce.number().positive('Marks must be greater than 0').max(100),
  explanation: z.string().trim().optional(),
});

export const examStep1Schema = z.object({
  title: z.string().trim().min(3, 'Examination title must be at least 3 characters').max(160),
  description: z.string().trim().min(10, 'Description must be at least 10 characters').max(2000),
  subject: z.string().trim().min(2, 'Select a subject'),
  department: z.string().trim().min(2, 'Select a department'),
  instructions: z.string().trim().max(4000).default(''),
});

export const examStep2Schema = z
  .object({
    startTime: z.string().min(1, 'Start date and time is required'),
    endTime: z.string().min(1, 'End date and time is required'),
    duration: z.coerce.number().int().min(1, 'Duration must be at least 1 minute').max(480),
    totalMarks: z.coerce.number().positive('Total marks must be positive'),
    passingMarks: z.coerce.number().nonnegative('Passing marks cannot be negative'),
    maxAttempts: z.coerce.number().int().min(1).max(10),
    negativeMarking: z.coerce.number().min(0).max(5),
    randomizeQuestions: z.boolean(),
    resultPublication: z.enum(['immediate', 'manual']),
    showAnswersAfterPublish: z.boolean().default(true),
  })
  .refine((d) => new Date(d.endTime).getTime() > new Date(d.startTime).getTime(), {
    message: 'End date/time must be later than start date/time',
    path: ['endTime'],
  })
  .refine((d) => d.passingMarks <= d.totalMarks, {
    message: 'Passing marks cannot exceed total marks',
    path: ['passingMarks'],
  });

export type StudentRegistrationInput = z.infer<typeof studentRegistrationSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;
export type QuestionFormInput = z.infer<typeof questionFormSchema>;
