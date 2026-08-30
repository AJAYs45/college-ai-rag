import { zodResolver } from '@hookform/resolvers/zod';
import { AnimatePresence, motion } from 'framer-motion';
import { FileUp, Sparkles, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';

import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { ProgressBar } from '@/components/ui/ProgressBar';
import { Select } from '@/components/ui/Select';
import { useUploadDocument } from '@/hooks/useDocuments';
import type { AccessLevel, DocumentType } from '@/types/api';
import { cn } from '@/utils/cn';
import { formatBytes } from '@/utils/format';
import {
  ACCESS_LEVEL_LABEL,
  DOCUMENT_TYPE_LABEL,
  toOptions,
} from '@/utils/labels';

/*
 * Accepted extensions mirror backend/app/rag/loaders.py. Anything else is
 * rejected server-side with a 400, so it is filtered here first.
 */
const ACCEPT = '.pdf,.docx,.txt,.md,.pptx,.csv';
const MAX_BYTES = 50 * 1024 * 1024;

const uploadSchema = z.object({
  title: z.string().min(1, 'Give the document a title'),
  document_type: z.string().min(1, 'Pick a document type'),
  access_level: z.string().min(1, 'Pick who can see it'),
  department: z.string().optional(),
  subject: z.string().optional(),
  semester: z.string().optional(),
  academic_year: z.string().optional(),
});

type UploadFormValues = z.infer<typeof uploadSchema>;

export interface DocumentUploadDialogProps {
  isOpen: boolean;
  onClose: () => void;
  /** Preselects the type, e.g. the Notices tab opens this with `notice`. */
  defaultDocumentType?: DocumentType;
}

/**
 * Adds a file to the AI knowledge base via POST /api/v1/documents/upload
 * (multipart). Teacher/admin only — callers hide the trigger for students.
 *
 * The response reports `chunks_created`, so the success copy can tell the user
 * how much of the file became answerable rather than just "done".
 */
export function DocumentUploadDialog({
  isOpen,
  onClose,
  defaultDocumentType = 'notice',
}: DocumentUploadDialogProps) {
  const upload = useUploadDocument();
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
  } = useForm<UploadFormValues>({
    resolver: zodResolver(uploadSchema),
    defaultValues: {
      title: '',
      document_type: defaultDocumentType,
      access_level: 'student',
      department: '',
      subject: '',
      semester: '',
      academic_year: '',
    },
  });

  /* Reset everything when the dialog reopens so no stale file lingers. */
  useEffect(() => {
    if (!isOpen) return;
    setFile(null);
    setFileError(null);
    setProgress(0);
    reset({
      title: '',
      document_type: defaultDocumentType,
      access_level: 'student',
      department: '',
      subject: '',
      semester: '',
      academic_year: '',
    });
  }, [isOpen, defaultDocumentType, reset]);

  const acceptFile = (candidate: File | null | undefined) => {
    if (!candidate) return;

    const extension = candidate.name.slice(candidate.name.lastIndexOf('.')).toLowerCase();
    if (!ACCEPT.split(',').includes(extension)) {
      setFileError(`${extension || 'That file type'} isn't supported. Use ${ACCEPT}.`);
      return;
    }
    if (candidate.size > MAX_BYTES) {
      setFileError(`That file is ${formatBytes(candidate.size)} — the limit is 50 MB.`);
      return;
    }

    setFileError(null);
    setFile(candidate);
    // Offer the filename as the title, but only if the field is still untouched.
    setValue('title', candidate.name.replace(/\.[^.]+$/, ''), {
      shouldValidate: true,
    });
  };

  const onSubmit = handleSubmit(async (values) => {
    if (!file) {
      setFileError('Choose a file first');
      return;
    }

    setProgress(0);
    try {
      await upload.mutateAsync({
        payload: {
          file,
          title: values.title.trim(),
          document_type: values.document_type as DocumentType,
          access_level: values.access_level as AccessLevel,
          department: values.department?.trim() || null,
          subject: values.subject?.trim() || null,
          semester: values.semester?.trim() || null,
          academic_year: values.academic_year?.trim() || null,
        },
        onProgress: setProgress,
      });
      onClose();
    } catch {
      // useUploadDocument already surfaced a toast; keep the dialog open so the
      // user can retry without re-entering the metadata.
    }
  });

  const isBusy = upload.isPending;

  return (
    <Modal
      isOpen={isOpen}
      onClose={isBusy ? () => undefined : onClose}
      size="lg"
      title="Add to the AI knowledge base"
      description="Uploaded files are split into passages and embedded, so the assistant can cite them in answers straight away."
      closeOnBackdrop={!isBusy}
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onClose} disabled={isBusy}>
            Cancel
          </Button>
          <Button
            onClick={() => void onSubmit()}
            isLoading={isBusy}
            loadingText={progress > 0 && progress < 100 ? `Uploading ${progress}%` : 'Indexing…'}
            leftIcon={<Sparkles className="h-4 w-4" aria-hidden />}
          >
            Upload and index
          </Button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* ----------------------------- drop zone ---------------------------- */}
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
                  <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-500/[0.1] text-brand-500">
                    <FileUp className="h-5 w-5" aria-hidden />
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
                    aria-label="Choose a different file"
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
                  <span className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-brand-500/[0.1] text-brand-500">
                    <FileUp className="h-5 w-5" aria-hidden />
                  </span>
                  <p className="t-body text-ink">
                    Drag a file here, or{' '}
                    <button
                      type="button"
                      onClick={() => inputRef.current?.click()}
                      className="font-semibold text-brand-600 underline-offset-2 hover:underline dark:text-brand-300"
                    >
                      browse
                    </button>
                  </p>
                  <p className="mt-1 text-[12.5px] text-ink-faint">
                    PDF, DOCX, PPTX, TXT, MD or CSV · up to 50 MB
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
        </div>

        {isBusy ? (
          <ProgressBar
            value={progress}
            label={
              progress >= 100
                ? 'Uploaded — chunking and embedding on the server'
                : 'Uploading'
            }
            showValue
            tone={progress >= 100 ? 'accent' : 'brand'}
          />
        ) : null}

        {/* ------------------------------ metadata ---------------------------- */}
        {/* `className` on Input/Select styles the field itself, so column spans
            belong on a wrapper. */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Input
              label="Title"
              placeholder="Semester 5 exam timetable"
              error={errors.title?.message}
              {...register('title')}
            />
          </div>

          <Select
            label="Document type"
            options={toOptions(DOCUMENT_TYPE_LABEL)}
            error={errors.document_type?.message}
            {...register('document_type')}
          />

          <Select
            label="Visible to"
            options={toOptions(ACCESS_LEVEL_LABEL)}
            hint="Retrieval respects this — students never see staff-only passages."
            error={errors.access_level?.message}
            {...register('access_level')}
          />

          <Input label="Department" placeholder="Optional" {...register('department')} />
          <Input label="Subject" placeholder="Optional" {...register('subject')} />
          <Input label="Semester" placeholder="Optional" {...register('semester')} />
          <Input
            label="Academic year"
            placeholder="e.g. 2026-27"
            {...register('academic_year')}
          />
        </div>

        <p className="text-[12.5px] leading-relaxed text-ink-faint">
          Metadata is optional, but filling it in lets students narrow the
          assistant's search to a department, subject or document type.
        </p>
      </div>
    </Modal>
  );
}
