import { motion } from 'framer-motion';
import {
  ArrowLeft,
  Check,
  Copy,
  Info,
  Lock,
  NotebookPen,
  Sparkles,
  Video,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import { slideUp } from '@/animations/variants';
import { MarkdownContent } from '@/components/chat/MarkdownContent';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { PageHeader } from '@/components/ui/PageHeader';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Spinner } from '@/components/ui/Spinner';
import { Tabs } from '@/components/ui/Tabs';
import { useAuth } from '@/context/AuthContext';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { useGenerateNotes, useLecture } from '@/hooks/useLectures';
import { paths } from '@/routes/paths';
import type { LanguageHint, NotesStyle } from '@/types/api';
import { formatDateTime, humanize } from '@/utils/format';
import {
  LANGUAGE_LABEL,
  NOTES_STYLE_LABEL,
  ingestStatusLabel,
  ingestStatusTone,
} from '@/utils/labels';

const STYLE_TABS: { value: NotesStyle; label: string }[] = (
  Object.keys(NOTES_STYLE_LABEL) as NotesStyle[]
).map((value) => ({ value, label: NOTES_STYLE_LABEL[value] }));

/* 'auto' is a transcription hint, not an output language — offering it here
   would make the prompt ask for notes "in auto". */
const NOTE_LANGUAGES = (['en', 'hi', 'mr'] as const).map((value) => ({
  value,
  label: LANGUAGE_LABEL[value],
}));

const STYLE_BLURB: Record<NotesStyle, string> = {
  short: '5–8 bullet points covering only the key ideas.',
  detailed: 'Full coverage with a heading per topic.',
  exam: 'Definitions, formulas and likely exam points, numbered.',
  easy: 'Plain language with everyday analogies.',
};

/** The response echoes `style` back as a plain string, so guard the lookup. */
function styleLabel(value: string): string {
  return value in NOTES_STYLE_LABEL
    ? NOTES_STYLE_LABEL[value as NotesStyle]
    : humanize(value);
}

export function LectureDetailPage() {
  const { lectureId } = useParams<{ lectureId: string }>();
  const { isStaff } = useAuth();
  const { copy, isCopied } = useCopyToClipboard();

  const [style, setStyle] = useState<NotesStyle>('short');
  const [language, setLanguage] = useState<string>('en');

  /*
   * GET /lectures/{id} is teacher/admin only, so students never fire it — they
   * would get a 403. Notes generation, however, is open to any signed-in role.
   */
  const lectureQuery = useLecture(lectureId, isStaff);
  const notes = useGenerateNotes(lectureId);

  const lecture = lectureQuery.data;

  return (
    <div className="space-y-6">
      <Link
        to={paths.lectures}
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-muted transition-colors hover:text-ink"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden />
        All lectures
      </Link>

      {isStaff && lectureQuery.isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-2/3" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      ) : isStaff && lectureQuery.isError ? (
        <ErrorState
          error={lectureQuery.error}
          title="Couldn't load this lecture"
          onRetry={() => void lectureQuery.refetch()}
          isRetrying={lectureQuery.isFetching}
        />
      ) : (
        <PageHeader
          eyebrow="Lecture"
          title={lecture?.title ?? 'Lecture notes'}
          description={
            lecture
              ? 'Generate notes from the stored transcript in whichever style suits you.'
              : 'Generate notes from this lecture’s stored transcript.'
          }
          icon={<Video className="h-5 w-5" aria-hidden />}
          meta={
            <div className="flex flex-wrap items-center gap-2">
              {lecture ? (
                <>
                  <Badge tone={ingestStatusTone(lecture.status)} dot>
                    {ingestStatusLabel(lecture.status)}
                  </Badge>
                  {lecture.subject ? <Badge>{lecture.subject}</Badge> : null}
                  {lecture.department ? <Badge>{lecture.department}</Badge> : null}
                  <span className="text-[12px] text-ink-faint">
                    Uploaded {formatDateTime(lecture.created_at)}
                  </span>
                </>
              ) : null}
            </div>
          }
        />
      )}

      {/* Students can generate notes but cannot read the lecture record itself. */}
      {!isStaff ? (
        <div className="flex items-start gap-3 rounded-2xl border border-line bg-elevated/50 px-4 py-3">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
          <p className="text-[12.5px] leading-relaxed text-ink-muted">
            The lecture record (title, subject, processing status) is faculty-only
            on this API, so it isn't shown here. Notes generation below works for
            your account — or ask the assistant, which can quote the transcript
            directly.
          </p>
        </div>
      ) : null}

      {/* ---------------------------- notes builder --------------------------- */}
      <Card padding="md">
        <CardHeader
          icon={<NotebookPen className="h-5 w-5" aria-hidden />}
          title="Class notes generator"
          description="The model is instructed to use the transcript only — nothing outside it"
        />

        <div className="space-y-4">
          <div className="overflow-x-auto no-scrollbar">
            <Tabs<NotesStyle>
              layoutId="notes-style"
              value={style}
              onChange={setStyle}
              items={STYLE_TABS}
            />
          </div>

          <p className="text-[12.5px] text-ink-faint">{STYLE_BLURB[style]}</p>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="sm:max-w-[220px] sm:flex-1">
              <Select
                label="Notes language"
                options={NOTE_LANGUAGES}
                value={language}
                onChange={(event) => setLanguage(event.target.value)}
              />
            </div>
            <Button
              onClick={() => notes.mutate({ style, language })}
              isLoading={notes.isPending}
              loadingText="Writing notes…"
              leftIcon={<Sparkles className="h-4 w-4" aria-hidden />}
            >
              {notes.data ? 'Regenerate' : 'Generate notes'}
            </Button>
          </div>
        </div>
      </Card>

      {/* ------------------------------- output ------------------------------- */}
      {notes.isPending ? (
        <Card padding="lg">
          <div className="flex items-center gap-3">
            <Spinner size="sm" />
            <p className="t-body text-ink-muted">
              Summarising the transcript — this usually takes a few seconds.
            </p>
          </div>
          <div className="mt-5 space-y-2.5">
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-11/12" />
            <Skeleton className="h-3.5 w-4/5" />
            <Skeleton className="h-3.5 w-full" />
            <Skeleton className="h-3.5 w-3/5" />
          </div>
        </Card>
      ) : notes.isError ? (
        <ErrorState
          error={notes.error}
          title="Couldn't generate notes"
          onRetry={() => notes.mutate({ style, language })}
          isRetrying={notes.isPending}
        />
      ) : notes.data ? (
        <motion.div variants={slideUp} initial="initial" animate="animate">
          <Card variant="ai" padding="lg">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Badge tone="brand" icon={<NotebookPen className="h-3 w-3" aria-hidden />}>
                  {styleLabel(notes.data.style)}
                </Badge>
                <Badge tone="neutral">{LANGUAGE_LABEL[language as LanguageHint]}</Badge>
              </div>
              <Button
                variant="ghost"
                size="sm"
                leftIcon={
                  isCopied ? (
                    <Check className="h-4 w-4 text-success-500" aria-hidden />
                  ) : (
                    <Copy className="h-4 w-4" aria-hidden />
                  )
                }
                onClick={() => void copy(notes.data.notes)}
              >
                {isCopied ? 'Copied' : 'Copy'}
              </Button>
            </div>

            <MarkdownContent content={notes.data.notes} />

            <div className="mt-6 flex items-start gap-3 rounded-2xl border border-line bg-surface/60 px-4 py-3">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
              <p className="text-[12.5px] leading-relaxed text-ink-muted">
                Notes are generated on demand and not stored by the backend —
                copy anything you want to keep before leaving this page.
              </p>
            </div>
          </Card>
        </motion.div>
      ) : (
        <EmptyState
          icon={<NotebookPen className="h-6 w-6" aria-hidden />}
          title="No notes yet"
          description="Pick a style above and generate notes from this lecture's transcript."
          size="page"
        />
      )}
    </div>
  );
}
