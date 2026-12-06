import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, PlayCircle, ShieldCheck, AlertCircle } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ErrorState } from '@/components/common/ErrorState';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/toast';
import { examService } from '@/services/exams/examService';
import { Exam, ExamAttempt } from '@/types';
import { formatDateTime } from '@/utils/format';
import { getExamAvailability } from './StudentDashboardPage';

export const StudentExamOverviewPage: React.FC = () => {
  const { examId } = useParams<{ examId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [exam, setExam] = useState<Exam | null>(null);
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    if (!examId || !user) return;
    Promise.all([
      examService.getExamById(examId),
      examService.listAttemptsForStudent(user.uid),
    ])
      .then(([ex, att]) => {
        setExam(ex);
        setAttempts(att.filter((a) => a.examId === examId));
      })
      .finally(() => setLoading(false));
  }, [examId, user]);

  const handleStart = async () => {
    if (!exam || !user) return;
    setStarting(true);
    try {
      const { attemptId } = await examService.startExam(exam.examId, user.uid);
      navigate(`/student/attempt/${attemptId}`);
    } catch (err) {
      toast({
        title: 'Cannot start examination',
        description: err instanceof Error ? err.message : 'Unable to start attempt.',
        variant: 'error',
      });
    } finally {
      setStarting(false);
    }
  };

  if (loading) {
    return (
      <AppShell
        title="Examination Briefing"
        breadcrumbs={[{ label: 'Student', to: '/student/dashboard' }, { label: 'Briefing' }]}
      >
        <Skeleton className="h-56 w-full" />
      </AppShell>
    );
  }

  if (!exam) {
    return (
      <AppShell
        title="Examination Not Found"
        breadcrumbs={[{ label: 'Student', to: '/student/dashboard' }, { label: 'Examinations', to: '/student/exams' }]}
      >
        <ErrorState
          title="Examination unavailable"
          message="This examination could not be found."
          onRetry={() => navigate('/student/exams')}
        />
      </AppShell>
    );
  }

  const avail = getExamAvailability(exam);
  const activeAttempt = attempts.find((a) => a.status === 'in_progress');
  const attemptsUsed = attempts.length;
  const maxAttemptsReached = !activeAttempt && attemptsUsed >= exam.settings.maxAttempts;

  return (
    <AppShell
      title={exam.title}
      breadcrumbs={[
        { label: 'Student', to: '/student/dashboard' },
        { label: 'Examinations', to: '/student/exams' },
        { label: exam.title },
      ]}
      actions={
        <Button asChild variant="outline" size="sm">
          <Link to="/student/exams">
            <ArrowLeft className="h-4 w-4" />
            Back to Examinations
          </Link>
        </Button>
      }
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-8">
          <CardHeader>
            <div className="flex items-center justify-between gap-2">
              <Badge variant="primary">{exam.subject}</Badge>
              <StatusBadge status={avail} />
            </div>
            <CardTitle className="pt-2 text-xl">{exam.title}</CardTitle>
            <CardDescription>{exam.description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="rounded-md border border-slate-200 bg-slate-50 p-4 space-y-2">
              <h4 className="text-sm font-semibold text-[#0F2942]">Examination Instructions</h4>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                {exam.instructions || 'Read every question carefully before submitting.'}
              </p>
            </div>

            <div className="rounded-md border border-blue-200 bg-blue-50/60 p-4 flex items-start gap-3 text-xs text-slate-700">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#2563EB]" />
              <div>
                <p className="font-semibold text-[#0F2942]">Server-Authoritative Timing &amp; Autosave</p>
                <p className="mt-1">
                  Once started, your deadline is locked on the server. Your responses autosave
                  automatically, and your submission is evaluated securely on the backend.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-4 h-fit">
          <CardHeader>
            <CardTitle>Assessment Summary</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4 text-sm">
            <div className="space-y-2.5">
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-500">Duration</span>
                <span className="font-semibold text-[#0F2942]">{exam.duration} minutes</span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-500">Questions</span>
                <span className="font-semibold text-[#0F2942]">{exam.questionCount}</span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-500">Total / Pass Marks</span>
                <span className="font-semibold text-[#0F2942]">
                  {exam.totalMarks} / {exam.passingMarks}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-500">Negative Marking</span>
                <span className="font-semibold text-[#0F2942]">
                  {exam.settings.negativeMarking > 0 ? `-${exam.settings.negativeMarking}` : 'None'}
                </span>
              </div>
              <div className="flex justify-between border-b border-slate-100 pb-2">
                <span className="text-slate-500">Attempts Used</span>
                <span className="font-semibold text-[#0F2942]">
                  {attemptsUsed} / {exam.settings.maxAttempts}
                </span>
              </div>
              <div className="text-xs text-slate-500 pt-1">
                <p>Opens: {formatDateTime(exam.startTime)}</p>
                <p>Closes: {formatDateTime(exam.endTime)}</p>
              </div>
            </div>

            {avail !== 'available' ? (
              <div className="flex items-center gap-2 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>
                  {avail === 'upcoming'
                    ? 'This examination is not open yet.'
                    : 'The examination schedule window has closed.'}
                </span>
              </div>
            ) : maxAttemptsReached ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>
                    You have completed this examination ({attemptsUsed}/{exam.settings.maxAttempts} attempt used). Each test can only be taken once.
                  </span>
                </div>
                <Button asChild variant="outline" className="w-full">
                  <Link to="/student/results">View My Results</Link>
                </Button>
              </div>
            ) : (
              <Button
                variant="primary"
                size="lg"
                className="w-full"
                onClick={handleStart}
                disabled={starting}
              >
                <PlayCircle className="h-4 w-4" />
                {starting
                  ? 'Initializing Attempt...'
                  : activeAttempt
                  ? 'Resume Examination'
                  : 'Start Examination'}
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
};
