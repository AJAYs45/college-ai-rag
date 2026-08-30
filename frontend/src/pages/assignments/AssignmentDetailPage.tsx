import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  ClipboardList,
  Copy,
  Info,
  Printer,
  Sparkles,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';

import { staggerContainer, staggerItem } from '@/animations/variants';
import { MarkdownContent } from '@/components/chat/MarkdownContent';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { PageHeader } from '@/components/ui/PageHeader';
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton';
import { useAssignment } from '@/hooks/useAssignments';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { paths } from '@/routes/paths';
import type { AssignmentOut } from '@/types/api';
import { formatDateTime } from '@/utils/format';
import {
  assignmentQuestionTypeLabel,
  difficultyLabel,
  difficultyTone,
} from '@/utils/labels';

/** Plain-text version of the paper, for pasting into a doc or an email. */
function toPlainText(assignment: AssignmentOut): string {
  const header = [
    assignment.title,
    `Subject: ${assignment.subject}`,
    assignment.topic ? `Topic: ${assignment.topic}` : null,
    `Difficulty: ${difficultyLabel(assignment.difficulty)}`,
    `Total marks: ${assignment.total_marks}`,
  ]
    .filter(Boolean)
    .join('\n');

  const body = assignment.questions
    .map(
      (question, index) =>
        `${index + 1}. [${assignmentQuestionTypeLabel(question.type)} · ${question.marks} marks]\n${question.question}`,
    )
    .join('\n\n');

  return `${header}\n\n${body}\n`;
}

export function AssignmentDetailPage() {
  const { assignmentId } = useParams<{ assignmentId: string }>();
  const navigate = useNavigate();
  const { copy, isCopied } = useCopyToClipboard();

  const assignmentQuery = useAssignment(assignmentId);
  const assignment = assignmentQuery.data;

  return (
    <div className="space-y-6">
      <Link
        to={paths.assignments}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All question papers
      </Link>

      {assignmentQuery.isPending ? (
        <div className="space-y-6">
          <div className="space-y-3">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-8 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
          <Card padding="lg">
            <SkeletonText lines={3} />
          </Card>
          <Card padding="lg">
            <SkeletonText lines={3} />
          </Card>
        </div>
      ) : assignmentQuery.isError ? (
        <ErrorState
          error={assignmentQuery.error}
          title="Couldn't load this question paper"
          onRetry={() => void assignmentQuery.refetch()}
          isRetrying={assignmentQuery.isFetching}
        />
      ) : assignment ? (
        <>
          <PageHeader
            eyebrow="Question paper"
            title={assignment.title}
            icon={<ClipboardList className="h-5 w-5" aria-hidden />}
            meta={
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={difficultyTone(assignment.difficulty)}>
                  {difficultyLabel(assignment.difficulty)}
                </Badge>
                <Badge tone="neutral">{assignment.subject}</Badge>
                {assignment.topic ? <Badge tone="neutral">{assignment.topic}</Badge> : null}
                {assignment.department ? <Badge>{assignment.department}</Badge> : null}
                <span className="text-[12px] text-ink-faint">
                  {assignment.questions.length} questions ·{' '}
                  {assignment.total_marks} marks · generated{' '}
                  {formatDateTime(assignment.created_at)}
                </span>
              </div>
            }
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={
                    isCopied ? (
                      <Check className="h-4 w-4 text-success-500" aria-hidden />
                    ) : (
                      <Copy className="h-4 w-4" aria-hidden />
                    )
                  }
                  onClick={() => void copy(toPlainText(assignment))}
                >
                  {isCopied ? 'Copied' : 'Copy paper'}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Printer className="h-4 w-4" aria-hidden />}
                  onClick={() => window.print()}
                >
                  Print
                </Button>
              </div>
            }
          />

          {/* No submission endpoint exists — say so once, near the questions. */}
          <div className="flex items-start gap-3 rounded-2xl border border-line bg-elevated/50 px-4 py-3">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
            <p className="text-[12.5px] leading-relaxed text-ink-muted">
              There is no submission or grading endpoint on this API, so answers
              can't be handed in here. Work through the questions and use{' '}
              <span className="font-medium text-ink">Ask</span> to have the
              assistant walk you through one using your course material.
            </p>
          </div>

          <motion.ol
            variants={staggerContainer}
            initial="initial"
            animate="animate"
            className="space-y-4"
          >
            {assignment.questions.map((question, index) => (
              <motion.li key={`${index}-${question.question.slice(0, 24)}`} variants={staggerItem}>
                <Card padding="md">
                  <div className="flex items-start gap-4">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-brand-500/[0.1] text-[13px] font-semibold text-brand-600 dark:text-brand-300">
                      {index + 1}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="mb-2 flex flex-wrap items-center gap-2">
                        <Badge tone="brand">
                          {assignmentQuestionTypeLabel(question.type)}
                        </Badge>
                        <Badge tone="neutral">{question.marks} marks</Badge>
                      </div>

                      <MarkdownContent
                        content={question.question}
                        className="text-ink"
                      />

                      <Button
                        variant="ghost"
                        size="sm"
                        className="mt-2"
                        leftIcon={<Sparkles className="h-4 w-4" aria-hidden />}
                        onClick={() =>
                          navigate(paths.assistant, {
                            state: {
                              prefill: `Help me answer this ${assignment.subject} question, using the course material:\n\n${question.question}`,
                            },
                          })
                        }
                      >
                        Ask the assistant
                      </Button>
                    </div>
                  </div>
                </Card>
              </motion.li>
            ))}
          </motion.ol>
        </>
      ) : null}
    </div>
  );
}
