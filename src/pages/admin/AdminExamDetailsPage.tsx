import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Edit, Send, Award, Users, Clock, CheckCircle2 } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ErrorState } from '@/components/common/ErrorState';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/toast';
import { examService } from '@/services/exams/examService';
import { resultService } from '@/services/results/resultService';
import { Exam, ExamResult, QuestionItem } from '@/types';
import { formatDateTime } from '@/utils/format';

export const AdminExamDetailsPage: React.FC = () => {
  const { examId } = useParams<{ examId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [loading, setLoading] = useState(true);

  const loadDetails = async () => {
    if (!examId) return;
    setLoading(true);
    try {
      const [ex, qs, allRes] = await Promise.all([
        examService.getExamById(examId),
        examService.getExamPrivateQuestions(examId),
        resultService.listResultsForAdmin(),
      ]);
      setExam(ex);
      setQuestions(qs);
      setResults(allRes.filter((r) => r.examId === examId));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDetails();
  }, [examId]);

  const handlePublishExam = async () => {
    if (!exam) return;
    try {
      await examService.publishExam(exam.examId, 'published');
      toast({ title: 'Examination published', variant: 'success' });
      loadDetails();
    } catch (err) {
      toast({
        title: 'Publish failed',
        description: err instanceof Error ? err.message : 'Unable to publish.',
        variant: 'error',
      });
    }
  };

  const handlePublishResults = async () => {
    if (!exam) return;
    const count = await resultService.publishExamResults(exam.examId, !exam.resultsPublished);
    toast({
      title: exam.resultsPublished ? 'Results hidden' : 'Results published',
      description: `Updated ${count} student result record(s).`,
      variant: 'success',
    });
    loadDetails();
  };

  if (loading) {
    return (
      <AppShell
        title="Examination Details"
        breadcrumbs={[
          { label: 'Admin', to: '/admin/dashboard' },
          { label: 'Examinations', to: '/admin/exams' },
          { label: 'Details' },
        ]}
      >
        <Skeleton className="h-48 w-full" />
      </AppShell>
    );
  }

  if (!exam) {
    return (
      <AppShell
        title="Examination Not Found"
        breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Examinations', to: '/admin/exams' }]}
      >
        <ErrorState
          title="Examination not found"
          message="The requested examination record could not be located."
          onRetry={() => navigate('/admin/exams')}
        />
      </AppShell>
    );
  }

  return (
    <AppShell
      title={exam.title}
      breadcrumbs={[
        { label: 'Admin', to: '/admin/dashboard' },
        { label: 'Examinations', to: '/admin/exams' },
        { label: exam.title },
      ]}
      actions={
        <div className="flex flex-wrap items-center justify-between gap-3 w-full">
          <Button asChild variant="outline" size="sm">
            <Link to="/admin/exams">
              <ArrowLeft className="h-4 w-4" />
              Back to Examinations
            </Link>
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => navigate(`/admin/exams/create?edit=${exam.examId}`)}
            >
              <Edit className="h-4 w-4" />
              Edit Exam
            </Button>
            {exam.status === 'draft' && (
              <Button variant="primary" size="sm" onClick={handlePublishExam}>
                <Send className="h-4 w-4" />
                Publish Exam
              </Button>
            )}
            <Button variant="success" size="sm" onClick={handlePublishResults}>
              <Award className="h-4 w-4" />
              {exam.resultsPublished ? 'Unpublish Results' : 'Publish Results'}
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-slate-500">Status</p>
            <div className="mt-2">
              <StatusBadge status={exam.status} />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-slate-500">Duration &amp; Marks</p>
            <p className="mt-1.5 text-lg font-bold text-[#0F2942] flex items-center gap-1.5">
              <Clock className="h-4 w-4 text-[#2563EB]" />
              {exam.duration}m · {exam.totalMarks} pts
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-slate-500">Assignment Scope</p>
            <p className="mt-1.5 text-lg font-bold text-[#0F2942] capitalize flex items-center gap-1.5">
              <Users className="h-4 w-4 text-[#2563EB]" />
              {exam.assignmentMode}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-slate-500">Submissions Evaluated</p>
            <p className="mt-1.5 text-lg font-bold text-[#0F2942] flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              {results.length}
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle>Configuration &amp; Schedule</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">Subject</span>
              <span className="font-medium text-slate-900">{exam.subject}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">Department</span>
              <span className="font-medium text-slate-900">{exam.department}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">Start Time</span>
              <span className="font-medium text-slate-900">{formatDateTime(exam.startTime)}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">End Time</span>
              <span className="font-medium text-slate-900">{formatDateTime(exam.endTime)}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">Passing Marks</span>
              <span className="font-medium text-slate-900">{exam.passingMarks}</span>
            </div>
            <div className="flex justify-between border-b border-slate-100 pb-2">
              <span className="text-slate-500">Negative Marking</span>
              <span className="font-medium text-slate-900">
                {exam.settings.negativeMarking > 0
                  ? `-${exam.settings.negativeMarking} per wrong answer`
                  : 'Disabled'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Result Publication</span>
              <Badge variant={exam.resultsPublished ? 'success' : 'default'}>
                {exam.resultsPublished ? 'Published' : 'Pending Approval'}
              </Badge>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle>Private Answer-Key Questions ({questions.length})</CardTitle>
            <CardDescription>
              Stored in admin-only collection; answer keys are stripped before student delivery.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 max-h-[420px] overflow-y-auto">
            {questions.map((q, idx) => (
              <div
                key={q.questionId}
                className="rounded-md border border-slate-200 bg-slate-50/50 p-4 space-y-2"
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-[#0F2942]">
                    Q{idx + 1}. {q.questionText}
                  </p>
                  <Badge variant="outline">{q.marks} pts</Badge>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                  {q.options.map((opt, oIdx) => (
                    <div
                      key={oIdx}
                      className={`rounded border px-2.5 py-1.5 ${
                        oIdx === q.correctAnswer
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-900 font-medium'
                          : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      {String.fromCharCode(65 + oIdx)}. {opt}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
};
