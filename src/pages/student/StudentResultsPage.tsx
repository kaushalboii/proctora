import React, { useEffect, useState } from 'react';
import { Award, Clock } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
import { EmptyState } from '@/components/common/EmptyState';
import { useAuth } from '@/contexts/AuthContext';
import { resultService } from '@/services/results/resultService';
import { examService } from '@/services/exams/examService';
import { Exam, ExamResult, Submission } from '@/types';
import { formatDateTime } from '@/utils/format';

export const StudentResultsPage: React.FC = () => {
  const { user } = useAuth();
  const [results, setResults] = useState<ExamResult[]>([]);
  const [pendingSubs, setPendingSubs] = useState<Submission[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    Promise.all([
      resultService.listResultsForStudent(user.uid),
      resultService.listSubmissionsForStudent(user.uid),
      examService.listExamsForStudent(user.uid, user.department),
    ])
      .then(([res, subs, ex]) => {
        setResults(res);
        setExams(ex);
        const publishedAttemptIds = new Set(res.map((r) => r.attemptId));
        setPendingSubs(subs.filter((s) => !publishedAttemptIds.has(s.attemptId)));
      })
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <AppShell
      title="My Published Results"
      breadcrumbs={[{ label: 'Student', to: '/student/dashboard' }, { label: 'Results' }]}
    >
      {pendingSubs.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-base">
              <Clock className="h-4 w-4 text-amber-600" />
              Submitted — Awaiting Evaluation / Publication ({pendingSubs.length})
            </CardTitle>
            <CardDescription>
              Your answers are safely recorded in Cloud Firestore. Results appear below once evaluated and published by your administrator.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {pendingSubs.map((sub) => {
              const exam = exams.find((e) => e.examId === sub.examId);
              return (
                <div
                  key={sub.submissionId}
                  className="flex items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-semibold text-[#0F2942]">{exam?.title ?? sub.examId}</p>
                    <p className="text-xs text-slate-500">
                      Submitted {formatDateTime(sub.submittedAt)}
                    </p>
                  </div>
                  <Badge variant="warning">Pending Review</Badge>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          {!loading && results.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={Award}
                title="No published results yet"
                description="Results become visible here once your submitted examination is evaluated and published by an administrator."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Examination</TableHead>
                  <TableHead>Student</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Percentage</TableHead>
                  <TableHead>Accuracy Breakdown</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Published</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {results.map((res) => (
                  <TableRow key={res.resultId}>
                    <TableCell>
                      <p className="font-semibold text-[#0F2942]">{res.examTitle}</p>
                      <p className="text-xs text-slate-500">{res.subject}</p>
                    </TableCell>
                    <TableCell className="text-xs">
                      <p className="font-medium text-slate-800">{res.studentName}</p>
                      <p className="text-slate-500">{res.studentRollId}</p>
                    </TableCell>
                    <TableCell className="font-medium">
                      {res.obtainedMarks} / {res.totalMarks}
                    </TableCell>
                    <TableCell className="font-bold text-[#0F2942]">{res.percentage}%</TableCell>
                    <TableCell className="text-xs text-slate-600">
                      <span className="text-emerald-700 font-medium">{res.correctCount} correct</span>
                      {' · '}
                      <span className="text-red-600">{res.incorrectCount} wrong</span>
                      {' · '}
                      <span>{res.unansweredCount} skipped</span>
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={res.resultStatus} />
                    </TableCell>
                    <TableCell className="text-xs text-slate-500">
                      {formatDateTime(res.publishedAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </AppShell>
  );
};
