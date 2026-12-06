import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Upload, Edit, Trash2, CheckCircle2, Sparkles } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { useToast } from '@/components/ui/toast';
import { questionService } from '@/services/questions/questionService';
import { seedStarterExamSuite } from '@/services/demo/starterContent';
import { questionFormSchema, QuestionFormInput } from '@/schemas';
import { QuestionDifficulty, QuestionItem, SUBJECTS } from '@/types';
import { parseQuestionsCsv } from '@/utils/csv';

export const AdminQuestionBankPage: React.FC = () => {
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [difficultyFilter, setDifficultyFilter] = useState('all');
  const [topicFilter, setTopicFilter] = useState('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<QuestionItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { toast } = useToast();

  const loadQuestions = () => {
    questionService.listQuestionBank().then(setQuestions);
  };

  useEffect(() => {
    loadQuestions();
  }, []);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<QuestionFormInput>({
    resolver: zodResolver(questionFormSchema),
    defaultValues: {
      subject: SUBJECTS[0],
      difficulty: 'medium',
      correctAnswer: 0,
      marks: 5,
    },
  });

  const topics = useMemo(() => {
    const unique = Array.from(new Set(questions.map((q) => q.topic).filter(Boolean)));
    return unique;
  }, [questions]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return questions.filter((item) => {
      const matchSearch =
        !q ||
        item.questionText.toLowerCase().includes(q) ||
        item.topic.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q);
      const matchSubject = subjectFilter === 'all' || item.subject === subjectFilter;
      const matchDiff = difficultyFilter === 'all' || item.difficulty === difficultyFilter;
      const matchTopic = topicFilter === 'all' || item.topic === topicFilter;
      return matchSearch && matchSubject && matchDiff && matchTopic;
    });
  }, [questions, search, subjectFilter, difficultyFilter, topicFilter]);

  const openAddModal = () => {
    setEditingId(null);
    reset({
      questionText: '',
      subject: SUBJECTS[0],
      topic: '',
      difficulty: 'medium',
      optionA: '',
      optionB: '',
      optionC: '',
      optionD: '',
      correctAnswer: 0,
      marks: 5,
      explanation: '',
    });
    setModalOpen(true);
  };

  const openEditModal = (item: QuestionItem) => {
    setEditingId(item.questionId);
    reset({
      questionText: item.questionText,
      subject: item.subject,
      topic: item.topic,
      difficulty: item.difficulty,
      optionA: item.options[0],
      optionB: item.options[1],
      optionC: item.options[2],
      optionD: item.options[3],
      correctAnswer: item.correctAnswer,
      marks: item.marks,
      explanation: item.explanation,
    });
    setModalOpen(true);
  };

  const onSave = async (data: QuestionFormInput) => {
    await questionService.saveQuestion({
      questionId: editingId ?? undefined,
      questionText: data.questionText,
      subject: data.subject,
      topic: data.topic,
      difficulty: data.difficulty as QuestionDifficulty,
      options: [data.optionA, data.optionB, data.optionC, data.optionD],
      correctAnswer: Number(data.correctAnswer),
      marks: Number(data.marks),
      explanation: data.explanation ?? '',
    });
    toast({
      title: editingId ? 'Question updated' : 'Question added',
      description: 'Protected question bank repository updated.',
      variant: 'success',
    });
    setModalOpen(false);
    loadQuestions();
  };

  const handleCsvUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const { questions: parsed, errors: csvErrors } = parseQuestionsCsv(text);
    if (parsed.length > 0) {
      await questionService.bulkImportQuestions(parsed);
      toast({
        title: `Imported ${parsed.length} question(s)`,
        description: csvErrors.length > 0 ? `${csvErrors.length} row(s) skipped.` : undefined,
        variant: 'success',
      });
      loadQuestions();
    } else {
      toast({
        title: 'CSV import failed',
        description: csvErrors[0] ?? 'No valid rows found.',
        variant: 'error',
      });
    }
    e.target.value = '';
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    await questionService.deleteQuestion(deleteTarget.questionId);
    toast({ title: 'Question deleted', variant: 'success' });
    setDeleteTarget(null);
    loadQuestions();
  };

  return (
    <AppShell
      title="Question Bank"
      breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Question Bank' }]}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search questions or topics..."
      actions={
        <div className="flex flex-wrap items-center justify-between gap-3 w-full">
          <div className="flex flex-wrap items-center gap-2">
            <Select value={subjectFilter} onValueChange={setSubjectFilter}>
              <SelectTrigger className="w-48 h-9">
                <SelectValue placeholder="Subject" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Subjects</SelectItem>
                {SUBJECTS.map((s) => (
                  <SelectItem key={s} value={s}>
                    {s}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={topicFilter} onValueChange={setTopicFilter}>
              <SelectTrigger className="w-40 h-9">
                <SelectValue placeholder="Topic" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Topics</SelectItem>
                {topics.map((t) => (
                  <SelectItem key={t} value={t}>
                    {t}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={difficultyFilter} onValueChange={setDifficultyFilter}>
              <SelectTrigger className="w-36 h-9">
                <SelectValue placeholder="Difficulty" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Levels</SelectItem>
                <SelectItem value="easy">Easy</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="hard">Hard</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,text/csv"
              className="hidden"
              onChange={handleCsvUpload}
            />
            <Button
              variant="outline"
              size="sm"
              onClick={async () => {
                const res = await seedStarterExamSuite();
                toast({
                  title: 'All 6 Department Question Sets Synced',
                  description: `Added ${res.questionsAdded} question(s) and ${res.examsCreated} exam(s).`,
                  variant: 'success',
                });
                loadQuestions();
              }}
            >
              <Sparkles className="h-4 w-4 text-[#2563EB]" />
              Seed All 6 Depts (5 Qs/Dept)
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="h-4 w-4" />
              Import CSV
            </Button>
            <Button variant="primary" size="sm" onClick={openAddModal}>
              <Plus className="h-4 w-4" />
              Add Question
            </Button>
          </div>
        </div>
      }
    >
      {filtered.length === 0 ? (
        <EmptyState
          title="No questions found"
          description="Add a new MCQ question or import a CSV batch to build your institutional question bank."
          actionLabel="Add Question"
          onAction={openAddModal}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {filtered.map((q) => (
            <Card key={q.questionId}>
              <CardContent className="p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1 flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="primary">{q.subject}</Badge>
                      <Badge variant="outline">{q.topic}</Badge>
                      <Badge
                        variant={
                          q.difficulty === 'easy'
                            ? 'success'
                            : q.difficulty === 'hard'
                            ? 'error'
                            : 'warning'
                        }
                        className="capitalize"
                      >
                        {q.difficulty}
                      </Badge>
                      <Badge variant="default">{q.marks} Marks</Badge>
                    </div>
                    <p className="pt-1 text-sm font-semibold text-[#0F2942]">{q.questionText}</p>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <Button variant="ghost" size="icon" onClick={() => openEditModal(q)}>
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" onClick={() => setDeleteTarget(q)}>
                      <Trash2 className="h-4 w-4 text-red-600" />
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {q.options.map((opt, idx) => (
                    <div
                      key={idx}
                      className={`flex items-center gap-2 rounded border px-3 py-2 ${
                        idx === q.correctAnswer
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-900 font-medium'
                          : 'border-slate-200 bg-slate-50 text-slate-700'
                      }`}
                    >
                      {idx === q.correctAnswer && (
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                      )}
                      <span>
                        {String.fromCharCode(65 + idx)}. {opt}
                      </span>
                    </div>
                  ))}
                </div>
                {q.explanation && (
                  <p className="text-xs text-slate-500">
                    <strong>Explanation:</strong> {q.explanation}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit Question Dialog */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingId ? 'Edit Question' : 'Add Question to Bank'}</DialogTitle>
            <DialogDescription>
              Answer keys and explanations are stored in administrator-only Firestore collections.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSave)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="qb-text">Question Text</Label>
              <Textarea id="qb-text" {...register('questionText')} />
              {errors.questionText && (
                <p className="text-xs text-red-600">{errors.questionText.message}</p>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label>Subject</Label>
                <Select
                  value={watch('subject')}
                  onValueChange={(v) => setValue('subject', v, { shouldValidate: true })}
                >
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
                <Label htmlFor="qb-topic">Topic</Label>
                <Input id="qb-topic" placeholder="e.g., Indexing" {...register('topic')} />
                {errors.topic && <p className="text-xs text-red-600">{errors.topic.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Difficulty</Label>
                <Select
                  value={watch('difficulty')}
                  onValueChange={(v) =>
                    setValue('difficulty', v as QuestionDifficulty, { shouldValidate: true })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="easy">Easy</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="hard">Hard</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="opt-a">Option A</Label>
                <Input id="opt-a" {...register('optionA')} />
                {errors.optionA && <p className="text-xs text-red-600">{errors.optionA.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="opt-b">Option B</Label>
                <Input id="opt-b" {...register('optionB')} />
                {errors.optionB && <p className="text-xs text-red-600">{errors.optionB.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="opt-c">Option C</Label>
                <Input id="opt-c" {...register('optionC')} />
                {errors.optionC && <p className="text-xs text-red-600">{errors.optionC.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="opt-d">Option D</Label>
                <Input id="opt-d" {...register('optionD')} />
                {errors.optionD && <p className="text-xs text-red-600">{errors.optionD.message}</p>}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Correct Answer</Label>
                <Select
                  value={String(watch('correctAnswer'))}
                  onValueChange={(v) => setValue('correctAnswer', Number(v))}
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
              <div className="space-y-1.5">
                <Label htmlFor="qb-marks">Marks</Label>
                <Input id="qb-marks" type="number" min={1} {...register('marks')} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="qb-exp">Explanation (Optional)</Label>
              <Textarea id="qb-exp" {...register('explanation')} />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" variant="primary" disabled={isSubmitting}>
                {isSubmitting ? 'Saving...' : 'Save Question'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete Question"
        description="Remove this question from the master Question Bank?"
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={confirmDelete}
      />
    </AppShell>
  );
};
