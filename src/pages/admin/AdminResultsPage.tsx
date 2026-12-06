import React, { useEffect, useMemo, useState } from 'react';
import { Download, Eye, Send, EyeOff, CheckCheck, RefreshCw } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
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
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { useToast } from '@/components/ui/toast';
import { resultService } from '@/services/results/resultService';
import { examService } from '@/services/exams/examService';
import { DEPARTMENTS, Exam, ExamResult } from '@/types';
import { formatDateTime } from '@/utils/format';
import { exportRowsToCsv } from '@/utils/csv';

export const AdminResultsPage: React.FC = () => {
  const [results, setResults] = useState<ExamResult[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [pendingCount, setPendingCount] = useState(0);
  const [processingAll, setProcessingAll] = useState(false);
  const [search, setSearch] = useState('');
  const [examFilter, setExamFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [detailResult, setDetailResult] = useState<ExamResult | null>(null);
  const { toast } = useToast();

  const loadData = async () => {
    await resultService.evaluatePendingSubmissions().catch(() => 0);
    const [r, ex, subs] = await Promise.all([
      resultService.listResultsForAdmin(),
      examService.listExamsForAdmin(),
      resultService.listSubmissionsForAdmin(),
    ]);
    setResults(r);
    setExams(ex);
    setPendingCount(subs.filter((s) => s.evaluationStatus === 'pending').length);
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleEvaluateAndPublishAll = async () => {
    setProcessingAll(true);
    try {
      const { evaluated, published } = await resultService.evaluateAndPublishAllResults();
      toast({
        title: 'All Student Results Ready',
        description: `Evaluated ${evaluated} new submission(s) and published ${published} total result(s).`,
        variant: 'success',
      });
      await loadData();
    } catch (err) {
      toast({
        title: 'Unable to process results',
        description: err instanceof Error ? err.message : 'Check permissions.',
        variant: 'error',
      });
    } finally {
      setProcessingAll(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return results.filter((r) => {
      const matchSearch =
        !q ||
        r.studentName.toLowerCase().includes(q) ||
        r.studentRollId.toLowerCase().includes(q) ||
        r.examTitle.toLowerCase().includes(q);
      const matchExam = examFilter === 'all' || r.examId === examFilter;
      const matchDept = deptFilter === 'all' || r.department === deptFilter;
      return matchSearch && matchExam && matchDept;
    });
  }, [results, search, examFilter, deptFilter]);

  const handlePublishSelectedExam = async (publish: boolean) => {
    if (examFilter === 'all') {
      toast({
        title: 'Select an examination',
        description: 'Choose a specific examination from the filter to publish or hide its results.',
        variant: 'warning',
      });
      return;
    }
    const count = await resultService.publishExamResults(examFilter, publish);
    toast({
      title: publish ? 'Results published' : 'Results unpublished',
      description: `Updated ${count} student result record(s).`,
      variant: 'success',
    });
    loadData();
  };

  const handleExportCsv = () => {
    exportRowsToCsv(
      `proctora-results-${new Date().toISOString().slice(0, 10)}.csv`,
      [
        'Student Name',
        'Student ID',
        'Department',
        'Examination',
        'Obtained Marks',
        'Total Marks',
        'Percentage',
        'Status',
        'Published',
        'Evaluated At',
      ],
      filtered.map((r) => [
        r.studentName,
        r.studentRollId,
        r.department,
        r.examTitle,
        r.obtainedMarks,
        r.totalMarks,
        `${r.percentage}%`,
        r.resultStatus.toUpperCase(),
        r.published ? 'Yes' : 'No',
        r.evaluatedAt,
      ])
    );
    toast({ title: 'Report exported as CSV', variant: 'success' });
  };

  return (
    <AppShell
      title="Results & Evaluation Management"
      breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Results' }]}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search student name, ID, or exam..."
      actions={
        <div className="flex flex-wrap items-center justify-between gap-3 w-full">
          <div className="flex flex-wrap items-center gap-2">
            <Select value={examFilter} onValueChange={setExamFilter}>
              <SelectTrigger className="w-56 h-9">
                <SelectValue placeholder="Filter by Exam" />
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
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="success"
              size="sm"
              onClick={handleEvaluateAndPublishAll}
              disabled={processingAll}
            >
              <CheckCheck className="h-4 w-4" />
              {processingAll
                ? 'Evaluating & Publishing...'
                : `Get & Publish All Results${pendingCount > 0 ? ` (${pendingCount} Pending)` : ''}`}
            </Button>
            {examFilter !== 'all' && (
              <>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => handlePublishSelectedExam(true)}
                >
                  <Send className="h-4 w-4" />
                  Publish Selected
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handlePublishSelectedExam(false)}
                >
                  <EyeOff className="h-4 w-4" />
                  Unpublish
                </Button>
              </>
            )}
            <Button variant="outline" size="sm" onClick={loadData}>
              <RefreshCw className="h-4 w-4" />
              Refresh
            </Button>
            <Button variant="outline" size="sm" onClick={handleExportCsv}>
              <Download className="h-4 w-4" />
              Export CSV
            </Button>
          </div>
        </div>
      }
    >
      <Card>
        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No results found"
                description="Results appear automatically once students submit examinations."
              />
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Student</TableHead>
                  <TableHead>Examination</TableHead>
                  <TableHead>Marks</TableHead>
                  <TableHead>Percentage</TableHead>
                  <TableHead>Outcome</TableHead>
                  <TableHead>Visibility</TableHead>
                  <TableHead className="text-right">Details</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((res) => (
                  <TableRow key={res.resultId}>
                    <TableCell>
                      <p className="font-semibold text-[#0F2942]">{res.studentName}</p>
                      <p className="text-xs text-slate-500">
                        {res.studentRollId} · {res.department}
                      </p>
                    </TableCell>
                    <TableCell>
                      <p className="text-sm text-slate-800">{res.examTitle}</p>
                      <p className="text-xs text-slate-500">{res.subject}</p>
                    </TableCell>
                    <TableCell className="font-medium">
                      {res.obtainedMarks} / {res.totalMarks}
                    </TableCell>
                    <TableCell className="font-semibold text-[#0F2942]">
                      {res.percentage}%
                    </TableCell>
                    <TableCell>
                      <StatusBadge status={res.resultStatus} />
                    </TableCell>
                    <TableCell>
                      <Badge variant={res.published ? 'success' : 'default'}>
                        {res.published ? 'Published' : 'Unpublished'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setDetailResult(res)}
                        title="Inspect Submission Breakdown"
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={Boolean(detailResult)} onOpenChange={(o) => !o && setDetailResult(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submission Evaluation Breakdown</DialogTitle>
          </DialogHeader>
          {detailResult && (
            <div className="space-y-3 text-sm">
              <div className="rounded-md border border-slate-200 bg-slate-50 p-3">
                <p className="font-semibold text-[#0F2942]">{detailResult.studentName}</p>
                <p className="text-xs text-slate-500">{detailResult.examTitle}</p>
              </div>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded border border-emerald-200 bg-emerald-50 p-3">
                  <p className="text-xs text-emerald-700">Correct</p>
                  <p className="text-lg font-bold text-emerald-800">{detailResult.correctCount}</p>
                </div>
                <div className="rounded border border-red-200 bg-red-50 p-3">
                  <p className="text-xs text-red-700">Incorrect</p>
                  <p className="text-lg font-bold text-red-800">{detailResult.incorrectCount}</p>
                </div>
                <div className="rounded border border-slate-200 bg-slate-50 p-3">
                  <p className="text-xs text-slate-600">Unanswered</p>
                  <p className="text-lg font-bold text-slate-800">{detailResult.unansweredCount}</p>
                </div>
              </div>
              <div className="flex justify-between border-t border-slate-200 pt-3 text-xs text-slate-600">
                <span>Evaluated At: {formatDateTime(detailResult.evaluatedAt)}</span>
                <span>
                  Score: <strong>{detailResult.obtainedMarks}/{detailResult.totalMarks}</strong>
                </span>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
};
