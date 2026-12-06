import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  FileText,
  Activity,
  CheckCircle2,
  ClipboardCheck,
  TrendingUp,
  PlusCircle,
  HelpCircle,
  Award,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  AreaChart,
  Area,
} from 'recharts';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/common/StatusBadge';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/toast';
import { examService } from '@/services/exams/examService';
import { studentService } from '@/services/students/studentService';
import { resultService } from '@/services/results/resultService';
import { seedStarterExamSuite } from '@/services/demo/starterContent';
import { Exam, ExamResult, Submission, UserProfile } from '@/types';
import { formatDateShort, formatDateTime } from '@/utils/format';

export const AdminDashboardPage: React.FC = () => {
  const { backendMode } = useAuth();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [submissions, setSubmissions] = useState<Submission[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);

  const loadDashboard = () => {
    Promise.all([
      studentService.listStudents(),
      examService.listExamsForAdmin(),
      resultService.listSubmissionsForAdmin(),
      resultService.listResultsForAdmin(),
    ])
      .then(([stu, ex, sub, res]) => {
        setStudents(stu);
        setExams(ex);
        setSubmissions(sub);
        setResults(res);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleSeedStarter = async () => {
    setSeeding(true);
    try {
      const res = await seedStarterExamSuite();
      toast({
        title: 'Starter Questions & Exams Ready',
        description: `Added ${res.questionsAdded} question(s) and ${res.examsCreated} live examination(s).`,
        variant: 'success',
      });
      loadDashboard();
    } catch (err) {
      toast({
        title: 'Unable to seed starter content',
        description: err instanceof Error ? err.message : 'Check Firestore permissions.',
        variant: 'error',
      });
    } finally {
      setSeeding(false);
    }
  };

  const now = Date.now();
  const activeExams = exams.filter(
    (e) =>
      ['published', 'active'].includes(e.status) &&
      Date.parse(e.startTime) <= now &&
      Date.parse(e.endTime) >= now
  );
  const completedExams = exams.filter(
    (e) => e.status === 'completed' || (e.status === 'published' && Date.parse(e.endTime) < now)
  );
  const upcomingExams = exams.filter(
    (e) => e.status === 'published' && Date.parse(e.startTime) > now
  );

  const avgPerformance =
    results.length > 0
      ? (results.reduce((s, r) => s + r.percentage, 0) / results.length).toFixed(1)
      : '0.0';

  const kpis = [
    { label: 'Total Students', value: students.length, icon: Users, color: 'text-[#2563EB]' },
    { label: 'Total Examinations', value: exams.length, icon: FileText, color: 'text-[#0F2942]' },
    { label: 'Active Examinations', value: activeExams.length, icon: Activity, color: 'text-emerald-600' },
    { label: 'Completed Exams', value: completedExams.length, icon: CheckCircle2, color: 'text-violet-600' },
    { label: 'Total Submissions', value: submissions.length, icon: ClipboardCheck, color: 'text-[#2563EB]' },
    { label: 'Avg. Performance', value: `${avgPerformance}%`, icon: TrendingUp, color: 'text-emerald-600' },
  ];

  const subjectChartData = Object.values(
    results.reduce<Record<string, { subject: string; totalPct: number; count: number }>>(
      (acc, r) => {
        if (!acc[r.subject]) acc[r.subject] = { subject: r.subject, totalPct: 0, count: 0 };
        acc[r.subject].totalPct += r.percentage;
        acc[r.subject].count += 1;
        return acc;
      },
      {}
    )
  ).map((d) => ({
    subject: d.subject.length > 18 ? `${d.subject.slice(0, 16)}…` : d.subject,
    avgScore: Number((d.totalPct / d.count).toFixed(1)),
  }));

  const examActivityData = exams.slice(0, 6).map((e) => {
    const liveSubCount = submissions.filter((s) => s.examId === e.examId).length;
    const examResults = results.filter((r) => r.examId === e.examId);
    const livePassRate =
      examResults.length > 0
        ? Number(
            (
              (examResults.filter((r) => r.resultStatus === 'pass').length / examResults.length) *
              100
            ).toFixed(1)
          )
        : e.stats?.passRate ?? 0;
    return {
      name: e.title.length > 16 ? `${e.title.slice(0, 14)}…` : e.title,
      submissions: liveSubCount > 0 ? liveSubCount : e.stats?.submissionCount ?? 0,
      passRate: livePassRate,
    };
  });

  return (
    <AppShell
      title="Administrator Dashboard"
      breadcrumbs={[{ label: 'Admin' }, { label: 'Dashboard' }]}
      actions={
        <div className="flex flex-wrap items-center justify-between gap-3 w-full">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-slate-700">Quick Actions:</span>
            {backendMode === 'demo' && <Badge variant="warning">Sample Data Active</Badge>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {exams.length < 7 && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleSeedStarter}
                disabled={seeding}
              >
                <Sparkles className="h-4 w-4 text-[#2563EB]" />
                {seeding ? 'Seeding All Departments...' : 'Seed Dept Exams (5 Qs/Dept)'}
              </Button>
            )}
            <Button asChild variant="primary" size="sm">
              <Link to="/admin/exams/create">
                <PlusCircle className="h-4 w-4" />
                Create Examination
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/questions">
                <HelpCircle className="h-4 w-4" />
                Question Bank
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/results">
                <Award className="h-4 w-4" />
                Publish Results
              </Link>
            </Button>
          </div>
        </div>
      }
    >
      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label}>
              <CardContent className="p-5">
                {loading ? (
                  <Skeleton className="h-14 w-full" />
                ) : (
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-xs font-medium text-slate-500">{kpi.label}</p>
                      <p className="mt-2 text-2xl font-bold text-[#0F2942]">{kpi.value}</p>
                    </div>
                    <div className="rounded-md bg-slate-100 p-2">
                      <Icon className={`h-4 w-4 ${kpi.color}`} />
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Examination Activity</CardTitle>
            <CardDescription>
              Submission volume across recent examinations
              {backendMode === 'demo' ? ' (Sample Data)' : ''}
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {examActivityData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                No examination activity recorded yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={examActivityData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Bar dataKey="submissions" name="Submissions" fill="#2563EB" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Student Performance by Subject</CardTitle>
            <CardDescription>
              Average percentage across evaluated results
              {backendMode === 'demo' ? ' (Sample Data)' : ''}
            </CardDescription>
          </CardHeader>
          <CardContent className="h-72">
            {subjectChartData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                No evaluated results available yet.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={subjectChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="subject" tick={{ fontSize: 11, fill: '#64748B' }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} />
                  <Tooltip />
                  <Area
                    type="monotone"
                    dataKey="avgScore"
                    name="Average %"
                    stroke="#0F2942"
                    fill="#DBEAFE"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Three Operational Tables */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle>Recent Registrations</CardTitle>
              <CardDescription>Latest student accounts</CardDescription>
            </div>
            <Link to="/admin/students" className="text-xs font-medium text-[#2563EB] hover:underline flex items-center gap-1">
              View all <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {students.slice(0, 4).map((stu) => (
              <div
                key={stu.uid}
                className="flex items-center justify-between rounded-md border border-slate-100 bg-slate-50/70 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#0F2942]">{stu.fullName}</p>
                  <p className="truncate text-xs text-slate-500">
                    {stu.studentId} · {stu.department}
                  </p>
                </div>
                <StatusBadge status={stu.accountStatus} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle>Recent Submissions</CardTitle>
              <CardDescription>Server-evaluated answer sheets</CardDescription>
            </div>
            <Link to="/admin/results" className="text-xs font-medium text-[#2563EB] hover:underline flex items-center gap-1">
              Results <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {results.slice(0, 4).map((res) => (
              <div
                key={res.resultId}
                className="flex items-center justify-between rounded-md border border-slate-100 bg-slate-50/70 px-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-[#0F2942]">{res.studentName}</p>
                  <p className="truncate text-xs text-slate-500">{res.examTitle}</p>
                </div>
                <div className="text-right shrink-0 ml-2">
                  <p className="text-xs font-bold text-[#0F2942]">{res.percentage}%</p>
                  <StatusBadge status={res.resultStatus} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <div>
              <CardTitle>Upcoming Examinations</CardTitle>
              <CardDescription>Scheduled assessments</CardDescription>
            </div>
            <Link to="/admin/exams" className="text-xs font-medium text-[#2563EB] hover:underline flex items-center gap-1">
              Manage <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingExams.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">
                No upcoming examinations scheduled.
              </p>
            ) : (
              upcomingExams.slice(0, 4).map((exam) => (
                <div
                  key={exam.examId}
                  className="rounded-md border border-slate-100 bg-slate-50/70 px-3 py-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="truncate text-sm font-medium text-[#0F2942]">{exam.title}</p>
                    <Badge variant="primary">{exam.duration}m</Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    Starts {formatDateTime(exam.startTime)} · {formatDateShort(exam.endTime)}
                  </p>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </AppShell>
  );
};
