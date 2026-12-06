import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowDown,
  CheckCircle2,
  Plus,
  Trash2,
  Upload,
  BookOpen,
  Save,
  Send,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { useToast } from '@/components/ui/toast';
import { examService } from '@/services/exams/examService';
import { questionService } from '@/services/questions/questionService';
import { studentService } from '@/services/students/studentService';
import {
  AssignmentMode,
  DEPARTMENTS,
  QuestionItem,
  SUBJECTS,
  UserProfile,
} from '@/types';
import { parseQuestionsCsv } from '@/utils/csv';
import { toLocalDateTimeInputValue } from '@/utils/format';

const STEPS = [
  'Basic Information',
  'Exam Settings',
  'Questions',
  'Student Assignment',
  'Preview & Publish',
];

export const AdminExamWizardPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const editExamId = searchParams.get('edit');
  const navigate = useNavigate();
  const { toast } = useToast();
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [step, setStep] = useState(0);
  const [submitting, setSubmitting] = useState(false);

  // Step 1
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subject, setSubject] = useState<string>(SUBJECTS[0]);
  const [department, setDepartment] = useState<string>(DEPARTMENTS[0]);
  const [instructions, setInstructions] = useState(
    'Read each question carefully. Answers are saved automatically. Do not refresh unnecessarily.'
  );

  // Step 2
  const defaultStart = toLocalDateTimeInputValue(new Date().toISOString());
  const defaultEnd = toLocalDateTimeInputValue(
    new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
  );
  const [startTime, setStartTime] = useState(defaultStart);
  const [endTime, setEndTime] = useState(defaultEnd);
  const [duration, setDuration] = useState(45);
  const [totalMarks, setTotalMarks] = useState(25);
  const [passingMarks, setPassingMarks] = useState(12);
  const [maxAttempts, setMaxAttempts] = useState(1);
  const [negativeMarking, setNegativeMarking] = useState(0);
  const [randomizeQuestions, setRandomizeQuestions] = useState(false);
  const [resultPublication, setResultPublication] = useState<'immediate' | 'manual'>('manual');
  const [showAnswersAfterPublish, setShowAnswersAfterPublish] = useState(true);

  // Step 3
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [qModalOpen, setQModalOpen] = useState(false);
  const [bankModalOpen, setBankModalOpen] = useState(false);
  const [questionBank, setQuestionBank] = useState<QuestionItem[]>([]);
  const [editingQIndex, setEditingQIndex] = useState<number | null>(null);
  const [qForm, setQForm] = useState<{
    questionText: string;
    optA: string;
    optB: string;
    optC: string;
    optD: string;
    correctAnswer: number;
    marks: number;
    explanation: string;
  }>({
    questionText: '',
    optA: '',
    optB: '',
    optC: '',
    optD: '',
    correctAnswer: 0,
    marks: 5,
    explanation: '',
  });

  // Step 4
  const [assignmentMode, setAssignmentMode] = useState<AssignmentMode>('all');
  const [assignedStudentIds, setAssignedStudentIds] = useState<string[]>([]);
  const [assignedDepartments, setAssignedDepartments] = useState<string[]>([DEPARTMENTS[0]]);
  const [students, setStudents] = useState<UserProfile[]>([]);

  useEffect(() => {
    studentService.listStudents().then(setStudents);
    questionService.listQuestionBank().then(setQuestionBank);

    if (editExamId) {
      Promise.all([
        examService.getExamById(editExamId),
        examService.getExamPrivateQuestions(editExamId),
      ]).then(([ex, qs]) => {
        if (!ex) return;
        setTitle(ex.title);
        setDescription(ex.description);
        setSubject(ex.subject);
        setDepartment(ex.department);
        setInstructions(ex.instructions);
        setStartTime(toLocalDateTimeInputValue(ex.startTime));
        setEndTime(toLocalDateTimeInputValue(ex.endTime));
        setDuration(ex.duration);
        setTotalMarks(ex.totalMarks);
        setPassingMarks(ex.passingMarks);
        setMaxAttempts(ex.settings.maxAttempts);
        setNegativeMarking(ex.settings.negativeMarking);
        setRandomizeQuestions(ex.settings.randomizeQuestions);
        setResultPublication(ex.settings.resultPublication);
        setShowAnswersAfterPublish(ex.settings.showAnswersAfterPublish);
        setAssignmentMode(ex.assignmentMode);
        setAssignedStudentIds(ex.assignedStudentIds);
        setAssignedDepartments(
          ex.assignedDepartments.length ? ex.assignedDepartments : [ex.department]
        );
        setQuestions(qs);
      });
    }
  }, [editExamId]);

  const validateStep = (targetStep: number): boolean => {
    if (targetStep > 0 && step <= 0) {
      if (title.trim().length < 3 || description.trim().length < 5) {
        toast({
          title: 'Incomplete Basic Information',
          description: 'Provide a valid examination title and description.',
          variant: 'error',
        });
        return false;
      }
    }
    if (targetStep > 1 && step <= 1) {
      if (new Date(endTime).getTime() <= new Date(startTime).getTime()) {
        toast({
          title: 'Invalid Schedule',
          description: 'End date/time must be after start date/time.',
          variant: 'error',
        });
        return false;
      }
      if (passingMarks > totalMarks) {
        toast({
          title: 'Invalid Marks',
          description: 'Passing marks cannot exceed total marks.',
          variant: 'error',
        });
        return false;
      }
    }
    return true;
  };

  const goToStep = (next: number) => {
    if (next > step && !validateStep(next)) return;
    setStep(next);
  };

  const openAddQuestion = () => {
    setEditingQIndex(null);
    setQForm({
      questionText: '',
      optA: '',
      optB: '',
      optC: '',
      optD: '',
      correctAnswer: 0,
      marks: 5,
      explanation: '',
    });
    setQModalOpen(true);
  };

  const openEditQuestion = (idx: number) => {
    const q = questions[idx];
    setEditingQIndex(idx);
    setQForm({
      questionText: q.questionText,
      optA: q.options[0],
      optB: q.options[1],
      optC: q.options[2],
      optD: q.options[3],
      correctAnswer: q.correctAnswer,
      marks: q.marks,
      explanation: q.explanation,
    });
    setQModalOpen(true);
  };

  const saveQuestionInWizard = () => {
    if (!qForm.questionText.trim() || !qForm.optA || !qForm.optB || !qForm.optC || !qForm.optD) {
      toast({
        title: 'Incomplete Question',
        description: 'Enter question text and all four options.',
        variant: 'error',
      });
      return;
    }
    const built: QuestionItem = {
      questionId:
        editingQIndex !== null
          ? questions[editingQIndex].questionId
          : `q_${Date.now()}_${questions.length}`,
      subject,
      topic: subject,
      difficulty: 'medium',
      questionText: qForm.questionText.trim(),
      options: [qForm.optA.trim(), qForm.optB.trim(), qForm.optC.trim(), qForm.optD.trim()],
      correctAnswer: qForm.correctAnswer,
      marks: Number(qForm.marks) || 1,
      explanation: qForm.explanation.trim(),
      order: editingQIndex ?? questions.length,
    };
    setQuestions((prev) => {
      const next = [...prev];
      if (editingQIndex !== null) next[editingQIndex] = built;
      else next.push(built);
      return next;
    });
    setQModalOpen(false);
  };

  const moveQuestion = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= questions.length) return;
    setQuestions((prev) => {
      const copy = [...prev];
      const tmp = copy[idx];
      copy[idx] = copy[target];
      copy[target] = tmp;
      return copy.map((q, i) => ({ ...q, order: i }));
    });
  };

  const handleCsvQuestions = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const { questions: parsed, errors } = parseQuestionsCsv(text);
    if (parsed.length > 0) {
      setQuestions((prev) => [...prev, ...parsed]);
      toast({
        title: `Added ${parsed.length} question(s) from CSV`,
        description: errors.length ? `${errors.length} row(s) skipped.` : undefined,
        variant: 'success',
      });
    } else {
      toast({
        title: 'CSV parse error',
        description: errors[0] ?? 'No valid questions found.',
        variant: 'error',
      });
    }
    e.target.value = '';
  };

  const handleFinalSubmit = async (publishStatus: 'draft' | 'published') => {
    if (publishStatus === 'published' && questions.length === 0) {
      toast({
        title: 'Cannot publish empty exam',
        description: 'Add at least one question before publishing.',
        variant: 'error',
      });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        subject,
        department,
        instructions: instructions.trim(),
        duration: Number(duration),
        totalMarks: Number(totalMarks),
        passingMarks: Number(passingMarks),
        startTime: new Date(startTime).toISOString(),
        endTime: new Date(endTime).toISOString(),
        status: publishStatus,
        assignmentMode,
        assignedStudentIds: assignmentMode === 'selected' ? assignedStudentIds : [],
        assignedDepartments: assignmentMode === 'department' ? assignedDepartments : [],
        settings: {
          maxAttempts: Number(maxAttempts),
          negativeMarking: Number(negativeMarking),
          randomizeQuestions,
          resultPublication,
          showAnswersAfterPublish,
        },
        questions: questions.map((q, i) => ({ ...q, order: i })),
      };

      if (editExamId) {
        await examService.updateExam(editExamId, payload);
        toast({ title: 'Examination updated', variant: 'success' });
      } else {
        await examService.createExam(payload);
        toast({
          title: publishStatus === 'published' ? 'Examination published' : 'Draft saved',
          variant: 'success',
        });
      }
      navigate('/admin/exams');
    } catch (err) {
      toast({
        title: 'Save failed',
        description: err instanceof Error ? err.message : 'Unable to save examination.',
        variant: 'error',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const computedQuestionMarks = questions.reduce((s, q) => s + Number(q.marks || 0), 0);

  return (
    <AppShell
      title={editExamId ? 'Edit Examination' : 'Create Examination'}
      breadcrumbs={[
        { label: 'Admin', to: '/admin/dashboard' },
        { label: 'Examinations', to: '/admin/exams' },
        { label: editExamId ? 'Edit' : 'Wizard' },
      ]}
    >
      {/* Straight Horizontal Stepper */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
            {STEPS.map((label, idx) => {
              const isCurrent = step === idx;
              const isDone = idx < step;
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => goToStep(idx)}
                  className={`flex items-center gap-2 rounded-md border px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                    isCurrent
                      ? 'border-[#2563EB] bg-blue-50 text-[#0F2942]'
                      : isDone
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900'
                      : 'border-slate-200 bg-white text-slate-500'
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                      isCurrent
                        ? 'bg-[#2563EB] text-white'
                        : isDone
                        ? 'bg-emerald-600 text-white'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Step 1: Basic Information */}
      {step === 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Step 1: Basic Information</CardTitle>
            <CardDescription>Define core metadata and student instructions.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="ex-title">Examination Title</Label>
              <Input
                id="ex-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Cloud Computing Midterm Examination"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ex-desc">Description</Label>
              <Textarea
                id="ex-desc"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe syllabus coverage and assessment purpose..."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Subject</Label>
                <Select value={subject} onValueChange={setSubject}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {SUBJECTS.map((s) => (
                      <SelectItem key={s} value={s}>
                        {s}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Department</Label>
                <Select value={department} onValueChange={setDepartment}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {DEPARTMENTS.map((d) => (
                      <SelectItem key={d} value={d}>
                        {d}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="ex-inst">Candidate Instructions</Label>
              <Textarea
                id="ex-inst"
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Examination Settings */}
      {step === 1 && (
        <Card>
          <CardHeader>
            <CardTitle>Step 2: Schedule &amp; Grading Settings</CardTitle>
            <CardDescription>
              Server-authoritative window, duration, attempts, and result publication rules.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="ex-start">Start Date &amp; Time</Label>
                <Input
                  id="ex-start"
                  type="datetime-local"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ex-end">End Date &amp; Time</Label>
                <Input
                  id="ex-end"
                  type="datetime-local"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="ex-dur">Duration (mins)</Label>
                <Input
                  id="ex-dur"
                  type="number"
                  min={1}
                  value={duration}
                  onChange={(e) => setDuration(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ex-total">Total Marks</Label>
                <Input
                  id="ex-total"
                  type="number"
                  min={1}
                  value={totalMarks}
                  onChange={(e) => setTotalMarks(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ex-pass">Passing Marks</Label>
                <Input
                  id="ex-pass"
                  type="number"
                  min={0}
                  value={passingMarks}
                  onChange={(e) => setPassingMarks(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ex-att">Max Attempts</Label>
                <Input
                  id="ex-att"
                  type="number"
                  min={1}
                  max={10}
                  value={maxAttempts}
                  onChange={(e) => setMaxAttempts(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label htmlFor="ex-neg">Negative Marking (deduction per wrong MCQ)</Label>
                <Input
                  id="ex-neg"
                  type="number"
                  step="0.25"
                  min={0}
                  value={negativeMarking}
                  onChange={(e) => setNegativeMarking(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Result Publication Mode</Label>
                <Select
                  value={resultPublication}
                  onValueChange={(v) => setResultPublication(v as 'immediate' | 'manual')}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="manual">Manual Administrator Approval</SelectItem>
                    <SelectItem value="immediate">Immediate After Evaluation</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div className="flex items-center justify-between rounded-md border border-slate-200 p-4">
                <div>
                  <p className="text-sm font-medium text-[#0F2942]">Question Randomization</p>
                  <p className="text-xs text-slate-500">
                    Shuffle question order deterministically per attempt
                  </p>
                </div>
                <Switch
                  checked={randomizeQuestions}
                  onCheckedChange={setRandomizeQuestions}
                />
              </div>

              <div className="flex items-center justify-between rounded-md border border-slate-200 p-4">
                <div>
                  <p className="text-sm font-medium text-[#0F2942]">Show Answer Breakdown</p>
                  <p className="text-xs text-slate-500">
                    Display correct/incorrect stats after result publication
                  </p>
                </div>
                <Switch
                  checked={showAnswersAfterPublish}
                  onCheckedChange={setShowAnswersAfterPublish}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Questions */}
      {step === 2 && (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <CardTitle>
                Step 3: Questions ({questions.length} · {computedQuestionMarks} marks configured)
              </CardTitle>
              <CardDescription>
                Add MCQs directly, import from CSV, or pull from the Question Bank.
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={fileRef}
                type="file"
                accept=".csv,text/csv"
                className="hidden"
                onChange={handleCsvQuestions}
              />
              <Button variant="outline" size="sm" onClick={() => fileRef.current?.click()}>
                <Upload className="h-4 w-4" />
                CSV Import
              </Button>
              <Button variant="outline" size="sm" onClick={() => setBankModalOpen(true)}>
                <BookOpen className="h-4 w-4" />
                From Question Bank
              </Button>
              <Button variant="primary" size="sm" onClick={openAddQuestion}>
                <Plus className="h-4 w-4" />
                Add Question
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            {questions.length === 0 ? (
              <div className="rounded-md border border-dashed border-slate-300 p-8 text-center text-sm text-slate-500">
                No questions added yet. Add MCQs manually, import CSV, or select from the Question Bank.
              </div>
            ) : (
              questions.map((q, idx) => (
                <div
                  key={`${q.questionId}-${idx}`}
                  className="rounded-md border border-slate-200 bg-white p-4 space-y-2"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold text-[#2563EB]">Question {idx + 1}</span>
                      <p className="text-sm font-semibold text-[#0F2942] mt-0.5">
                        {q.questionText}
                      </p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <Badge variant="outline">{q.marks} pts</Badge>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => moveQuestion(idx, -1)}
                        disabled={idx === 0}
                      >
                        <ArrowUp className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => moveQuestion(idx, 1)}
                        disabled={idx === questions.length - 1}
                      >
                        <ArrowDown className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => openEditQuestion(idx)}>
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() =>
                          setQuestions((prev) => prev.filter((_, i) => i !== idx))
                        }
                      >
                        <Trash2 className="h-4 w-4 text-red-600" />
                      </Button>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                    {q.options.map((opt, oIdx) => (
                      <div
                        key={oIdx}
                        className={`rounded border px-2.5 py-1.5 ${
                          oIdx === q.correctAnswer
                            ? 'border-emerald-300 bg-emerald-50 text-emerald-900 font-medium'
                            : 'border-slate-200 bg-slate-50 text-slate-600'
                        }`}
                      >
                        {String.fromCharCode(65 + oIdx)}. {opt}
                      </div>
                    ))}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 4: Student Assignment */}
      {step === 3 && (
        <Card>
          <CardHeader>
            <CardTitle>Step 4: Student Assignment</CardTitle>
            <CardDescription>Choose who can access this examination.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'all', title: 'All Students', desc: 'Open to all active student accounts' },
                { id: 'department', title: 'Department-Wise', desc: 'Restrict to selected departments' },
                { id: 'selected', title: 'Selected Students', desc: 'Assign individual student accounts' },
              ].map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  onClick={() => setAssignmentMode(mode.id as AssignmentMode)}
                  className={`rounded-md border p-4 text-left transition-colors ${
                    assignmentMode === mode.id
                      ? 'border-[#2563EB] bg-blue-50'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <p className="text-sm font-semibold text-[#0F2942]">{mode.title}</p>
                  <p className="mt-1 text-xs text-slate-500">{mode.desc}</p>
                </button>
              ))}
            </div>

            {assignmentMode === 'department' && (
              <div className="rounded-md border border-slate-200 p-4 space-y-2.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Select Eligible Departments
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {DEPARTMENTS.map((dept) => {
                    const checked = assignedDepartments.includes(dept);
                    return (
                      <label key={dept} className="flex items-center gap-2 text-sm text-slate-700">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(v) =>
                            setAssignedDepartments((prev) =>
                              v ? [...prev, dept] : prev.filter((d) => d !== dept)
                            )
                          }
                        />
                        {dept}
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {assignmentMode === 'selected' && (
              <div className="rounded-md border border-slate-200 p-4 space-y-2.5 max-h-72 overflow-y-auto">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Select Assigned Students ({assignedStudentIds.length} selected)
                </p>
                {students.map((stu) => {
                  const checked = assignedStudentIds.includes(stu.uid);
                  return (
                    <label
                      key={stu.uid}
                      className="flex items-center justify-between rounded border border-slate-100 px-3 py-2 text-sm hover:bg-slate-50"
                    >
                      <div className="flex items-center gap-2.5">
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(v) =>
                            setAssignedStudentIds((prev) =>
                              v ? [...prev, stu.uid] : prev.filter((id) => id !== stu.uid)
                            )
                          }
                        />
                        <span className="font-medium text-[#0F2942]">{stu.fullName}</span>
                        <span className="text-xs text-slate-500">({stu.studentId})</span>
                      </div>
                      <Badge variant="outline">{stu.department}</Badge>
                    </label>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Step 5: Preview & Publish */}
      {step === 4 && (
        <Card>
          <CardHeader>
            <CardTitle>Step 5: Preview &amp; Publish</CardTitle>
            <CardDescription>
              Validate examination configuration before saving as draft or publishing live.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 rounded-md border border-slate-200 bg-slate-50 p-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">Title</p>
                <p className="font-semibold text-[#0F2942]">{title || 'Untitled Examination'}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Subject &amp; Department</p>
                <p className="font-semibold text-[#0F2942]">
                  {subject} · {department}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Duration &amp; Marks</p>
                <p className="font-semibold text-[#0F2942]">
                  {duration} minutes · {totalMarks} Total (Pass: {passingMarks})
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Questions &amp; Assignment</p>
                <p className="font-semibold text-[#0F2942] capitalize">
                  {questions.length} Questions · {assignmentMode} students
                </p>
              </div>
            </div>

            {questions.length === 0 && (
              <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                Warning: This examination currently has 0 questions. You may save it as a draft,
                but at least 1 question is required to publish.
              </div>
            )}

            {computedQuestionMarks > 0 && computedQuestionMarks !== totalMarks && (
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-blue-200 bg-blue-50 p-3 text-xs text-slate-700">
                <span>
                  Question sum is <strong>{computedQuestionMarks} marks</strong>, while Exam Total
                  Marks is set to <strong>{totalMarks}</strong>.
                </span>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="bg-white"
                  onClick={() => {
                    setTotalMarks(computedQuestionMarks);
                    if (passingMarks > computedQuestionMarks) {
                      setPassingMarks(Math.ceil(computedQuestionMarks * 0.5));
                    }
                    toast({ title: `Total Marks synced to ${computedQuestionMarks}`, variant: 'success' });
                  }}
                >
                  Sync Total Marks ({computedQuestionMarks})
                </Button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <Button
                variant="outline"
                onClick={() => handleFinalSubmit('draft')}
                disabled={submitting}
              >
                <Save className="h-4 w-4" />
                Save as Draft
              </Button>
              <Button
                variant="primary"
                onClick={() => handleFinalSubmit('published')}
                disabled={submitting}
              >
                <Send className="h-4 w-4" />
                {submitting ? 'Publishing...' : 'Publish Examination'}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Wizard Step Navigation */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={() => (step === 0 ? navigate('/admin/exams') : goToStep(step - 1))}
        >
          <ArrowLeft className="h-4 w-4" />
          {step === 0 ? 'Cancel' : 'Previous Step'}
        </Button>

        {step < STEPS.length - 1 && (
          <Button variant="primary" onClick={() => goToStep(step + 1)}>
            Next Step
            <ArrowRight className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Add/Edit Question Modal */}
      <Dialog open={qModalOpen} onOpenChange={setQModalOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingQIndex !== null ? 'Edit Question' : 'Add MCQ Question'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label>Question Text</Label>
              <Textarea
                value={qForm.questionText}
                onChange={(e) => setQForm((p) => ({ ...p, questionText: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Option A</Label>
                <Input
                  value={qForm.optA}
                  onChange={(e) => setQForm((p) => ({ ...p, optA: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label>Option B</Label>
                <Input
                  value={qForm.optB}
                  onChange={(e) => setQForm((p) => ({ ...p, optB: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label>Option C</Label>
                <Input
                  value={qForm.optC}
                  onChange={(e) => setQForm((p) => ({ ...p, optC: e.target.value }))}
                />
              </div>
              <div className="space-y-1">
                <Label>Option D</Label>
                <Input
                  value={qForm.optD}
                  onChange={(e) => setQForm((p) => ({ ...p, optD: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Correct Option</Label>
                <Select
                  value={String(qForm.correctAnswer)}
                  onValueChange={(v) => setQForm((p) => ({ ...p, correctAnswer: Number(v) }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="0">Option A</SelectItem>
                    <SelectItem value="1">Option B</SelectItem>
                    <SelectItem value="2">Option C</SelectItem>
                    <SelectItem value="3">Option D</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label>Marks</Label>
                <Input
                  type="number"
                  min={1}
                  value={qForm.marks}
                  onChange={(e) => setQForm((p) => ({ ...p, marks: Number(e.target.value) }))}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Explanation (Optional)</Label>
              <Input
                value={qForm.explanation}
                onChange={(e) => setQForm((p) => ({ ...p, explanation: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setQModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={saveQuestionInWizard}>
              Save Question
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Pick from Question Bank Modal */}
      <Dialog open={bankModalOpen} onOpenChange={setBankModalOpen}>
        <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Select Questions from Bank</DialogTitle>
          </DialogHeader>
          <div className="space-y-2">
            {questionBank.map((qb) => {
              const alreadyAdded = questions.some((q) => q.questionText === qb.questionText);
              return (
                <div
                  key={qb.questionId}
                  className="flex items-center justify-between gap-3 rounded border border-slate-200 p-3 text-sm"
                >
                  <div className="min-w-0">
                    <p className="font-medium text-[#0F2942] truncate">{qb.questionText}</p>
                    <p className="text-xs text-slate-500">
                      {qb.subject} · {qb.difficulty} · {qb.marks} marks
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant={alreadyAdded ? 'outline' : 'primary'}
                    disabled={alreadyAdded}
                    onClick={() =>
                      setQuestions((prev) => [
                        ...prev,
                        { ...qb, questionId: `q_bank_${Date.now()}_${prev.length}`, order: prev.length },
                      ])
                    }
                  >
                    {alreadyAdded ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        Added
                      </>
                    ) : (
                      'Add'
                    )}
                  </Button>
                </div>
              );
            })}
          </div>
          <DialogFooter>
            <Button variant="primary" onClick={() => setBankModalOpen(false)}>
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
};
