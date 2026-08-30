import { motion } from 'framer-motion';
import {
  ClipboardList,
  FileQuestion,
  Info,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { staggerContainer, staggerItem } from '@/animations/variants';
import { AssignmentGenerateDialog } from '@/components/assignments/AssignmentGenerateDialog';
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
import { useAssignments } from '@/hooks/useAssignments';
import { useDebouncedValue } from '@/hooks/useDebouncedValue';
import { paths } from '@/routes/paths';
import type { AssignmentQuestionType } from '@/types/api';
import { formatDate } from '@/utils/format';
import { difficultyLabel, difficultyTone } from '@/utils/labels';

export function AssignmentsPage() {
  const { isStaff } = useAuth();
  const navigate = useNavigate();

  const [subject, setSubject] = useState('');
  const debouncedSubject = useDebouncedValue(subject, 350);
  const [isGenerateOpen, setIsGenerateOpen] = useState(false);
  const [questionTypes, setQuestionTypes] = useState<AssignmentQuestionType[]>([
    'short_answer',
    'long_answer',
  ]);

  const assignmentsQuery = useAssignments(debouncedSubject);
  const assignments = assignmentsQuery.data ?? [];
  const isFiltering = subject.trim().length > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Coursework"
        title="Assignments"
        description="Question papers written from material already in the knowledge base — no outside content."
        icon={<ClipboardList className="h-5 w-5" aria-hidden />}
        meta={
          assignmentsQuery.data ? (
            <div className="flex items-center gap-2">
              <Badge tone="neutral">
                {assignments.length} {assignments.length === 1 ? 'paper' : 'papers'}
              </Badge>
              {assignmentsQuery.isFetching ? <Spinner size="sm" /> : null}
            </div>
          ) : null
        }
        actions={
          isStaff ? (
            <Button
              leftIcon={<Sparkles className="h-4 w-4" aria-hidden />}
              onClick={() => setIsGenerateOpen(true)}
            >
              Generate paper
            </Button>
          ) : null
        }
      />

      {/*
        Scope note: the assignment router is generate + get + list only. There is
        no submission, deadline, grading or per-student status anywhere in the
        backend, so this module deliberately stops at the question paper.
      */}
      <div className="flex items-start gap-3 rounded-2xl border border-line bg-elevated/50 px-4 py-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
        <p className="text-[12.5px] leading-relaxed text-ink-muted">
          These are <span className="font-medium text-ink">question papers</span>.
          The API has no endpoints for submissions, deadlines, grading or
          per-student progress, so nothing here pretends to track them — practise
          the questions and check your answers with the assistant.
        </p>
      </div>

      {/* ------------------------------- filter ------------------------------- */}
      <div className="max-w-sm">
        <Input
          value={subject}
          onChange={(event) => setSubject(event.target.value)}
          placeholder="Filter by subject…"
          aria-label="Filter assignments by subject"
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

      {/* -------------------------------- list -------------------------------- */}
      {assignmentsQuery.isPending ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((index) => (
            <SkeletonCard key={index} />
          ))}
        </div>
      ) : assignmentsQuery.isError ? (
        <ErrorState
          error={assignmentsQuery.error}
          title="Couldn't load question papers"
          onRetry={() => void assignmentsQuery.refetch()}
          isRetrying={assignmentsQuery.isFetching}
        />
      ) : assignments.length === 0 ? (
        <EmptyState
          icon={<FileQuestion className="h-6 w-6" aria-hidden />}
          title={isFiltering ? `Nothing for “${subject.trim()}”` : 'No question papers yet'}
          description={
            isFiltering
              ? 'The subject has to match the one used when the paper was generated. Try a shorter phrase.'
              : isStaff
                ? 'Generate one from indexed material — pick a subject, difficulty and question mix.'
                : 'Your faculty have not generated any papers yet. They will appear here automatically.'
          }
          action={
            isFiltering ? (
              <Button variant="secondary" size="sm" onClick={() => setSubject('')}>
                Clear filter
              </Button>
            ) : isStaff ? (
              <Button size="sm" onClick={() => setIsGenerateOpen(true)}>
                Generate a paper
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
          {assignments.map((assignment) => (
            <motion.li key={assignment.id} variants={staggerItem}>
              <Link to={paths.assignmentDetail(assignment.id)} className="block h-full">
                <Card interactive padding="md" className="flex h-full flex-col">
                  <div className="mb-3 flex items-start justify-between gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-success-500/[0.1] text-success-500">
                      <ClipboardList className="h-4 w-4" aria-hidden />
                    </span>
                    <Badge tone={difficultyTone(assignment.difficulty)}>
                      {difficultyLabel(assignment.difficulty)}
                    </Badge>
                  </div>

                  <h3 className="text-[15px] font-semibold leading-snug text-ink">
                    {assignment.title}
                  </h3>

                  <p className="mt-1 text-[12.5px] text-ink-faint">
                    {assignment.subject}
                    {assignment.topic ? ` · ${assignment.topic}` : ''}
                  </p>

                  <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-4 text-[12px] text-ink-faint">
                    <span>{assignment.questions.length} questions</span>
                    <span aria-hidden>·</span>
                    <span>{assignment.total_marks} marks</span>
                    <span aria-hidden>·</span>
                    <span>{formatDate(assignment.created_at)}</span>
                  </div>
                </Card>
              </Link>
            </motion.li>
          ))}
        </motion.ul>
      )}

      {isStaff ? (
        <AssignmentGenerateDialog
          isOpen={isGenerateOpen}
          onClose={() => setIsGenerateOpen(false)}
          questionTypes={questionTypes}
          onQuestionTypesChange={setQuestionTypes}
          onGenerated={(assignment) => navigate(paths.assignmentDetail(assignment.id))}
        />
      ) : null}
    </div>
  );
}
