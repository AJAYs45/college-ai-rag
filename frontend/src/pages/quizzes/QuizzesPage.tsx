import { motion } from 'framer-motion';
import {
  BookOpen,
  BrainCircuit,
  Info,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { staggerContainer, staggerItem } from '@/animations/variants';
import { QuizGenerateDialog } from '@/components/quizzes/QuizGenerateDialog';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { PageHeader } from '@/components/ui/PageHeader';
import { SkeletonCard } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { useAuth } from '@/context/AuthContext';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { useQuizzes } from '@/hooks/useQuizzes';
import { paths } from '@/routes/paths';
import { formatDate } from '@/utils/format';
import { difficultyLabel, difficultyTone } from '@/utils/labels';

export function QuizzesPage() {
  const { isStaff, isStudent } = useAuth();
  const navigate = useNavigate();

  const [subject, setSubject] = useState('');
  const debouncedSubject = useDebouncedValue(subject, 350);
  const [isGenerateOpen, setIsGenerateOpen] = useState(false);

  const quizzesQuery = useQuizzes(debouncedSubject);
  const quizzes = quizzesQuery.data ?? [];
  const isFiltering = subject.trim().length > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Practice"
        title="Quizzes"
        description="Multiple-choice sets generated from your course material, scored by the server the moment you submit."
        icon={<BookOpen className="h-5 w-5" aria-hidden />}
        meta={
          quizzesQuery.data ? (
            <div className="flex items-center gap-2">
              <Badge tone="neutral">
                {quizzes.length} {quizzes.length === 1 ? 'quiz' : 'quizzes'}
              </Badge>
              {quizzesQuery.isFetching ? <Spinner size="sm" /> : null}
            </div>
          ) : null
        }
        actions={
          isStaff ? (
            <Button
              leftIcon={<Sparkles className="h-4 w-4" aria-hidden />}
              onClick={() => setIsGenerateOpen(true)}
            >
              Generate quiz
            </Button>
          ) : null
        }
      />

      {/*
        Scope note: POST /quiz/{id}/attempt is student-only and there is no
        endpoint to list past attempts, so scores cannot be shown historically.
      */}
      <div className="flex items-start gap-3 rounded-2xl border border-line bg-elevated/50 px-4 py-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
        <p className="text-[12.5px] leading-relaxed text-ink-muted">
          {isStudent
            ? 'Attempts are stored on the server, but the API has no endpoint to read them back — your score is shown right after you submit, so note it down if you want to keep it.'
            : 'Only students can attempt a quiz; staff see the answer key and explanations instead. There is no endpoint that lists student attempts, so per-student results are not available here.'}
        </p>
      </div>

      <div className="max-w-sm">
        <Input
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
          placeholder="Filter by subject…"
          aria-label="Filter quizzes by subject"
          leftIcon={<Search className="h-4 w-4" aria-hidden />}
          rightSlot={
            isFiltering ? (
              <button
                type="button"
                onClick={() => setSubject('')}
                aria-label="Clear subject filter"
                className="grid h-6 w-6 place-items-center rounded-md text-ink-faint transition-colors hover:bg-ink/[0.06] hover:text-ink dark:hover:bg-white/[0.06]"
              >
                <X className="h-3.5 w-3.5" aria-hidden />
              </button>
            ) : null
          }
        />
      </div>

      {quizzesQuery.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <SkeletonCard key={index} />
          ))}
        </div>
      ) : quizzesQuery.isError ? (
        <ErrorState
          error={quizzesQuery.error}
          title="Couldn't load quizzes"
          onRetry={() => void quizzesQuery.refetch()}
          isRetrying={quizzesQuery.isFetching}
        />
      ) : quizzes.length === 0 ? (
        <EmptyState
          icon={<BrainCircuit className="h-6 w-6" aria-hidden />}
          title={isFiltering ? `Nothing for “${subject.trim()}”` : 'No quizzes yet'}
          description={
            isFiltering
              ? 'The subject has to match the one used when the quiz was generated. Try a shorter phrase.'
              : isStaff
                ? 'Generate one from indexed material — pick a subject, difficulty and question count.'
                : 'Your faculty have not published any quizzes yet. They will appear here automatically.'
          }
          action={
            isFiltering ? (
              <Button variant="secondary" size="sm" onClick={() => setSubject('')}>
                Clear filter
              </Button>
            ) : isStaff ? (
              <Button size="sm" onClick={() => setIsGenerateOpen(true)}>
                Generate a quiz
              </Button>
            ) : (
              <Link to={paths.assistant}>
                <Button variant="secondary" size="sm">
                  Ask the assistant
                </Button>
              </Link>
            )
          }
          size="page"
        />
      ) : (
        <motion.ul
          variants={staggerContainer}
          initial="initial"
          animate="animate"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3"
        >
          {quizzes.map((quiz) => (
            <motion.li key={quiz.id} variants={staggerItem}>
              <Link to={paths.quizDetail(quiz.id)} className="block h-full">
                <Card interactive padding="md" className="flex h-full flex-col">
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-500/[0.1] text-accent-500">
                      <BrainCircuit className="h-4 w-4" aria-hidden />
                    </span>
                    <Badge tone={difficultyTone(quiz.difficulty)}>
                      {difficultyLabel(quiz.difficulty)}
                    </Badge>
                  </div>

                  <h3 className="text-[15px] font-semibold leading-snug text-ink">
                    {quiz.title}
                  </h3>
                  <p className="mt-1 text-[12.5px] text-ink-faint">
                    {quiz.subject}
                    {quiz.topic ? ` · ${quiz.topic}` : ''}
                  </p>

                  <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 text-[12px] text-ink-faint">
                    <span>{quiz.questions.length} questions</span>
                    <span aria-hidden>·</span>
                    <span>{quiz.total_marks} marks</span>
                    <span aria-hidden>·</span>
                    <span>{formatDate(quiz.created_at)}</span>
                  </div>

                  <p className="mt-3 text-[12.5px] font-medium text-brand-600 dark:text-brand-300">
                    {isStudent ? 'Start attempt →' : 'View answer key →'}
                  </p>
                </Card>
              </Link>
            </motion.li>
          ))}
        </motion.ul>
      )}

      {isStaff ? (
        <QuizGenerateDialog
          isOpen={isGenerateOpen}
          onClose={() => setIsGenerateOpen(false)}
          onGenerated={(quiz) => navigate(paths.quizDetail(quiz.id))}
        />
      ) : null}
    </div>
  );
}
