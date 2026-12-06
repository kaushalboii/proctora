import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  PlusCircle,
  Eye,
  Edit,
  Copy,
  Trash2,
  Send,
  Archive,
  ArrowUpDown,
} from 'lucide-react';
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
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { Pagination } from '@/components/common/Pagination';
import { useToast } from '@/components/ui/toast';
import { examService } from '@/services/exams/examService';
import { DEPARTMENTS, Exam } from '@/types';
import { formatDateTime } from '@/utils/format';

const PAGE_SIZE = 8;

export const AdminExamsPage: React.FC = () => {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [deptFilter, setDeptFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'newest' | 'title' | 'startTime'>('newest');
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<Exam | null>(null);
  const { toast } = useToast();
  const navigate = useNavigate();

  const loadExams = () => {
    setLoading(true);
    examService
      .listExamsForAdmin()
      .then(setExams)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadExams();
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return exams
      .filter((e) => {
        const matchesSearch =
          !q ||
          e.title.toLowerCase().includes(q) ||
          e.subject.toLowerCase().includes(q) ||
          e.department.toLowerCase().includes(q);
        const matchesStatus = statusFilter === 'all' || e.status === statusFilter;
        const matchesDept = deptFilter === 'all' || e.department === deptFilter;
        return matchesSearch && matchesStatus && matchesDept;
      })
      .sort((a, b) => {
        if (sortBy === 'title') return a.title.localeCompare(b.title);
        if (sortBy === 'startTime')
          return new Date(a.startTime).getTime() - new Date(b.startTime).getTime();
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });
  }, [exams, search, statusFilter, deptFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handlePublishToggle = async (exam: Exam, nextStatus: 'published' | 'archived') => {
    try {
      await examService.publishExam(exam.examId, nextStatus);
      toast({
        title: `Examination ${nextStatus}`,
        description: `"${exam.title}" status updated to ${nextStatus}.`,
        variant: 'success',
      });
      loadExams();
    } catch (err) {
      toast({
        title: 'Action failed',
        description: err instanceof Error ? err.message : 'Could not update exam status.',
        variant: 'error',
      });
    }
  };

  const handleDuplicate = async (exam: Exam) => {
    try {
      await examService.duplicateExam(exam.examId);
      toast({
        title: 'Examination duplicated',
        description: `Created a draft copy of "${exam.title}".`,
        variant: 'success',
      });
      loadExams();
    } catch (err) {
      toast({
        title: 'Duplicate failed',
        description: err instanceof Error ? err.message : 'Unable to duplicate examination.',
        variant: 'error',
      });
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    try {
      await examService.deleteDraftExam(deleteTarget.examId);
      toast({
        title: 'Draft deleted',
        description: `"${deleteTarget.title}" was deleted.`,
        variant: 'success',
      });
      setDeleteTarget(null);
      loadExams();
    } catch (err) {
      toast({
        title: 'Delete failed',
        description: err instanceof Error ? err.message : 'Unable to delete draft.',
        variant: 'error',
      });
    }
  };

  return (
    <AppShell
      title="Examination Management"
      breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Examinations' }]}
      searchValue={search}
      onSearchChange={(v) => {
        setSearch(v);
        setPage(1);
      }}
      searchPlaceholder="Search exams by title, subject..."
      actions={
        <div className="flex flex-wrap items-center justify-between gap-3 w-full">
          <div className="flex flex-wrap items-center gap-2">
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
            >
              <SelectTrigger className="w-36 h-9">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="draft">Draft</SelectItem>
                <SelectItem value="published">Published</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={deptFilter}
              onValueChange={(v) => {
                setDeptFilter(v);
                setPage(1);
              }}
            >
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

            <Button
              variant="outline"
              size="sm"
              onClick={() =>
                setSortBy((prev) =>
                  prev === 'newest' ? 'title' : prev === 'title' ? 'startTime' : 'newest'
                )
              }
            >
              <ArrowUpDown className="h-3.5 w-3.5" />
              Sort: {sortBy === 'newest' ? 'Newest' : sortBy === 'title' ? 'Title' : 'Schedule'}
            </Button>
          </div>

          <Button asChild variant="primary" size="sm">
            <Link to="/admin/exams/create">
              <PlusCircle className="h-4 w-4" />
              Create Examination
            </Link>
          </Button>
        </div>
      }
    >
      <Card>
        <CardContent className="p-0">
          {!loading && paginated.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No examinations match your filters"
                description="Create a new examination or adjust your search and department filters."
                actionLabel="Create Examination"
                onAction={() => navigate('/admin/exams/create')}
              />
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Examination</TableHead>
                    <TableHead>Department &amp; Subject</TableHead>
                    <TableHead>Schedule Window</TableHead>
                    <TableHead>Config</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map((exam) => (
                    <TableRow key={exam.examId}>
                      <TableCell>
                        <Link
                          to={`/admin/exams/${exam.examId}`}
                          className="font-semibold text-[#0F2942] hover:text-[#2563EB]"
                        >
                          {exam.title}
                        </Link>
                        <p className="text-xs text-slate-500">
                          {exam.questionCount} questions · {exam.totalMarks} marks
                        </p>
                      </TableCell>
                      <TableCell>
                        <p className="text-sm text-slate-800">{exam.subject}</p>
                        <p className="text-xs text-slate-500">{exam.department}</p>
                      </TableCell>
                      <TableCell>
                        <p className="text-xs text-slate-700">
                          Start: {formatDateTime(exam.startTime)}
                        </p>
                        <p className="text-xs text-slate-500">
                          End: {formatDateTime(exam.endTime)}
                        </p>
                      </TableCell>
                      <TableCell>
                        <p className="text-xs text-slate-700">{exam.duration} mins</p>
                        <p className="text-xs text-slate-500 capitalize">
                          Assign: {exam.assignmentMode}
                        </p>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={exam.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="View Details"
                            onClick={() => navigate(`/admin/exams/${exam.examId}`)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Edit Examination"
                            onClick={() => navigate(`/admin/exams/create?edit=${exam.examId}`)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          {exam.status === 'draft' && (
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Publish Examination"
                              onClick={() => handlePublishToggle(exam, 'published')}
                            >
                              <Send className="h-4 w-4 text-emerald-600" />
                            </Button>
                          )}
                          {exam.status === 'published' && (
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Archive Examination"
                              onClick={() => handlePublishToggle(exam, 'archived')}
                            >
                              <Archive className="h-4 w-4 text-amber-600" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Duplicate Examination"
                            onClick={() => handleDuplicate(exam)}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                          {exam.status === 'draft' && (
                            <Button
                              variant="ghost"
                              size="icon"
                              title="Delete Draft"
                              onClick={() => setDeleteTarget(exam)}
                            >
                              <Trash2 className="h-4 w-4 text-red-600" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              <Pagination
                page={page}
                totalPages={totalPages}
                totalItems={filtered.length}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </>
          )}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete Draft Examination"
        description={`Are you sure you want to permanently delete "${deleteTarget?.title}"? This action cannot be undone.`}
        confirmLabel="Delete Draft"
        variant="destructive"
        onConfirm={handleDeleteConfirm}
      />
    </AppShell>
  );
};
