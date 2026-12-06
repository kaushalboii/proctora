import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { Exam, ExamAttempt, SUBJECTS } from '@/types';
import { formatDateTime } from '@/utils/format';
import { getExamAvailability } from './StudentDashboardPage';

export const StudentExamsPage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [exams, setExams] = useState<Exam[]>([]);
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('all');
  const [availFilter, setAvailFilter] = useState('all');
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadExams = () => {
    if (!user) return;
    setLoadError(null);
    Promise.all([
      examService.listExamsForStudent(user.uid, user.department),
      examService.listAttemptsForStudent(user.uid),
    ])
      .then(([ex, att]) => {
        setExams(ex);
        setAttempts(att);
      })
      .catch((err) => setLoadError(err instanceof Error ? err.message : 'Unable to load exams.'));
  };

  useEffect(() => {
    loadExams();
  }, [user]);

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return exams.filter((e) => {
      const avail = getExamAvailability(e);
      const mSearch = !q || e.title.toLowerCase().includes(q) || e.subject.toLowerCase().includes(q);
      const mSub = subjectFilter === 'all' || e.subject === subjectFilter;
      const mAvail = availFilter === 'all' || avail === availFilter;
      return mSearch && mSub && mAvail;
    });
  }, [exams, search, subjectFilter, availFilter]);

  return (
    <AppShell
      title="My Examinations"
      breadcrumbs={[{ label: 'Student', to: '/student/dashboard' }, { label: 'Examinations' }]}
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search by examination title or subject..."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <Select value={availFilter} onValueChange={setAvailFilter}>
            <SelectTrigger className="w-44 h-9">
              <SelectValue placeholder="Availability" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="available">Available Now</SelectItem>
              <SelectItem value="upcoming">Upcoming</SelectItem>
              <SelectItem value="completed">Completed</SelectItem>
            </SelectContent>
          </Select>

          <Select value={subjectFilter} onValueChange={setSubjectFilter}>
            <SelectTrigger className="w-52 h-9">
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
        </div>
      }
    >
      {loadError ? (
        <ErrorState title="Unable to load examinations" message={loadError} onRetry={loadExams} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No examinations found"
          description="No assigned examinations match your current search or filters."
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((exam) => {
            const avail = getExamAvailability(exam);
            const examAttempts = attempts.filter((a) => a.examId === exam.examId);
            const activeAttempt = examAttempts.find((a) => a.status === 'in_progress');
            const usedAllAttempts =
              !activeAttempt && examAttempts.length >= exam.settings.maxAttempts;
            return (
              <Card key={exam.examId} className="flex flex-col justify-between">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="primary">{exam.subject}</Badge>
                    <StatusBadge status={usedAllAttempts ? 'completed' : avail} />
                  </div>
                  <CardTitle className="pt-2">{exam.title}</CardTitle>
                  <CardDescription className="line-clamp-2">{exam.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 text-xs">
                  <div className="space-y-1.5 rounded border border-slate-100 bg-slate-50 p-3 text-slate-600">
                    <p>
                      Duration: <strong className="text-[#0F2942]">{exam.duration} mins</strong> ·{' '}
                      Marks: <strong className="text-[#0F2942]">{exam.totalMarks}</strong>
                    </p>
                    <p>Opens: {formatDateTime(exam.startTime)}</p>
                    <p>Closes: {formatDateTime(exam.endTime)}</p>
                  </div>
                  {usedAllAttempts ? (
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() => navigate('/student/results')}
                    >
                      Completed (1/1) · View Result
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
                        ? 'Open Briefing & Start'
                        : 'View Briefing'}
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </AppShell>
  );
};
