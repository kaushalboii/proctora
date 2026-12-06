import React, { useEffect, useMemo, useState } from 'react';
import { Eye, Edit, UserCheck, UserX } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { StatusBadge } from '@/components/common/StatusBadge';
import { EmptyState } from '@/components/common/EmptyState';
import { Pagination } from '@/components/common/Pagination';
import { useToast } from '@/components/ui/toast';
import { studentService } from '@/services/students/studentService';
import { AccountStatus, DEPARTMENTS, ExamResult, UserProfile } from '@/types';
import { formatDateShort } from '@/utils/format';

const PAGE_SIZE = 8;

export const AdminStudentsPage: React.FC = () => {
  const [students, setStudents] = useState<UserProfile[]>([]);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [selectedStudent, setSelectedStudent] = useState<UserProfile | null>(null);
  const [history, setHistory] = useState<ExamResult[]>([]);
  const [editStudent, setEditStudent] = useState<UserProfile | null>(null);
  const [editForm, setEditForm] = useState({ fullName: '', studentId: '', department: '' });
  const { toast } = useToast();

  const loadStudents = () => {
    studentService.listStudents().then(setStudents);
  };

  useEffect(() => {
    loadStudents();
  }, []);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return students.filter((s) => {
      const matchSearch =
        !q ||
        s.fullName.toLowerCase().includes(q) ||
        s.email.toLowerCase().includes(q) ||
        s.studentId.toLowerCase().includes(q);
      const matchDept = deptFilter === 'all' || s.department === deptFilter;
      const matchStatus = statusFilter === 'all' || s.accountStatus === statusFilter;
      return matchSearch && matchDept && matchStatus;
    });
  }, [students, search, deptFilter, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleViewProfile = async (stu: UserProfile) => {
    setSelectedStudent(stu);
    const res = await studentService.getStudentHistory(stu.uid);
    setHistory(res);
  };

  const handleToggleStatus = async (stu: UserProfile) => {
    const nextStatus: AccountStatus = stu.accountStatus === 'active' ? 'inactive' : 'active';
    try {
      await studentService.updateStudentStatus(stu.uid, nextStatus);
      toast({
        title: `Account ${nextStatus === 'active' ? 'activated' : 'deactivated'}`,
        description: `${stu.fullName}'s account is now ${nextStatus}.`,
        variant: 'success',
      });
      loadStudents();
    } catch (err) {
      toast({
        title: 'Status update failed',
        description: err instanceof Error ? err.message : 'Unable to update status.',
        variant: 'error',
      });
    }
  };

  const openEdit = (stu: UserProfile) => {
    setEditStudent(stu);
    setEditForm({
      fullName: stu.fullName,
      studentId: stu.studentId,
      department: stu.department,
    });
  };

  const saveEdit = async () => {
    if (!editStudent) return;
    await studentService.updateStudentDetails(editStudent.uid, editForm);
    toast({ title: 'Student details updated', variant: 'success' });
    setEditStudent(null);
    loadStudents();
  };

  return (
    <AppShell
      title="Student Management"
      breadcrumbs={[{ label: 'Admin', to: '/admin/dashboard' }, { label: 'Students' }]}
      searchValue={search}
      onSearchChange={(v) => {
        setSearch(v);
        setPage(1);
      }}
      searchPlaceholder="Search by name, ID, or email..."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Select
            value={deptFilter}
            onValueChange={(v) => {
              setDeptFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-52 h-9">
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

          <Select
            value={statusFilter}
            onValueChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
          >
            <SelectTrigger className="w-40 h-9">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
              <SelectItem value="suspended">Suspended</SelectItem>
            </SelectContent>
          </Select>
        </div>
      }
    >
      <Card>
        <CardContent className="p-0">
          {paginated.length === 0 ? (
            <div className="p-6">
              <EmptyState
                title="No students found"
                description="Try adjusting your search query or department filter."
              />
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Student ID</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead>Registered</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginated.map((stu) => (
                    <TableRow key={stu.uid}>
                      <TableCell>
                        <p className="font-semibold text-[#0F2942]">{stu.fullName}</p>
                        <p className="text-xs text-slate-500">{stu.email}</p>
                      </TableCell>
                      <TableCell className="font-mono text-xs">{stu.studentId}</TableCell>
                      <TableCell>{stu.department}</TableCell>
                      <TableCell className="text-xs text-slate-500">
                        {formatDateShort(stu.createdAt)}
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={stu.accountStatus} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="inline-flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            title="View Profile & History"
                            onClick={() => handleViewProfile(stu)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title="Edit Student"
                            onClick={() => openEdit(stu)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title={
                              stu.accountStatus === 'active'
                                ? 'Deactivate Account'
                                : 'Activate Account'
                            }
                            onClick={() => handleToggleStatus(stu)}
                          >
                            {stu.accountStatus === 'active' ? (
                              <UserX className="h-4 w-4 text-amber-600" />
                            ) : (
                              <UserCheck className="h-4 w-4 text-emerald-600" />
                            )}
                          </Button>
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

      {/* Profile & History Modal */}
      <Dialog open={Boolean(selectedStudent)} onOpenChange={(o) => !o && setSelectedStudent(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{selectedStudent?.fullName}</DialogTitle>
          </DialogHeader>
          {selectedStudent && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs">
                <div>
                  <span className="text-slate-500">Student ID:</span>{' '}
                  <strong className="text-[#0F2942]">{selectedStudent.studentId}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Department:</span>{' '}
                  <strong className="text-[#0F2942]">{selectedStudent.department}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Email:</span>{' '}
                  <strong className="text-[#0F2942]">{selectedStudent.email}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Status:</span>{' '}
                  <StatusBadge status={selectedStudent.accountStatus} />
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Examination History ({history.length})
                </p>
                {history.length === 0 ? (
                  <p className="text-xs text-slate-500 py-3">
                    No completed examination results for this student yet.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto">
                    {history.map((res) => (
                      <div
                        key={res.resultId}
                        className="flex items-center justify-between rounded border border-slate-200 px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-[#0F2942]">{res.examTitle}</p>
                          <p className="text-slate-500">
                            {res.obtainedMarks}/{res.totalMarks} ({res.percentage}%)
                          </p>
                        </div>
                        <StatusBadge status={res.resultStatus} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit Student Modal */}
      <Dialog open={Boolean(editStudent)} onOpenChange={(o) => !o && setEditStudent(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Student Details</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1">
              <Label>Full Name</Label>
              <Input
                value={editForm.fullName}
                onChange={(e) => setEditForm((p) => ({ ...p, fullName: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>Student ID</Label>
              <Input
                value={editForm.studentId}
                onChange={(e) => setEditForm((p) => ({ ...p, studentId: e.target.value }))}
              />
            </div>
            <div className="space-y-1">
              <Label>Department</Label>
              <Select
                value={editForm.department}
                onValueChange={(v) => setEditForm((p) => ({ ...p, department: v }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {DEPARTMENTS.map((d) => (
                    <SelectItem key={d} value={d}>
                      {d}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditStudent(null)}>
              Cancel
            </Button>
            <Button variant="primary" onClick={saveEdit}>
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
};
