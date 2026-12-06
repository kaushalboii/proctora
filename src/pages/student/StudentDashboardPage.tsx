import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Clock,
  CheckCircle2,
  Calendar,
  Award,
  PlayCircle,
  BookOpen,
  TrendingUp,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { ErrorState } from '@/components/common/ErrorState';
import { useAuth } from '@/contexts/AuthContext';
import { examService } from '@/services/exams/examService';
import { resultService } from '@/services/results/resultService';
import { Exam, ExamAttempt, ExamResult } from '@/types';
import { formatDateTime, formatDateShort } from '@/utils/format';

export function getExamAvailability(exam: Exam, nowMs = Date.now()) {
  const start = Date.parse(exam.startTime);
  const end = Date.parse(exam.endTime);
  if (exam.status === 'completed' || nowMs >= end) return 'completed';
  if (nowMs < start) return 'upcoming';
  return 'available';
}

export const StudentDashboardPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [exams, setExams] = useState<Exam[]>([]);
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadStudentData = () => {
    if (!user) return;
    setLoadError(null);
    Promise.all([
      examService.listExamsForStudent(user.uid, user.department),
      examService.listAttemptsForStudent(user.uid),
      resultService.listResultsForStudent(user.uid),
    ])
      .then(([ex, att, res]) => {
        setExams(ex);
        setAttempts(att);
        setResults(res);
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
      });
  };

  useEffect(() => {
    loadStudentData();
  }, [user]);

  const nowMs = Date.now();
  const availableExams = exams.filter((e) => getExamAvailability(e, nowMs) === 'available');
  const upcomingExams = exams.filter((e) => getExamAvailability(e, nowMs) === 'upcoming');
  const completedExams = exams.filter((e) => getExamAvailability(e, nowMs) === 'completed');
  const inProgressAttempts = attempts.filter((a) => a.status === 'in_progress');
  const avgScore =
    results.length > 0
      ? (results.reduce((s, r) => s + r.percentage, 0) / results.length).toFixed(1)
      : '—';

  const filteredExams = useMemo(() => {
    const q = search.toLowerCase();
    return exams.filter((e) => {
      const avail = getExamAvailability(e, nowMs);
      const matchSearch =
        !q || e.title.toLowerCase().includes(q) || e.subject.toLowerCase().includes(q);
      const matchFilter = statusFilter === 'all' || avail === statusFilter;
      return matchSearch && matchFilter;
    });
  }, [exams, search, statusFilter, nowMs]);

  return (
    <AppShell
      title="Student Dashboard"
      breadcrumbs={[{ label: 'Student' }, { label: 'Dashboard' }]}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search examinations..."
    >
      {loadError && (
        <ErrorState
          title="Unable to load live Firestore data"
          message={loadError}
          onRetry={loadStudentData}
        />
      )}
      {/* Welcome & Profile Summary Banner */}
      <Card>
        <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-bold text-[#0F2942]">
                Welcome back, {user?.fullName}
              </h2>
              <Badge variant="primary">{user?.studentId}</Badge>
              <Badge variant="outline">{user?.department}</Badge>
            </div>
            <p className="text-sm text-slate-600">
              View your scheduled assessments, launch active examinations, and track published
              outcomes.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button asChild variant="outline" size="sm">
              <Link to="/student/results">View Results</Link>
            </Button>
            <Button asChild variant="primary" size="sm">
              <Link to="/student/exams">All Examinations</Link>
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-6">
        {[
          { label: 'Available Now', value: availableExams.length, icon: PlayCircle, cls: 'text-emerald-600' },
          { label: 'Upcoming', value: upcomingExams.length, icon: Calendar, cls: 'text-[#2563EB]' },
          { label: 'Active Attempts', value: inProgressAttempts.length, icon: Clock, cls: 'text-amber-600' },
          { label: 'Completed', value: completedExams.length, icon: CheckCircle2, cls: 'text-[#0F2942]' },
          { label: 'Total Attempts', value: attempts.length, icon: BookOpen, cls: 'text-[#2563EB]' },
          { label: 'Average Score', value: avgScore === '—' ? '—' : `${avgScore}%`, icon: TrendingUp, cls: 'text-emerald-600' },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <Card key={item.label}>
              <CardContent className="p-4 flex items-start justify-between">
                <div>
                  <p className="text-xs text-slate-500">{item.label}</p>
                  <p className="mt-1.5 text-xl font-bold text-[#0F2942]">{item.value}</p>
                </div>
                <Icon className={`h-4 w-4 ${item.cls}`} />
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Examinations Grid */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-semibold text-[#0F2942]">Assigned Examinations</h3>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-44 h-9 bg-white">
              <SelectValue placeholder="Filter status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Examinations</SelectItem>
              <SelectItem value="available">Available Now</SelectItem>
              <SelectItem value="upcoming">Upcoming</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {filteredExams.length === 0 ? (
          <EmptyState
            title="No examinations match your filter"
            description="Adjust your search or status filter to see your assigned assessments."
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredExams.map((exam) => {
              const avail = getExamAvailability(exam, nowMs);
              const examAttempts = attempts.filter((a) => a.examId === exam.examId);
              const activeAttempt = examAttempts.find((a) => a.status === 'in_progress');
              const usedAllAttempts =
                !activeAttempt && examAttempts.length >= exam.settings.maxAttempts;
              return (
                <Card key={exam.examId} className="flex flex-col justify-between">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between gap-2">
                      <Badge variant="outline">{exam.subject}</Badge>
                      <StatusBadge status={usedAllAttempts ? 'completed' : avail} />
                    </div>
                    <CardTitle className="pt-2 leading-snug">{exam.title}</CardTitle>
                    <CardDescription className="line-clamp-2">{exam.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-2 rounded-md border border-slate-100 bg-slate-50 p-3 text-xs">
                      <div>
                        <span className="text-slate-500">Duration:</span>{' '}
                        <strong className="text-[#0F2942]">{exam.duration} mins</strong>
                      </div>
                      <div>
                        <span className="text-slate-500">Total Marks:</span>{' '}
                        <strong className="text-[#0F2942]">{exam.totalMarks}</strong>
                      </div>
                      <div className="col-span-2">
                        <span className="text-slate-500">Window:</span>{' '}
                        <strong className="text-[#0F2942]">
                          {formatDateShort(exam.startTime)} – {formatDateShort(exam.endTime)}
                        </strong>
                      </div>
                    </div>

                    {usedAllAttempts ? (
                      <Button
                        variant="outline"
                        className="w-full"
                        onClick={() => navigate('/student/results')}
                      >
                        Completed · View Result
                      </Button>
                    ) : (
                      <Button
                        variant={avail === 'available' ? 'primary' : 'outline'}
                        className="w-full"
                        onClick={() => navigate(`/student/exams/${exam.examId}`)}
                      >
                        {activeAttempt
                          ? 'Resume Examination'
                          : avail === 'available'
                          ? 'Start Examination'
                          : 'View Details'}
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Recent Results & Attempt History */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Published Results</CardTitle>
              <CardDescription>Verified scores released by administrators</CardDescription>
            </div>
            <Award className="h-5 w-5 text-[#2563EB]" />
          </CardHeader>
          <CardContent className="space-y-3">
            {results.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">
                No published results available yet.
              </p>
            ) : (
              results.slice(0, 4).map((res) => (
                <div
                  key={res.resultId}
                  className="flex items-center justify-between rounded-md border border-slate-200 px-4 py-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#0F2942]">{res.examTitle}</p>
                    <p className="text-xs text-slate-500">
                      {res.obtainedMarks}/{res.totalMarks} marks · Published{' '}
                      {formatDateShort(res.publishedAt)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-[#0F2942]">{res.percentage}%</p>
                    <StatusBadge status={res.resultStatus} />
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Examination History</CardTitle>
            <CardDescription>Your latest attempt records</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {attempts.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">
                You have not started any examinations yet.
              </p>
            ) : (
              attempts.slice(0, 4).map((att) => {
                const exam = exams.find((e) => e.examId === att.examId);
                return (
                  <div
                    key={att.attemptId}
                    className="flex items-center justify-between rounded-md border border-slate-200 px-4 py-3"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[#0F2942]">
                        {exam?.title ?? att.examId}
                      </p>
                      <p className="text-xs text-slate-500">
                        Started {formatDateTime(att.startedAt)}
                      </p>
                    </div>
                    <StatusBadge status={att.status} />
                  </div>
                );
              })
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
};
