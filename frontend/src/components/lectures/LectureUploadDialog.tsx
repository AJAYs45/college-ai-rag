import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'framer-motion';
import { AudioLines, Info, TriangleAlert, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Select } from '@/components/ui/Select';
import { useUploadLecture } from '@/hooks/useLectures';
import type { LanguageHint, LectureOut } from '@/types/api';
import { cn } from '@/utils/cn';
import { formatBytes } from '@/utils/format';
import { LANGUAGE_LABEL, toOptions } from '@/utils/labels';

/*
 * Mirrors ALLOWED_AUDIO_EXTENSIONS in backend/app/services/lecture_service.py —
 * anything else is rejected with a 400 before transcription starts.
 */
const ACCEPT = '.mp3,.wav,.m4a,.mp4,.webm';

/** Whisper's hosted API caps uploads at 25 MB; local faster-whisper does not. */
const WHISPER_API_LIMIT = 25 * 1024 * 1024;
const MAX_BYTES = 200 * 1024 * 1024;

const lectureSchema = z.object({
  title: z.string().min(1, 'Give the lecture a title'),
  subject: z.string().optional(),
  department: z.string().optional(),
  language_hint: z.string().min(1),
});

type LectureFormValues = z.infer<typeof lectureSchema>;

export interface LectureUploadDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onUploaded?: (lecture: LectureOut) => void;
}

/**
 * Uploads a recording to POST /api/v1/lectures/upload (multipart).
 *
 * Speech-to-text runs *inside* the request, so the wait after the bytes land can
 * be minutes long — the dialog keeps a two-phase progress panel on screen and
 * refuses to close mid-flight rather than leaving the user guessing.
 */
export function LectureUploadDialog({
  isOpen,
  onClose,
  onUploaded,
}: LectureUploadDialogProps) {
  const upload = useUploadLecture();
  const inputRef = useRef<HTMLInputElement>(null);

  const [file, setFile] = useState<File | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [progress, setProgress] = useState(0);

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<LectureFormValues>({
    resolver: zodResolver(lectureSchema),
    defaultValues: { title: '', subject: '', department: '', language_hint: 'auto' },
  });

  useEffect(() => {
    if (!isOpen) return;
    setFile(null);
    setFileError(null);
    setProgress(0);
    reset({ title: '', subject: '', department: '', language_hint: 'auto' });
  }, [isOpen, reset]);

  const acceptFile = (candidate: File | null | undefined) => {
    if (!candidate) return;

    const extension = candidate.name.slice(candidate.name.lastIndexOf('.')).toLowerCase();
    if (!ACCEPT.split(',').includes(extension)) {
      setFileError(
        `${extension || 'That file type'} isn't supported. Use ${ACCEPT}.`,
      );
      return;
    }
    if (candidate.size > MAX_BYTES) {
      setFileError(`That file is ${formatBytes(candidate.size)} — the limit is 200 MB.`);
      return;
    }

    setFileError(null);
    setFile(candidate);
    setValue('title', candidate.name.replace(/\.[^.]+$/, ''), { shouldValidate: true });
  };

  const onSubmit = handleSubmit(async (values) => {
    if (!file) {
      setFileError('Choose a recording first');
      return;
    }

    setProgress(0);
    try {
      const lecture = await upload.mutateAsync({
        payload: {
          file,
          title: values.title.trim(),
          subject: values.subject?.trim() || null,
          department: values.department?.trim() || null,
          language_hint: values.language_hint as LanguageHint,
        },
        onProgress: setProgress,
      });
      onUploaded?.(lecture);
      onClose();
    } catch {
      // The hook raised a toast; keep the dialog open so metadata survives.
    }
  });

  const isBusy = upload.isPending;
  const isTranscribing = isBusy && progress >= 100;

  return (
    <Modal
      isOpen={isOpen}
      onClose={isBusy ? () => undefined : onClose}
      size="lg"
      title="Upload a lecture recording"
      description="The backend transcribes the audio, indexes the transcript for the assistant, and can turn it into notes in four styles."
      closeOnBackdrop={!isBusy}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose} disabled={isBusy}>
            Cancel
          </Button>
          <Button
            onClick={() => void onSubmit()}
            isLoading={isBusy}
            loadingText={isTranscribing ? 'Transcribing…' : `Uploading ${progress}%`}
            leftIcon={<AudioLines className="h-4 w-4" aria-hidden />}
          >
            Transcribe and index
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        <div>
          <input
            ref={inputRef}
            type="file"
            accept={ACCEPT}
            className="sr-only"
            onChange={(event) => acceptFile(event.target.files?.[0])}
          />

          <div
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragging(false);
              acceptFile(event.dataTransfer.files?.[0]);
            }}
            className={cn(
              'rounded-2xl border border-dashed p-6 text-center transition-colors',
              isDragging
                ? 'border-brand-400 bg-brand-500/[0.06]'
                : 'border-line bg-elevated/40',
            )}
          >
            <AnimatePresence mode="wait" initial={false}>
              {file ? (
                <motion.div
                  key="chosen"
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="flex items-center gap-3 text-left"
                >
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-accent-500/[0.1] text-accent-500">
                    <AudioLines className="h-5 w-5" aria-hidden />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-semibold text-ink">
                      {file.name}
                    </span>
                    <span className="block text-[12.5px] text-ink-faint">
                      {formatBytes(file.size)}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setFile(null)}
                    disabled={isBusy}
                    aria-label="Choose a different recording"
                    className="grid h-8 w-8 place-items-center rounded-lg text-ink-faint transition-colors hover:bg-ink/[0.06] hover:text-ink disabled:opacity-50 dark:hover:bg-white/[0.06]"
                  >
                    <X className="h-4 w-4" aria-hidden />
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key="empty"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-accent-500/[0.1] text-accent-500">
                    <AudioLines className="h-5 w-5" aria-hidden />
                  </span>
                  <p className="t-body text-ink">
                    Drop a recording here, or{' '}
                    <button
                      type="button"
                      onClick={() => inputRef.current?.click()}
                      className="font-semibold text-brand-600 underline-offset-2 hover:underline dark:text-brand-300"
                    >
                      browse
                    </button>
                  </p>
                  <p className="mt-1 text-[12.5px] text-ink-faint">
                    MP3, WAV, M4A, MP4 or WEBM
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {fileError ? (
            <p role="alert" className="mt-2 text-[12.5px] font-medium text-danger-500">
              {fileError}
            </p>
          ) : null}

          {file && file.size > WHISPER_API_LIMIT && !fileError ? (
            <p className="mt-2 flex items-start gap-2 text-[12.5px] leading-relaxed text-warning-600 dark:text-warning-400">
              <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden />
              This file is over 25 MB. That's fine for a local Whisper model, but
              the hosted Whisper API will reject it — split the recording if the
              upload fails.
            </p>
          ) : null}
        </div>

        {isBusy ? (
          <div className="space-y-2">
            <ProgressBar
              value={progress}
              label={isTranscribing ? 'Transcribing and embedding' : 'Uploading'}
              showValue={!isTranscribing}
              tone={isTranscribing ? 'accent' : 'brand'}
            />
            {isTranscribing ? (
              <p className="text-[12.5px] leading-relaxed text-ink-faint">
                Speech-to-text runs inside this request, so a long recording can
                take several minutes. Keep this tab open.
              </p>
            ) : null}
          </div>
        ) : null}

        {/* `className` on Input/Select styles the field itself, so column spans
            belong on a wrapper. */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Input
              label="Title"
              placeholder="Unit 3 — Normalisation"
              error={errors.title?.message}
              {...register('title')}
            />
          </div>
          <Input label="Subject" placeholder="Optional" {...register('subject')} />
          <Input label="Department" placeholder="Optional" {...register('department')} />
          <div className="sm:col-span-2">
            <Select
              label="Spoken language"
              options={toOptions(LANGUAGE_LABEL)}
              hint="Helps the transcriber. Leave on auto-detect if the lecture mixes languages."
              {...register('language_hint')}
            />
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-2xl border border-line bg-elevated/50 px-4 py-3">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
          <p className="text-[12.5px] leading-relaxed text-ink-muted">
            The transcript is indexed as a student-visible document, so everyone
            can ask the assistant about this lecture once processing finishes.
          </p>
        </div>
      </div>
    </Modal>
  );
}
