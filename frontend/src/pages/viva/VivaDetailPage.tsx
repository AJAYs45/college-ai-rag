import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  Copy,
  Eye,
  EyeOff,
  FlaskConical,
  Info,
  Mic,
  TriangleAlert,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { staggerContainer, staggerItem } from '@/animations/variants';
import { MarkdownContent } from '@/components/chat/MarkdownContent';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { PageHeader } from '@/components/ui/PageHeader';
import { Skeleton, SkeletonText } from '@/components/ui/Skeleton';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { useVivaSet } from '@/hooks/useViva';
import { paths } from '@/routes/paths';
import type { VivaSetOut } from '@/types/api';
import { cn } from '@/utils/cn';
import { formatDateTime } from '@/utils/format';

/** Plain-text version of the set, for revising away from the screen. */
function toPlainText(set: VivaSetOut): string {
  const header = [
    `Viva: ${set.experiment}`,
    `Subject: ${set.subject}`,
    set.lab ? `Lab: ${set.lab}` : null,
    `Department: ${set.department}`,
  ]
    .filter(Boolean)
    .join('\n');

  const body = set.questions
    .map((question, index) => {
      const lines = [`${index + 1}. ${question.question}`, `Answer: ${question.answer}`];
      if (question.common_mistake) lines.push(`Common mistake: ${question.common_mistake}`);
      return lines.join('\n');
    })
    .join('\n\n');

  return `${header}\n\n${body}\n`;
}

export function VivaDetailPage() {
  const { vivaSetId } = useParams<{ vivaSetId: string }>();
  const { copy, isCopied } = useCopyToClipboard();

  const vivaQuery = useVivaSet(vivaSetId);
  const set = vivaQuery.data;

  /* Answers stay hidden by default — the point is to attempt them first. */
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [isAllRevealed, setIsAllRevealed] = useState(false);

  const toggleOne = (index: number) =>
    setRevealed((current) => ({ ...current, [index]: !current[index] }));

  const toggleAll = () => {
    const next = !isAllRevealed;
    setIsAllRevealed(next);
    setRevealed(
      next
        ? Object.fromEntries((set?.questions ?? []).map((_, index) => [index, true]))
        : {},
    );
  };

  return (
    <div className="space-y-6">
      <Link
        to={paths.viva}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        Viva preparation
      </Link>

      {vivaQuery.isPending ? (
        <div className="space-y-6">
          <div className="space-y-3">
            <Skeleton className="h-4 w-20" />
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
      ) : vivaQuery.isError ? (
        <ErrorState
          error={vivaQuery.error}
          title="Couldn't load this question set"
          description="Sets are fetched by id. If this link came from another device or the set was never created, there is nothing to show."
          onRetry={() => void vivaQuery.refetch()}
          isRetrying={vivaQuery.isFetching}
        />
      ) : set ? (
        <>
          <PageHeader
            eyebrow="Viva"
            title={set.experiment}
            icon={<Mic className="h-5 w-5" aria-hidden />}
            meta={
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={set.grounded ? 'success' : 'warning'} dot>
                  {set.grounded ? 'Grounded in your material' : 'General knowledge'}
                </Badge>
                <Badge tone="neutral">{set.subject}</Badge>
                {set.lab ? <Badge tone="neutral">{set.lab}</Badge> : null}
                <Badge>{set.department}</Badge>
                <span className="text-[12px] text-ink-faint">
                  {set.questions.length} questions · generated{' '}
                  {formatDateTime(set.created_at)}
                </span>
              </div>
            }
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={
                    isAllRevealed ? (
                      <EyeOff className="h-4 w-4" aria-hidden />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden />
                    )
                  }
                  onClick={toggleAll}
                >
                  {isAllRevealed ? 'Hide all answers' : 'Reveal all answers'}
                </Button>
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
                  onClick={() => void copy(toPlainText(set))}
                >
                  {isCopied ? 'Copied' : 'Copy set'}
                </Button>
              </div>
            }
          />

          {/* Grounding is reported by the API — surface it rather than hide it. */}
          {!set.grounded ? (
            <div className="flex items-start gap-3 rounded-2xl border border-warning-500/30 bg-warning-500/[0.06] px-4 py-3">
              <TriangleAlert
                className="mt-0.5 h-4 w-4 shrink-0 text-warning-600 dark:text-warning-400"
                aria-hidden
              />
              <p className="text-[12.5px] leading-relaxed text-ink-muted">
                No indexed lab manual matched this experiment, so these questions
                came from general knowledge rather than your course material.
                Upload the manual under{' '}
                <Link
                  to={paths.documents}
                  className="font-medium text-ink underline-offset-2 hover:underline"
                >
                  Knowledge base
                </Link>{' '}
                and generate again for a set tied to your syllabus.
              </p>
            </div>
          ) : (
            <div className="flex items-start gap-3 rounded-2xl border border-line bg-elevated/50 px-4 py-3">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
              <p className="text-[12.5px] leading-relaxed text-ink-muted">
                Attempt each question out loud first, then reveal the model answer
                to compare. Nothing you say is sent anywhere — the API has no
                evaluation endpoint.
              </p>
            </div>
          )}

          <motion.ol
            variants={staggerContainer}
            initial="initial"
            animate="animate"
            className="space-y-4"
          >
            {set.questions.map((question, index) => {
              const isOpen = Boolean(revealed[index]);

              return (
                <motion.li key={`${index}-${question.question.slice(0, 24)}`} variants={staggerItem}>
                  <Card padding="md">
                    <div className="flex items-start gap-4">
                      <span
                        className={cn(
                          'grid h-8 w-8 shrink-0 place-items-center rounded-xl text-[13px] font-semibold transition-colors',
                          isOpen
                            ? 'bg-brand-500 text-white'
                            : 'bg-brand-500/[0.1] text-brand-600 dark:text-brand-300',
                        )}
                      >
                        {index + 1}
                      </span>

                      <div className="min-w-0 flex-1">
                        <p className="text-[14.5px] font-medium leading-relaxed text-ink">
                          {question.question}
                        </p>

                        {isOpen ? (
                          <div className="mt-3 space-y-3">
                            <div className="rounded-xl border border-line bg-elevated/50 px-4 py-3">
                              <p className="t-label mb-1.5 text-ink-faint">
                                Model answer
                              </p>
                              <MarkdownContent
                                content={question.answer}
                                className="text-ink-muted"
                              />
                            </div>

                            {question.common_mistake ? (
                              <div className="flex items-start gap-2.5 rounded-xl border border-warning-500/30 bg-warning-500/[0.06] px-4 py-3">
                                <TriangleAlert
                                  className="mt-0.5 h-4 w-4 shrink-0 text-warning-600 dark:text-warning-400"
                                  aria-hidden
                                />
                                <div className="min-w-0">
                                  <p className="t-label mb-0.5 text-warning-600 dark:text-warning-400">
                                    Where students slip up
                                  </p>
                                  <p className="text-[13px] leading-relaxed text-ink-muted">
                                    {question.common_mistake}
                                  </p>
                                </div>
                              </div>
                            ) : null}
                          </div>
                        ) : null}

                        <Button
                          variant="ghost"
                          size="sm"
                          className="mt-2"
                          leftIcon={
                            isOpen ? (
                              <EyeOff className="h-4 w-4" aria-hidden />
                            ) : (
                              <Eye className="h-4 w-4" aria-hidden />
                            )
                          }
                          onClick={() => toggleOne(index)}
                        >
                          {isOpen ? 'Hide answer' : 'Reveal answer'}
                        </Button>
                      </div>
                    </div>
                  </Card>
                </motion.li>
              );
            })}
          </motion.ol>

          <div className="flex flex-wrap items-center gap-3">
            <Link to={paths.viva}>
              <Button
                variant="secondary"
                leftIcon={<FlaskConical className="h-4 w-4" aria-hidden />}
              >
                Generate another set
              </Button>
            </Link>
          </div>
        </>
      ) : null}
    </div>
  );
}
