import React, { useEffect, useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from 'recharts';
import { FileText, Users, ClipboardCheck, TrendingUp, CheckCircle2, XCircle } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/common/StatusBadge';
import { useAuth } from '@/contexts/AuthContext';
import { examService } from '@/services/exams/examService';
import { studentService } from '@/services/students/studentService';
import { resultService } from '@/services/results/resultService';
import { DEPARTMENTS, Exam, ExamResult, SUBJECTS, UserProfile } from '@/types';
import { formatDateShort } from '@/utils/format';

const PIE_COLORS = ['#16A34A', '#DC2626'];

export const AdminAnalyticsPage: React.FC = () => {
  const { backendMode } = useAuth();
  const [exams, setExams] = useState<Exam[]>([]);
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [results, setResults] = useState<ExamResult[]>([]);

  const [deptFilter, setDeptFilter] = useState('all');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [examFilter, setExamFilter] = useState('all');
  const [dateRange, setDateRange] = useState<'all' | '7d' | '30d'>('all');

  useEffect(() => {
    Promise.all([
      examService.listExamsForAdmin(),
      studentService.listStudents(),
      resultService.listResultsForAdmin(),
    ]).then(([ex, st, res]) => {
      setExams(ex);
      setStudents(st);
      setResults(res);
    });
  }, []);

  const filteredResults = useMemo(() => {
    const now = Date.now();
    const cutoff =
      dateRange === '7d'
        ? now - 7 * 86400000
        : dateRange === '30d'
        ? now - 30 * 86400000
        : 0;

    return results.filter((r) => {
      const mDept = deptFilter === 'all' || r.department === deptFilter;
      const mSub = subjectFilter === 'all' || r.subject === subjectFilter;
      const mExam = examFilter === 'all' || r.examId === examFilter;
      const mDate = Date.parse(r.evaluatedAt) >= cutoff;
      return mDept && mSub && mExam && mDate;
    });
  }, [results, deptFilter, subjectFilter, examFilter, dateRange]);

  const totalSubmissions = filteredResults.length;
  const avgScore =
    totalSubmissions > 0
      ? Number(
          (filteredResults.reduce((s, r) => s + r.percentage, 0) / totalSubmissions).toFixed(1)
        )
      : 0;
  const passCount = filteredResults.filter((r) => r.resultStatus === 'pass').length;
  const failCount = totalSubmissions - passCount;
  const passPct = totalSubmissions > 0 ? Number(((passCount / totalSubmissions) * 100).toFixed(1)) : 0;
  const failPct = totalSubmissions > 0 ? Number(((failCount / totalSubmissions) * 100).toFixed(1)) : 0;

  const scoreDistribution = [
    { range: '0–25%', count: filteredResults.filter((r) => r.percentage <= 25).length },
    {
      range: '26–50%',
      count: filteredResults.filter((r) => r.percentage > 25 && r.percentage <= 50).length,
    },
    {
      range: '51–75%',
      count: filteredResults.filter((r) => r.percentage > 50 && r.percentage <= 75).length,
    },
    { range: '76–100%', count: filteredResults.filter((r) => r.percentage > 75).length },
  ];

  const subjectPerf = Object.values(
    filteredResults.reduce<Record<string, { subject: string; sum: number; count: number }>>(
      (acc, r) => {
        if (!acc[r.subject]) acc[r.subject] = { subject: r.subject, sum: 0, count: 0 };
        acc[r.subject].sum += r.percentage;
        acc[r.subject].count += 1;
        return acc;
      },
      {}
    )
  ).map((d) => ({
    subject: d.subject.length > 15 ? `${d.subject.slice(0, 14)}…` : d.subject,
    average: Number((d.sum / d.count).toFixed(1)),
  }));

  const monthlyActivity = Object.values(
    exams.reduce<Record<string, { month: string; exams: number; submissions: number }>>(
      (acc, ex) => {
        const label = new Date(ex.createdAt).toLocaleString('en-US', { month: 'short' });
        if (!acc[label]) acc[label] = { month: label, exams: 0, submissions: 0 };
        acc[label].exams += 1;
        acc[label].submissions += ex.stats?.submissionCount ?? 0;
        return acc;
      },
      {}
    )
  );

  const passFailData = [
    { name: 'Passed', value: passCount },
    { name: 'Failed', value: failCount },
  ];

  return (
    <AppShell
      title="Institutional Analytics"
      breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Analytics' }]}
      actions={
        <div className="flex flex-wrap items-center justify-between gap-3 w-full">
          <div className="flex flex-wrap items-center gap-2">
            <Select value={dateRange} onValueChange={(v) => setDateRange(v as 'all' | '7d' | '30d')}>
              <SelectTrigger className="w-36 h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Time</SelectItem>
                <SelectItem value="30d">Last 30 Days</SelectItem>
                <SelectItem value="7d">Last 7 Days</SelectItem>
              </SelectContent>
            </Select>

            <Select value={deptFilter} onValueChange={setDeptFilter}>
              <SelectTrigger className="w-48 h-9">
                <SelectValue placeholder="Department" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Departments</SelectItem>
                {DEPARTMENTS.map((d) => (
                  <SelectItem key={d} value={d}>
                    {d}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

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

            <Select value={examFilter} onValueChange={setExamFilter}>
              <SelectTrigger className="w-52 h-9">
                <SelectValue placeholder="Examination" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Examinations</SelectItem>
                {exams.map((ex) => (
                  <SelectItem key={ex.examId} value={ex.examId}>
                    {ex.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {backendMode === 'demo' && <Badge variant="warning">Sample Analytics Data</Badge>}
        </div>
      }
    >
      {/* 6 KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {[
          { label: 'Total Exams', val: exams.length, icon: FileText, cls: 'text-[#0F2942]' },
          { label: 'Total Students', val: students.length, icon: Users, cls: 'text-[#2563EB]' },
          { label: 'Submissions', val: totalSubmissions, icon: ClipboardCheck, cls: 'text-[#2563EB]' },
          { label: 'Average Score', val: `${avgScore}%`, icon: TrendingUp, cls: 'text-[#0F2942]' },
          { label: 'Pass Percentage', val: `${passPct}%`, icon: CheckCircle2, cls: 'text-emerald-600' },
          { label: 'Failure Rate', val: `${failPct}%`, icon: XCircle, cls: 'text-red-600' },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <Card key={k.label}>
              <CardContent className="p-5 flex items-start justify-between">
                <div>
                  <p className="text-xs text-slate-500">{k.label}</p>
                  <p className="mt-1.5 text-2xl font-bold text-[#0F2942]">{k.val}</p>
                </div>
                <Icon className={`h-5 w-5 ${k.cls}`} />
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Monthly Examination Activity &amp; Participation</CardTitle>
            <CardDescription>Examinations created vs submission volume</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={monthlyActivity}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="month" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Line type="monotone" dataKey="exams" name="Examinations" stroke="#0F2942" strokeWidth={2} />
                <Line type="monotone" dataKey="submissions" name="Submissions" stroke="#2563EB" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Score Distribution</CardTitle>
            <CardDescription>Student distribution across percentage bands</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scoreDistribution}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                <XAxis dataKey="range" tick={{ fontSize: 12 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Students" fill="#2563EB" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Subject-Wise Performance</CardTitle>
            <CardDescription>Mean score percentage by academic subject</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            {subjectPerf.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                No matching subject data.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={subjectPerf}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="subject" tick={{ fontSize: 11 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Bar dataKey="average" name="Avg %" fill="#0F2942" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Pass vs Fail Ratio</CardTitle>
            <CardDescription>Overall outcome across filtered evaluations</CardDescription>
          </CardHeader>
          <CardContent className="h-64 flex items-center justify-center">
            {totalSubmissions === 0 ? (
              <p className="text-sm text-slate-500">No submissions in selected filter range.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={passFailData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    label
                  >
                    {passFailData.map((entry, idx) => (
                      <Cell key={entry.name} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Results Table */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Evaluated Results</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Student</TableHead>
                <TableHead>Examination</TableHead>
                <TableHead>Score</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Evaluated</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredResults.slice(0, 8).map((r) => (
                <TableRow key={r.resultId}>
                  <TableCell>
                    <p className="font-semibold text-[#0F2942]">{r.studentName}</p>
                    <p className="text-xs text-slate-500">{r.department}</p>
                  </TableCell>
                  <TableCell>{r.examTitle}</TableCell>
                  <TableCell>
                    {r.obtainedMarks}/{r.totalMarks} ({r.percentage}%)
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={r.resultStatus} />
                  </TableCell>
                  <TableCell className="text-xs text-slate-500">
                    {formatDateShort(r.evaluatedAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </AppShell>
  );
};
