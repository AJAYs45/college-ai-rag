import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUp,
  Loader2,
  Mic,
  Paperclip,
  SlidersHorizontal,
  Square,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Select } from '@/components/ui/Select';
import { useVoiceRecorder } from '@/hooks/useVoiceRecorder';
import type { DocumentType, LanguageHint } from '@/types/api';
import { cn } from '@/utils/cn';
import {
  DOCUMENT_TYPE_LABEL,
  LANGUAGE_LABEL,
  toOptions,
} from '@/utils/labels';

/** Mirrors the optional metadata filters on ChatRequest (hybrid search). */
export interface ChatFilters {
  department: string;
  subject: string;
  document_type: DocumentType | '';
  language: LanguageHint;
}

export const EMPTY_CHAT_FILTERS: ChatFilters = {
  department: '',
  subject: '',
  document_type: '',
  language: 'auto',
};

const MAX_TEXTAREA_HEIGHT = 176;

function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}

export interface ChatInputProps {
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  isSending: boolean;
  filters: ChatFilters;
  onFiltersChange: (filters: ChatFilters) => void;
  /** Receives the finished recording; the page posts it to /voice/query. */
  onVoiceRecording?: (audio: Blob) => void;
  isVoiceBusy?: boolean;
  /** Teachers and admins only — the upload endpoint is role-gated. */
  canUpload?: boolean;
  onUploadClick?: () => void;
  onVoiceError?: (message: string) => void;
}

export function ChatInput({
  value,
  onChange,
  onSubmit,
  isSending,
  filters,
  onFiltersChange,
  onVoiceRecording,
  isVoiceBusy = false,
  canUpload = false,
  onUploadClick,
  onVoiceError,
}: ChatInputProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [showFilters, setShowFilters] = useState(false);
  const recorder = useVoiceRecorder();

  /* Grow with the content up to a cap, then scroll internally. */
  useEffect(() => {
    const element = textareaRef.current;
    if (!element) return;
    element.style.height = 'auto';
    element.style.height = `${Math.min(element.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`;
  }, [value]);

  useEffect(() => {
    if (recorder.error && onVoiceError) onVoiceError(recorder.error);
  }, [recorder.error, onVoiceError]);

  const canSend = value.trim().length > 0 && !isSending && !isVoiceBusy;

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    // Enter sends, Shift+Enter breaks the line — the convention people expect.
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      if (canSend) onSubmit();
    }
  };

  const handleStopRecording = async () => {
    const blob = await recorder.stop();
    if (blob && onVoiceRecording) onVoiceRecording(blob);
  };

  const activeFilterCount = [
    filters.department,
    filters.subject,
    filters.document_type,
    filters.language !== 'auto' ? filters.language : '',
  ].filter(Boolean).length;

  return (
    <div className="glass-strong rounded-2xl p-2 shadow-lift sm:rounded-3xl sm:p-2.5">
      {/* ----------------------------- filter row ---------------------------- */}
      <AnimatePresence initial={false}>
        {showFilters ? (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="grid gap-3 border-b border-line/70 px-1.5 pb-4 pt-2 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label
                  htmlFor="chat-filter-department"
                  className="mb-1.5 block text-[12px] font-medium text-ink-muted"
                >
                  Department
                </label>
                <input
                  id="chat-filter-department"
                  value={filters.department}
                  onChange={(event) =>
                    onFiltersChange({ ...filters, department: event.target.value })
                  }
                  placeholder="Any"
                  className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-brand-400/60"
                />
              </div>

              <div>
                <label
                  htmlFor="chat-filter-subject"
                  className="mb-1.5 block text-[12px] font-medium text-ink-muted"
                >
                  Subject
                </label>
                <input
                  id="chat-filter-subject"
                  value={filters.subject}
                  onChange={(event) =>
                    onFiltersChange({ ...filters, subject: event.target.value })
                  }
                  placeholder="Any"
                  className="h-10 w-full rounded-xl border border-line bg-surface px-3 text-[13px] text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-brand-400/60"
                />
              </div>

              <Select
                label="Document type"
                value={filters.document_type}
                onChange={(event) =>
                  onFiltersChange({
                    ...filters,
                    document_type: event.target.value as DocumentType | '',
                  })
                }
                options={[
                  { value: '', label: 'Any type' },
                  ...toOptions(DOCUMENT_TYPE_LABEL),
                ]}
                className="h-10 text-[13px]"
              />

              <Select
                label="Answer language"
                value={filters.language}
                onChange={(event) =>
                  onFiltersChange({
                    ...filters,
                    language: event.target.value as LanguageHint,
                  })
                }
                options={toOptions(LANGUAGE_LABEL)}
                className="h-10 text-[13px]"
              />
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* --------------------------- recording state ------------------------- */}
      <AnimatePresence initial={false}>
        {recorder.isRecording ? (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="mb-2 flex items-center gap-3 rounded-2xl border border-danger-500/30 bg-danger-500/[0.06] px-4 py-3"
          >
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="absolute inset-0 animate-pulse-ring rounded-full bg-danger-500" />
              <span className="h-2.5 w-2.5 rounded-full bg-danger-500" />
            </span>
            <p className="flex-1 text-[13px] font-medium text-ink">
              Recording · {formatDuration(recorder.durationMs)}
              <span className="ml-2 font-normal text-ink-faint">
                max {Math.round(recorder.maxDurationMs / 1000)}s
              </span>
            </p>
            <button
              type="button"
              onClick={recorder.cancel}
              className="rounded-lg p-1.5 text-ink-faint transition-colors hover:bg-ink/[0.06] hover:text-ink dark:hover:bg-white/[0.06]"
              aria-label="Discard recording"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
            <button
              type="button"
              onClick={() => void handleStopRecording()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-danger-500 px-3 py-1.5 text-[12.5px] font-semibold text-white transition-colors hover:bg-danger-600"
            >
              <Square className="h-3 w-3" aria-hidden />
              Stop &amp; send
            </button>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* ------------------------------ composer ---------------------------- */}
      <div className="flex items-end gap-2">
        <div className="flex items-center gap-1 pb-1.5 pl-1">
          <button
            type="button"
            onClick={() => setShowFilters((current) => !current)}
            aria-expanded={showFilters}
            aria-label="Search filters"
            title="Narrow the search to a department, subject or document type"
            className={cn(
              'relative grid h-9 w-9 place-items-center rounded-xl transition-colors',
              showFilters || activeFilterCount > 0
                ? 'bg-brand-500/[0.12] text-brand-500'
                : 'text-ink-faint hover:bg-ink/[0.06] hover:text-ink dark:hover:bg-white/[0.06]',
            )}
          >
            <SlidersHorizontal className="h-[18px] w-[18px]" aria-hidden />
            {activeFilterCount > 0 ? (
              <span className="absolute -right-0.5 -top-0.5 grid h-4 w-4 place-items-center rounded-full bg-brand-500 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            ) : null}
          </button>

          {canUpload ? (
            <button
              type="button"
              onClick={onUploadClick}
              aria-label="Add a document to the knowledge base"
              title="Add a document to the AI knowledge base"
              className="grid h-9 w-9 place-items-center rounded-xl text-ink-faint transition-colors hover:bg-ink/[0.06] hover:text-ink dark:hover:bg-white/[0.06]"
            >
              <Paperclip className="h-[18px] w-[18px]" aria-hidden />
            </button>
          ) : null}
        </div>

        <textarea
          ref={textareaRef}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          rows={1}
          disabled={isVoiceBusy}
          placeholder="Ask about syllabus, notices, placements, hostel rules…"
          aria-label="Message the campus assistant"
          className="max-h-44 min-h-[44px] flex-1 resize-none bg-transparent py-3 text-[14.5px] leading-relaxed text-ink outline-none placeholder:text-ink-faint disabled:opacity-60"
        />

        <div className="flex items-center gap-1.5 pb-1.5 pr-1">
          {recorder.isSupported && !recorder.isRecording ? (
            <button
              type="button"
              onClick={() => void recorder.start()}
              disabled={isSending || isVoiceBusy || recorder.isPreparing}
              aria-label="Ask by voice"
              title="Ask by voice"
              className="grid h-9 w-9 place-items-center rounded-xl text-ink-faint transition-colors hover:bg-ink/[0.06] hover:text-ink disabled:opacity-50 dark:hover:bg-white/[0.06]"
            >
              {recorder.isPreparing || isVoiceBusy ? (
                <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden />
              ) : (
                <Mic className="h-[18px] w-[18px]" aria-hidden />
              )}
            </button>
          ) : null}

          <motion.button
            type="button"
            onClick={onSubmit}
            disabled={!canSend}
            whileTap={canSend ? { scale: 0.94 } : undefined}
            aria-label="Send message"
            className={cn(
              'grid h-10 w-10 place-items-center rounded-xl transition-all duration-200',
              canSend
                ? 'bg-gradient-brand text-white shadow-glow'
                : 'bg-elevated text-ink-faint',
            )}
          >
            {isSending ? (
              <Loader2 className="h-[18px] w-[18px] animate-spin" aria-hidden />
            ) : (
              <ArrowUp className="h-[18px] w-[18px]" aria-hidden />
            )}
          </motion.button>
        </div>
      </div>

      <p className="px-3 pb-1 pt-1 text-[11.5px] text-ink-faint">
        Enter to send · Shift + Enter for a new line
        {recorder.isSupported ? ' · answers come from your college documents' : null}
      </p>
    </div>
  );
}
