import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowLeft,
  BrainCircuit,
  Check,
  CircleCheck,
  Eye,
  EyeOff,
  Info,
  Lightbulb,
  RotateCcw,
  Send,
  Trophy,
  X,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { slideUp, staggerContainer, staggerItem } from '@/animations/variants';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { Modal } from '@/components/ui/Modal';
import { PageHeader } from '@/components/ui/PageHeader';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/AuthContext';
import { useQuiz, useSubmitQuizAttempt } from '@/hooks/useQuizzes';
import { paths } from '@/routes/paths';
import type { QuizAnswerMap } from '@/types/api';
import { cn } from '@/utils/cn';
import { formatDateTime } from '@/utils/format';
import { difficultyLabel, difficultyTone } from '@/utils/labels';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

export function QuizDetailPage() {
  const { quizId } = useParams<{ quizId: string }>();
  const { isStudent } = useAuth();
  const navigate = useNavigate();

  const quizQuery = useQuiz(quizId);
  const submit = useSubmitQuizAttempt(quizId);

  const [answers, setAnswers] = useState<QuizAnswerMap>({});
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  /* Staff can't attempt (the endpoint is student-only), so they get the key. */
  const [isKeyVisible, setIsKeyVisible] = useState(!isStudent);

  const quiz = quizQuery.data;
  const result = submit.data;
  const isSubmitted = Boolean(result);
  const reveal = isSubmitted || isKeyVisible;

  const total = quiz?.questions.length ?? 0;
  const answeredCount = Object.keys(answers).length;
  const percent = useMemo(() => {
    if (!result || result.total_marks === 0) return 0;
    return Math.round((result.score / result.total_marks) * 100);
  }, [result]);

  const select = (questionIndex: number, optionIndex: number) => {
    if (isSubmitted || !isStudent) return;
    setAnswers((current) => ({ ...current, [questionIndex]: optionIndex }));
  };

  const handleSubmit = () => {
    if (answeredCount < total) {
      setIsConfirmOpen(true);
      return;
    }
    submit.mutate(answers);
  };

  const restart = () => {
    setAnswers({});
    submit.reset();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="space-y-6 pb-4">
      <Link
        to={paths.quizzes}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All quizzes
      </Link>

      {quizQuery.isPending ? (
        <div className="space-y-6">
          <div className="space-y-3">
            <Skeleton className="h-4 w-20" />
            <Skeleton className="h-8 w-1/2" />
            <Skeleton className="h-4 w-1/3" />
          </div>
          <Card padding="lg">
            <SkeletonText lines={2} />
          </Card>
          <Card padding="lg">
            <SkeletonText lines={2} />
          </Card>
        </div>
      ) : quizQuery.isError ? (
        <ErrorState
          error={quizQuery.error}
          title="Couldn't load this quiz"
          onRetry={() => void quizQuery.refetch()}
          isRetrying={quizQuery.isFetching}
        />
      ) : quiz ? (
        <>
          <PageHeader
            eyebrow="Quiz"
            title={quiz.title}
            icon={<BrainCircuit className="h-5 w-5" aria-hidden />}
            meta={
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={difficultyTone(quiz.difficulty)}>
                  {difficultyLabel(quiz.difficulty)}
                </Badge>
                <Badge tone="neutral">{quiz.subject}</Badge>
                {quiz.topic ? <Badge tone="neutral">{quiz.topic}</Badge> : null}
                <span className="text-[12px] text-ink-faint">
                  {total} questions · {quiz.total_marks} marks · generated{' '}
                  {formatDateTime(quiz.created_at)}
                </span>
              </div>
            }
            actions={
              isStudent ? (
                isSubmitted ? (
                  <Button
                    variant="secondary"
                    leftIcon={<RotateCcw className="h-4 w-4" aria-hidden />}
                    onClick={restart}
                  >
                    Try again
                  </Button>
                ) : null
              ) : (
                <Button
                  variant="secondary"
                  leftIcon={
                    isKeyVisible ? (
                      <EyeOff className="h-4 w-4" aria-hidden />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden />
                    )
                  }
                  onClick={() => setIsKeyVisible((current) => !current)}
                >
                  {isKeyVisible ? 'Hide answer key' : 'Show answer key'}
                </Button>
              )
            }
          />

          {/* ---------------------------- role notice --------------------------- */}
          {!isStudent ? (
            <div className="flex items-start gap-3 rounded-2xl border border-line bg-elevated/50 px-4 py-3">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
              <p className="text-[12.5px] leading-relaxed text-ink-muted">
                Attempts are restricted to students by the API, so this is a
                read-only preview with the correct option marked and each
                explanation shown.
              </p>
            </div>
          ) : null}

          {/* ------------------------------ result ------------------------------ */}
          <AnimatePresence initial={false}>
            {result ? (
              <motion.div
                key="quiz-result"
                variants={slideUp}
                initial="initial"
                animate="animate"
                exit={{ opacity: 0, y: -8 }}
              >
                <Card variant="ai" padding="lg">
                  <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
                    <div className="flex items-center gap-4">
                      <span
                        className={cn(
                          'grid h-14 w-14 shrink-0 place-items-center rounded-2xl',
                          percent >= 60
                            ? 'bg-success-500/[0.12] text-success-500'
                            : 'bg-warning-500/[0.12] text-warning-500',
                        )}
                      >
                        <Trophy className="h-6 w-6" aria-hidden />
                      </span>
                      <div>
                        <p className="t-label text-ink-faint">Your score</p>
                        <p className="t-title mt-0.5">
                          {result.score}
                          <span className="text-ink-faint">/{result.total_marks}</span>
                        </p>
                        <p className="mt-0.5 text-[13px] text-ink-muted">
                          {result.correct_count} of {result.total_questions} correct
                        </p>
                      </div>
                    </div>

                    <div className="min-w-0 flex-1">
                      <ProgressBar
                        value={percent}
                        tone={percent >= 60 ? 'success' : 'warning'}
                        label="Marks awarded"
                        showValue
                        valueFormatter={(value) => `${value}%`}
                      />
                      <p className="mt-3 text-[12.5px] leading-relaxed text-ink-faint">
                        Scored by the server. The review below is worked out from
                        the answer key that came with the questions, so it always
                        agrees with the total above.
                      </p>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ) : null}
          </AnimatePresence>

          {/* ----------------------------- questions --------------------------- */}
          <motion.ol
            variants={staggerContainer}
            initial="initial"
            animate="animate"
            className="space-y-4"
          >
            {quiz.questions.map((question, questionIndex) => {
              // Typed explicitly: a Record<number, number> lookup is `number` to
              // TypeScript, but a missing answer really is undefined at runtime.
              const selected: number | undefined = answers[questionIndex];
              const isCorrectlyAnswered = selected === question.correct_index;

              return (
                <motion.li key={questionIndex} variants={staggerItem}>
                  <Card padding="md">
                    <div className="flex items-start gap-4">
                      <span
                        className={cn(
                          'grid h-8 w-8 shrink-0 place-items-center rounded-xl text-[13px] font-semibold',
                          reveal && isStudent
                            ? isCorrectlyAnswered
                              ? 'bg-success-500/[0.12] text-success-500'
                              : 'bg-danger-500/[0.1] text-danger-500'
                            : 'bg-brand-500/[0.1] text-brand-600 dark:text-brand-300',
                        )}
                      >
                        {questionIndex + 1}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="text-[14.5px] font-medium leading-relaxed text-ink">
                          {question.question}
                        </p>

                        <div className="mt-3 space-y-2">
                          {question.options.map((option, optionIndex) => {
                            const isSelected = selected === optionIndex;
                            const isCorrect = question.correct_index === optionIndex;
                            const showAsCorrect = reveal && isCorrect;
                            const showAsWrong = reveal && isSelected && !isCorrect;

                            return (
                              <button
                                key={optionIndex}
                                type="button"
                                disabled={isSubmitted || !isStudent}
                                onClick={() => select(questionIndex, optionIndex)}
                                aria-pressed={isSelected}
                                className={cn(
                                  'flex w-full items-start gap-3 rounded-xl border px-3.5 py-2.5 text-left text-[13.5px] transition-colors',
                                  showAsCorrect
                                    ? 'border-success-500/50 bg-success-500/[0.08] text-ink'
                                    : showAsWrong
                                      ? 'border-danger-500/50 bg-danger-500/[0.06] text-ink'
                                      : isSelected
                                        ? 'border-brand-400/60 bg-brand-500/[0.08] text-ink'
                                        : 'border-line bg-elevated/40 text-ink-muted',
                                  !isSubmitted && isStudent
                                    ? 'hover:border-brand-400/50 hover:text-ink'
                                    : 'cursor-default',
                                )}
                              >
                                <span
                                  className={cn(
                                    'grid h-6 w-6 shrink-0 place-items-center rounded-lg text-[11.5px] font-semibold',
                                    showAsCorrect
                                      ? 'bg-success-500 text-white'
                                      : showAsWrong
                                        ? 'bg-danger-500 text-white'
                                        : isSelected
                                          ? 'bg-brand-500 text-white'
                                          : 'bg-ink/[0.06] text-ink-faint dark:bg-white/[0.08]',
                                  )}
                                >
                                  {showAsCorrect ? (
                                    <Check className="h-3.5 w-3.5" aria-hidden />
                                  ) : showAsWrong ? (
                                    <X className="h-3.5 w-3.5" aria-hidden />
                                  ) : (
                                    LETTERS[optionIndex] ?? optionIndex + 1
                                  )}
                                </span>
                                <span className="min-w-0 flex-1 leading-relaxed">
                                  {option}
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        {reveal && question.explanation ? (
                          <div className="mt-3 flex items-start gap-2.5 rounded-xl border border-line bg-elevated/50 px-3.5 py-3">
                            <Lightbulb
                              className="mt-0.5 h-4 w-4 shrink-0 text-accent-500"
                              aria-hidden
                            />
                            <p className="text-[13px] leading-relaxed text-ink-muted">
                              {question.explanation}
                            </p>
                          </div>
                        ) : null}

                        {reveal && isStudent && selected === undefined ? (
                          <p className="mt-2 text-[12.5px] font-medium text-warning-600 dark:text-warning-400">
                            You left this one unanswered.
                          </p>
                        ) : null}
                      </div>
                    </div>
                  </Card>
                </motion.li>
              );
            })}
          </motion.ol>

          {/* --------------------------- sticky submit -------------------------- */}
          {isStudent && !isSubmitted ? (
            <div className="sticky bottom-4 z-10 lg:bottom-6">
              <Card variant="glass" padding="md" className="shadow-lg">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <ProgressBar
                      value={answeredCount}
                      max={total || 1}
                      tone="brand"
                      size="sm"
                      label={`${answeredCount} of ${total} answered`}
                    />
                  </div>
                  <Button
                    onClick={handleSubmit}
                    isLoading={submit.isPending}
                    loadingText="Scoring…"
                    disabled={answeredCount === 0}
                    leftIcon={<Send className="h-4 w-4" aria-hidden />}
                  >
                    Submit answers
                  </Button>
                </div>
              </Card>
            </div>
          ) : null}

          {isSubmitted ? (
            <div className="flex flex-col gap-3 sm:flex-row">
              <Button
                variant="secondary"
                leftIcon={<RotateCcw className="h-4 w-4" aria-hidden />}
                onClick={restart}
              >
                Try again
              </Button>
              <Button
                variant="ghost"
                leftIcon={<CircleCheck className="h-4 w-4" aria-hidden />}
                onClick={() => navigate(paths.quizzes)}
              >
                Back to quizzes
              </Button>
            </div>
          ) : null}
        </>
      ) : null}

      {/* -------------------------- confirm dialog -------------------------- */}
      <Modal
        isOpen={isConfirmOpen}
        onClose={() => setIsConfirmOpen(false)}
        size="sm"
        title="Submit with unanswered questions?"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={() => setIsConfirmOpen(false)}>
              Keep answering
            </Button>
            <Button
              onClick={() => {
                setIsConfirmOpen(false);
                submit.mutate(answers);
              }}
              isLoading={submit.isPending}
            >
              Submit anyway
            </Button>
          </div>
        }
      >
        <p className="t-body text-ink-muted">
          {total - answeredCount} of {total} questions have no answer. Unanswered
          questions score zero.
        </p>
      </Modal>
    </div>
  );
}
