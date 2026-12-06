import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Clock,
  CheckCircle2,
  CloudOff,
  Flag,
  ChevronLeft,
  ChevronRight,
  Send,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { Logo } from '@/components/common/Logo';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { LoadingScreen } from '@/components/common/LoadingScreen';
import { ErrorState } from '@/components/common/ErrorState';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/components/ui/toast';
import { examService } from '@/services/exams/examService';
import { Exam, SanitizedQuestion } from '@/types';
import { formatCountdown } from '@/utils/format';

type SaveState = 'saved' | 'saving' | 'error';

export const StudentExamAttemptPage: React.FC = () => {
  const { attemptId } = useParams<{ attemptId: string }>();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [exam, setExam] = useState<
    Pick<Exam, 'examId' | 'title' | 'subject' | 'duration' | 'totalMarks' | 'instructions'> | null
  >(null);
  const [questions, setQuestions] = useState<SanitizedQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [flaggedIds, setFlaggedIds] = useState<string[]>([]);
  const [visitedIds, setVisitedIds] = useState<Record<string, boolean>>({});
  const [currentIdx, setCurrentIdx] = useState(0);

  const [remainingSeconds, setRemainingSeconds] = useState<number>(0);
  const [saveState, setSaveState] = useState<SaveState>('saved');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const deadlineOffsetRef = useRef<number>(0);
  const submittedRef = useRef(false);
  const answersRef = useRef(answers);
  const flaggedRef = useRef(flaggedIds);

  answersRef.current = answers;
  flaggedRef.current = flaggedIds;

  // Load questions & restore saved answers
  useEffect(() => {
    if (!attemptId || !user) return;
    setLoading(true);
    examService
      .getExamQuestions(attemptId, user.uid)
      .then((res) => {
        if (res.attempt.status !== 'in_progress') {
          navigate('/student/results', { replace: true });
          return;
        }
        setExam(res.exam);
        setQuestions(res.questions);

        // Restore saved answers from server + any newer local offline cache
        let mergedAnswers = { ...res.attempt.answers };
        try {
          const cached = window.sessionStorage.getItem(`proctora_attempt_${attemptId}`);
          if (cached) {
            const parsed = JSON.parse(cached) as Record<string, number>;
            mergedAnswers = { ...mergedAnswers, ...parsed };
          }
        } catch {
          // ignore storage errors
        }

        setAnswers(mergedAnswers);
        setFlaggedIds(res.attempt.flaggedQuestionIds);
        if (res.questions[0]) {
          setVisitedIds({ [res.questions[0].questionId]: true });
        }

        // Compute server-authoritative deadline adjusted for client clock skew
        const clockSkew = res.attempt.serverNowMs - Date.now();
        deadlineOffsetRef.current = res.attempt.deadlineMs - clockSkew;
        setRemainingSeconds(res.attempt.remainingSeconds);
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Unable to load examination attempt.');
      })
      .finally(() => setLoading(false));
  }, [attemptId, user, navigate]);

  const persistAnswers = useCallback(
    async (nextAnswers: Record<string, number>, nextFlagged: string[]) => {
      if (!attemptId || !user || submittedRef.current) return;
      setSaveState('saving');
      try {
        window.sessionStorage.setItem(
          `proctora_attempt_${attemptId}`,
          JSON.stringify(nextAnswers)
        );
      } catch {
        // ignore storage errors
      }
      try {
        await examService.saveExamAnswers(attemptId, user.uid, nextAnswers, nextFlagged);
        setSaveState('saved');
      } catch {
        setSaveState('error');
      }
    },
    [attemptId, user]
  );

  // Periodic autosave & retry on connection issue
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (!submittedRef.current && questions.length > 0) {
        persistAnswers(answersRef.current, flaggedRef.current);
      }
    }, 12000);
    return () => window.clearInterval(timer);
  }, [persistAnswers, questions.length]);

  // Optional tab visibility monitoring event (honestly logged, never overclaimed)
  useEffect(() => {
    if (!attemptId || !user || !exam) return;
    const onVisChange = () => {
      if (document.visibilityState === 'hidden' && !submittedRef.current) {
        examService.recordMonitoringEvent(attemptId, exam.examId, user.uid, 'tab_hidden');
      }
    };
    document.addEventListener('visibilitychange', onVisChange);
    return () => document.removeEventListener('visibilitychange', onVisChange);
  }, [attemptId, user, exam]);

  const handleFinalizeSubmit = useCallback(
    async (isAuto: boolean) => {
      if (!attemptId || !user || submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);
      try {
        await examService.submitExam(attemptId, user.uid, answersRef.current, isAuto);
        try {
          window.sessionStorage.removeItem(`proctora_attempt_${attemptId}`);
        } catch {
          // ignore
        }
        toast({
          title: isAuto ? 'Time Expired — Auto-Submitted' : 'Examination Submitted',
          description: 'Your answers have been locked and evaluated on the server.',
          variant: isAuto ? 'warning' : 'success',
        });
        navigate('/student/results', { replace: true });
      } catch (err) {
        submittedRef.current = false;
        setSubmitting(false);
        toast({
          title: 'Submission issue',
          description: err instanceof Error ? err.message : 'Unable to submit right now.',
          variant: 'error',
        });
      }
    },
    [attemptId, user, navigate, toast]
  );

  // Authoritative countdown tick
  useEffect(() => {
    if (loading || loadError || !exam) return;
    const interval = window.setInterval(() => {
      const secs = Math.max(0, Math.floor((deadlineOffsetRef.current - Date.now()) / 1000));
      setRemainingSeconds(secs);
      if (secs <= 0 && !submittedRef.current) {
        handleFinalizeSubmit(true);
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [loading, loadError, exam, handleFinalizeSubmit]);

  const selectQuestion = (idx: number) => {
    setCurrentIdx(idx);
    const q = questions[idx];
    if (q) {
      setVisitedIds((prev) => ({ ...prev, [q.questionId]: true }));
    }
  };

  const handleAnswerSelect = (optionIdx: number) => {
    const q = questions[currentIdx];
    if (!q) return;
    const next = { ...answers, [q.questionId]: optionIdx };
    setAnswers(next);
    persistAnswers(next, flaggedIds);
  };

  const handleClearResponse = () => {
    const q = questions[currentIdx];
    if (!q) return;
    const next = { ...answers };
    delete next[q.questionId];
    setAnswers(next);
    persistAnswers(next, flaggedIds);
  };

  const handleToggleFlag = () => {
    const q = questions[currentIdx];
    if (!q) return;
    const nextFlagged = flaggedIds.includes(q.questionId)
      ? flaggedIds.filter((id) => id !== q.questionId)
      : [...flaggedIds, q.questionId];
    setFlaggedIds(nextFlagged);
    persistAnswers(answers, nextFlagged);
  };

  if (loading) {
    return <LoadingScreen message="Loading examination questions from secure server..." />;
  }

  if (loadError || !exam) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-6">
        <div className="max-w-md w-full">
          <ErrorState
            title="Unable to Start Examination Session"
            message={loadError ?? 'Attempt could not be verified.'}
            onRetry={() => navigate('/student/exams')}
          />
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIdx];
  const answeredCount = Object.keys(answers).length;
  const unansweredCount = questions.length - answeredCount;
  const isLowTime = remainingSeconds <= 120;

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC]">
      {/* Straight Top Examination Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <Logo size="sm" />
            <div className="h-6 w-px bg-slate-200 hidden sm:block" />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-[#0F2942]">{exam.title}</p>
              <p className="truncate text-xs text-slate-500">
                Candidate: {user?.fullName} ({user?.studentId})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Save Status Indicator */}
            <div className="flex items-center gap-1.5 rounded border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs">
              {saveState === 'saving' && (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-[#2563EB]" />
                  <span className="text-slate-600">Saving...</span>
                </>
              )}
              {saveState === 'saved' && (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                  <span className="text-emerald-700 font-medium">Saved</span>
                </>
              )}
              {saveState === 'error' && (
                <>
                  <CloudOff className="h-3.5 w-3.5 text-amber-600" />
                  <span className="text-amber-800 font-medium">Connection issue</span>
                </>
              )}
            </div>

            {/* Countdown Timer */}
            <div
              className={`flex items-center gap-2 rounded-md border px-3 py-1.5 font-mono text-sm font-bold ${
                isLowTime
                  ? 'border-red-300 bg-red-50 text-red-700'
                  : 'border-slate-200 bg-[#0F2942] text-white'
              }`}
              aria-label="Remaining Examination Time"
            >
              <Clock className="h-4 w-4" />
              <span>{formatCountdown(remainingSeconds)}</span>
            </div>

            <Button
              variant="primary"
              size="sm"
              onClick={() => setConfirmOpen(true)}
              disabled={submitting}
            >
              <Send className="h-4 w-4" />
              Submit Exam
            </Button>
          </div>
        </div>
      </header>

      {/* Main Split Examination Workspace */}
      <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-6 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Question Navigation Panel */}
          <aside className="lg:col-span-4 xl:col-span-3 space-y-4">
            <Card>
              <CardContent className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#0F2942]">Question Palette</h2>
                  <span className="text-xs text-slate-500">
                    {answeredCount}/{questions.length} Answered
                  </span>
                </div>

                <div className="grid grid-cols-5 gap-2">
                  {questions.map((q, idx) => {
                    const isCurrent = idx === currentIdx;
                    const isAnswered = answers[q.questionId] !== undefined;
                    const isFlagged = flaggedIds.includes(q.questionId);
                    const isVisited = visitedIds[q.questionId];

                    let cellClass = 'border-slate-200 bg-slate-100 text-slate-600'; // Not visited
                    if (isFlagged) {
                      cellClass = 'border-violet-400 bg-violet-50 text-violet-800';
                    } else if (isAnswered) {
                      cellClass = 'border-emerald-500 bg-emerald-600 text-white';
                    } else if (isVisited) {
                      cellClass = 'border-amber-300 bg-amber-50 text-amber-900';
                    }

                    return (
                      <button
                        key={q.questionId}
                        type="button"
                        onClick={() => selectQuestion(idx)}
                        className={`h-10 rounded-md border text-xs font-semibold transition-colors ${cellClass} ${
                          isCurrent ? 'ring-2 ring-[#2563EB] ring-offset-1' : ''
                        }`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>

                {/* Clear Legend */}
                <div className="border-t border-slate-200 pt-3 grid grid-cols-2 gap-2 text-[11px] text-slate-600">
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-sm bg-emerald-600 inline-block" />
                    Answered
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-sm border border-amber-300 bg-amber-50 inline-block" />
                    Unanswered
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-sm border border-violet-400 bg-violet-50 inline-block" />
                    Marked Review
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-3 w-3 rounded-sm border border-slate-200 bg-slate-100 inline-block" />
                    Not Visited
                  </div>
                </div>
              </CardContent>
            </Card>
          </aside>

          {/* Main Question Area */}
          <section className="lg:col-span-8 xl:col-span-9">
            {currentQuestion ? (
              <Card>
                <CardContent className="p-6 sm:p-8 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4">
                    <div className="flex items-center gap-2">
                      <Badge variant="navy">
                        Question {currentIdx + 1} of {questions.length}
                      </Badge>
                      <Badge variant="outline">{currentQuestion.marks} Marks</Badge>
                    </div>
                    <Button
                      type="button"
                      variant={
                        flaggedIds.includes(currentQuestion.questionId) ? 'primary' : 'outline'
                      }
                      size="sm"
                      onClick={handleToggleFlag}
                    >
                      <Flag className="h-3.5 w-3.5" />
                      {flaggedIds.includes(currentQuestion.questionId)
                        ? 'Marked for Review'
                        : 'Mark for Review'}
                    </Button>
                  </div>

                  <p className="text-base sm:text-lg font-medium leading-relaxed text-[#0F2942]">
                    {currentQuestion.questionText}
                  </p>

                  <div className="space-y-3" role="radiogroup" aria-label="Answer Options">
                    {currentQuestion.options.map((opt, optIdx) => {
                      const selected = answers[currentQuestion.questionId] === optIdx;
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => handleAnswerSelect(optIdx)}
                          className={`flex w-full items-center gap-3.5 rounded-lg border p-4 text-left text-sm transition-colors ${
                            selected
                              ? 'border-[#2563EB] bg-blue-50/70 text-[#0F2942] font-medium'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border text-xs font-bold ${
                              selected
                                ? 'border-[#2563EB] bg-[#2563EB] text-white'
                                : 'border-slate-300 bg-slate-50 text-slate-700'
                            }`}
                          >
                            {String.fromCharCode(65 + optIdx)}
                          </span>
                          <span className="flex-1">{opt}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-5">
                    <div className="flex items-center gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={currentIdx === 0}
                        onClick={() => selectQuestion(currentIdx - 1)}
                      >
                        <ChevronLeft className="h-4 w-4" />
                        Previous
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        onClick={handleClearResponse}
                        disabled={answers[currentQuestion.questionId] === undefined}
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Clear
                      </Button>
                    </div>

                    <div className="flex items-center gap-2">
                      {currentIdx < questions.length - 1 ? (
                        <Button
                          type="button"
                          variant="primary"
                          onClick={() => {
                            persistAnswers(answers, flaggedIds);
                            selectQuestion(currentIdx + 1);
                          }}
                        >
                          Save &amp; Next
                          <ChevronRight className="h-4 w-4" />
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          variant="success"
                          onClick={() => setConfirmOpen(true)}
                        >
                          <Send className="h-4 w-4" />
                          Review &amp; Submit
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : null}
          </section>
        </div>
      </main>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Confirm Examination Submission"
        description={`You have answered ${answeredCount} out of ${questions.length} questions (${unansweredCount} unanswered, ${flaggedIds.length} marked for review). Once submitted, your answers cannot be modified.`}
        confirmLabel="Submit Examination"
        variant="primary"
        loading={submitting}
        onConfirm={() => handleFinalizeSubmit(false)}
      />
    </div>
  );
};
