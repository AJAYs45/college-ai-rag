import { motion } from 'framer-motion';
import {
  AudioLines,
  FileText,
  Info,
  Radio,
  Sparkles,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { staggerContainer, staggerItem } from '@/animations/variants';
import { LectureUploadDialog } from '@/components/lectures/LectureUploadDialog';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { PageHeader } from '@/components/ui/PageHeader';
import { SkeletonList } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/AuthContext';
import { useDocuments } from '@/hooks/useDocuments';
import { paths } from '@/routes/paths';
import { formatDateTime, formatRelative } from '@/utils/format';
import { ingestStatusLabel, ingestStatusTone } from '@/utils/labels';
import { lectureIndex } from '@/utils/localIndex';

export function LecturesPage() {
  const { isStaff } = useAuth();
  const navigate = useNavigate();

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  /*
   * There is no GET /lectures list route, so the ids this browser has uploaded
   * are kept locally. Held in state so "forget" re-renders immediately.
   */
  const [localEntries, setLocalEntries] = useState(() => lectureIndex.list());

  /*
   * What *is* server-backed: every transcript is indexed as a document with
   * document_type=lecture_notes, and GET /documents is open to all roles. That
   * makes this list real data rather than a local guess.
   */
  const materialQuery = useDocuments({ document_type: 'lecture_notes' });
  const material = materialQuery.data ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Learning"
        title="Lectures"
        description="Recordings are transcribed by the backend, indexed for the assistant, and can be turned into notes in four styles."
        icon={<Video className="h-5 w-5" aria-hidden />}
        meta={
          materialQuery.data ? (
            <Badge tone="neutral">
              {material.length} lecture {material.length === 1 ? 'file' : 'files'} indexed
            </Badge>
          ) : null
        }
        actions={
          isStaff ? (
            <Button
              leftIcon={<Upload className="h-4 w-4" aria-hidden />}
              onClick={() => setIsUploadOpen(true)}
            >
              Upload recording
            </Button>
          ) : null
        }
      />

      {/*
        Scope note — the lectures router is upload + fetch-by-id + notes only.
        No timetable exists anywhere in the backend, so none is implied here.
      */}
      <div className="flex items-start gap-3 rounded-2xl border border-line bg-elevated/50 px-4 py-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
        <p className="text-[12.5px] leading-relaxed text-ink-muted">
          A lecture here means a <span className="font-medium text-ink">recording</span>,
          not a timetable slot — the API stores no teacher, time or room, and has no
          endpoint that lists lectures. The library below is the real indexed
          material; the panel underneath tracks uploads made from this browser so
          you can reopen them.
        </p>
      </div>

      {/* ------------------- indexed lecture material (real) ------------------ */}
      <Card padding="md">
        <CardHeader
          icon={<FileText className="h-5 w-5" aria-hidden />}
          title="Lecture material in the knowledge base"
          description="Transcripts and lecture notes the assistant can quote from"
          action={
            <Link to={paths.documents}>
              <Button variant="ghost" size="sm">
                Manage
              </Button>
            </Link>
          }
        />

        {materialQuery.isPending ? (
          <SkeletonList rows={4} />
        ) : materialQuery.isError ? (
          <ErrorState
            error={materialQuery.error}
            title="Couldn't load lecture material"
            onRetry={() => void materialQuery.refetch()}
            isRetrying={materialQuery.isFetching}
            size="inline"
          />
        ) : material.length === 0 ? (
          <EmptyState
            icon={<AudioLines className="h-6 w-6" aria-hidden />}
            title="No lecture material yet"
            description={
              isStaff
                ? 'Upload a recording and its transcript will appear here once processing finishes.'
                : 'When your faculty upload recordings, the transcripts will show up here and become answerable in chat.'
            }
            action={
              isStaff ? (
                <Button size="sm" variant="secondary" onClick={() => setIsUploadOpen(true)}>
                  Upload a recording
                </Button>
              ) : (
                <Link to={paths.assistant}>
                  <Button size="sm" variant="secondary">
                    Ask the assistant
                  </Button>
                </Link>
              )
            }
          />
        ) : (
          <motion.ul
            variants={staggerContainer}
            initial="initial"
            animate="animate"
            className="divide-y divide-line"
          >
            {material.map((document) => (
              <motion.li
                key={document.id}
                variants={staggerItem}
                className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center"
              >
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-500/[0.1] text-accent-500">
                  <AudioLines className="h-4 w-4" aria-hidden />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-[14px] font-medium text-ink">
                    {document.title}
                  </p>
                  <p
                    className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-ink-faint"
                    title={formatDateTime(document.created_at)}
                  >
                    <span>{formatRelative(document.created_at)}</span>
                    {document.subject ? (
                      <>
                        <span aria-hidden>·</span>
                        <span>{document.subject}</span>
                      </>
                    ) : null}
                    {document.department ? (
                      <>
                        <span aria-hidden>·</span>
                        <span>{document.department}</span>
                      </>
                    ) : null}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <Badge tone={ingestStatusTone(document.status)} dot>
                    {ingestStatusLabel(document.status)}
                  </Badge>
                  <Button
                    variant="ghost"
                    size="sm"
                    leftIcon={<Sparkles className="h-4 w-4" aria-hidden />}
                    onClick={() =>
                      navigate(paths.assistant, {
                        state: {
                          prefill: `Explain the key points from "${document.title}"`,
                        },
                      })
                    }
                  >
                    Ask
                  </Button>
                </div>
              </motion.li>
            ))}
          </motion.ul>
        )}
      </Card>

      {/* ------------------- locally tracked uploads (staff) ------------------ */}
      {isStaff ? (
        <Card padding="md">
          <CardHeader
            icon={<Radio className="h-5 w-5" aria-hidden />}
            title="Recordings you uploaded here"
            description="Open one to generate notes from its transcript"
          />

          {localEntries.length === 0 ? (
            <EmptyState
              icon={<Upload className="h-6 w-6" aria-hidden />}
              title="Nothing uploaded from this browser"
              description="Uploads are tracked per device because the API has no lecture list endpoint. Sign in elsewhere and this panel starts empty — the indexed transcripts above are unaffected."
              action={
                <Button size="sm" variant="secondary" onClick={() => setIsUploadOpen(true)}>
                  Upload a recording
                </Button>
              }
            />
          ) : (
            <motion.ul
              variants={staggerContainer}
              initial="initial"
              animate="animate"
              className="grid gap-3 sm:grid-cols-2"
            >
              {localEntries.map((entry) => (
                <motion.li key={entry.id} variants={staggerItem} className="relative">
                  <Link
                    to={paths.lectureDetail(entry.id)}
                    className="group flex h-full items-start gap-3 rounded-2xl border border-line bg-elevated/40 p-4 pr-11 transition-colors hover:border-brand-400/50 hover:bg-brand-500/[0.04]"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-500/[0.1] text-brand-500">
                      <Video className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13.5px] font-semibold text-ink">
                        {entry.title}
                      </span>
                      {entry.subtitle ? (
                        <span className="block truncate text-[12px] text-ink-faint">
                          {entry.subtitle}
                        </span>
                      ) : null}
                      <span className="mt-1 block text-[11.5px] text-ink-faint">
                        {formatRelative(entry.createdAt)}
                      </span>
                    </span>
                  </Link>

                  <button
                    type="button"
                    aria-label={`Remove ${entry.title} from this list`}
                    title="Remove from this list (nothing is deleted on the server)"
                    onClick={() => setLocalEntries(lectureIndex.forget(entry.id))}
                    className="absolute right-2.5 top-2.5 grid h-7 w-7 place-items-center rounded-lg text-ink-faint transition-colors hover:bg-ink/[0.06] hover:text-ink dark:hover:bg-white/[0.06]"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden />
                  </button>
                </motion.li>
              ))}
            </motion.ul>
          )}
        </Card>
      ) : null}

      <LectureUploadDialog
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        onUploaded={(lecture) => {
          setLocalEntries(lectureIndex.list());
          navigate(paths.lectureDetail(lecture.id));
        }}
      />
    </div>
  );
}
