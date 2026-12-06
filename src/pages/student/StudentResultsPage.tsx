import React, { useEffect, useState } from 'react';
import { Award } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent } from '@/components/ui/card';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { useAuth } from '@/contexts/AuthContext';
import { resultService } from '@/services/results/resultService';
import { ExamResult } from '@/types';
import { formatDateTime } from '@/utils/format';

export const StudentResultsPage: React.FC = () => {
  const { user } = useAuth();
  const [results, setResults] = useState<ExamResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;
    resultService
      .listResultsForStudent(user.uid)
      .then(setResults)
      .finally(() => setLoading(false));
  }, [user]);

  return (
    <AppShell
      title="My Published Results"
      breadcrumbs={[{ label: 'Student', to: '/student/dashboard' }, { label: 'Results' }]}
    >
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
