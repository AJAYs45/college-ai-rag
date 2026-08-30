import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  ChevronDown,
  Copy,
  FileText,
  Info,
  RefreshCw,
  TriangleAlert,
  Volume2,
} from 'lucide-react';
import { useState } from 'react';

import { chatMessage } from '@/animations/variants';
import { AIOrb } from '@/components/chat/AIOrb';
import { MarkdownContent } from '@/components/chat/MarkdownContent';
import { Badge } from '@/components/ui/Badge';
import { useCopyToClipboard } from '@/hooks/useCopyToClipboard';
import { useTypewriter } from '@/hooks/useTypewriter';
import type { ChatTurn } from '@/types/chat';
import { cn } from '@/utils/cn';
import { formatTime } from '@/utils/format';

/** Three-dot "thinking" cue shown while POST /api/v1/chat is in flight. */
export function TypingIndicator() {
  return (
    <div className="flex items-center gap-3" role="status" aria-label="Assistant is thinking">
      <div className="flex items-center gap-1.5">
        {[0, 1, 2].map((index) => (
          <motion.span
            key={index}
            className="h-2 w-2 rounded-full bg-brand-500"
            animate={{ opacity: [0.25, 1, 0.25], y: [0, -3, 0] }}
            transition={{
              duration: 1.1,
              repeat: Infinity,
              delay: index * 0.16,
              ease: 'easeInOut',
            }}
          />
        ))}
      </div>
      <span className="text-[13px] text-ink-faint">
        Searching your college documents…
      </span>
    </div>
  );
}

function SourcePanel({ sources }: { sources: SourceRefList }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="mt-4 border-t border-line/70 pt-3">
      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        aria-expanded={isOpen}
        className="inline-flex items-center gap-2 rounded-lg text-[12.5px] font-semibold text-ink-muted transition-colors hover:text-ink"
      >
        <FileText className="h-3.5 w-3.5" aria-hidden />
        {sources.length} source{sources.length === 1 ? '' : 's'}
        <ChevronDown
          className={cn(
            'h-3.5 w-3.5 transition-transform duration-200',
            isOpen && 'rotate-180',
          )}
          aria-hidden
        />
      </button>

      <AnimatePresence initial={false}>
        {isOpen ? (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <ul className="mt-3 space-y-2">
              {sources.map((source) => (
                <li
                  key={`${source.document_id}-${source.chunk_index}`}
                  className="flex items-start justify-between gap-3 rounded-xl border border-line/70 bg-canvas/60 px-3.5 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium text-ink">
                      {source.title}
                    </p>
                    <p className="mt-0.5 text-[11.5px] text-ink-faint">
                      Passage {source.chunk_index + 1}
                    </p>
                  </div>
                  {/* score is cosine similarity (1 - distance) from the retriever */}
                  <span className="t-mono shrink-0 rounded-md bg-brand-500/[0.1] px-2 py-1 text-[11px] font-medium text-brand-600 dark:text-brand-300">
                    {Math.round(Math.max(0, Math.min(1, source.score)) * 100)}% match
                  </span>
                </li>
              ))}
            </ul>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </div>
  );
}

type SourceRefList = NonNullable<ChatTurn['sources']>;

export interface AIMessageProps {
  turn: ChatTurn;
  /** Re-runs the same question; only offered on the newest answer. */
  onRegenerate?: () => void;
  isRegenerating?: boolean;
}

export function AIMessage({ turn, onRegenerate, isRegenerating }: AIMessageProps) {
  const { copy, isCopied } = useCopyToClipboard();
  const { visible, isRevealing, skip } = useTypewriter(turn.content, {
    enabled: turn.reveal === true && turn.status === 'done',
  });

  const isPending = turn.status === 'pending';
  const isError = turn.status === 'error';

  return (
    <motion.div
      variants={chatMessage}
      initial="initial"
      animate="animate"
      className="flex gap-3 sm:gap-4"
    >
      <AIOrb size="sm" isActive={isPending} className="mt-0.5" />

      <div className="min-w-0 flex-1">
        <div className="mb-1.5 flex flex-wrap items-center gap-2">
          <span className="text-[13px] font-semibold text-ink">Campus Assistant</span>
          <span className="text-[11.5px] text-ink-faint">
            {formatTime(turn.createdAt)}
          </span>
          {turn.grounded === false && !isPending && !isError ? (
            <Badge tone="warning" size="sm">
              Not found in documents
            </Badge>
          ) : null}
        </div>

        <div
          className={cn(
            'rounded-2xl border px-4 py-3.5 sm:px-5 sm:py-4',
            isError
              ? 'border-danger-500/30 bg-danger-500/[0.05]'
              : 'border-line/80 bg-surface/70 backdrop-blur-sm',
          )}
        >
          {isPending ? (
            <TypingIndicator />
          ) : isError ? (
            <div className="flex items-start gap-3">
              <TriangleAlert
                className="mt-0.5 h-[18px] w-[18px] shrink-0 text-danger-500"
                aria-hidden
              />
              <div>
                <p className="text-[13.5px] font-medium text-ink">
                  That question didn't get through.
                </p>
                <p className="mt-1 text-[13px] leading-relaxed text-ink-muted">
                  {turn.errorMessage ?? 'Please try again.'}
                </p>
                {onRegenerate ? (
                  <button
                    type="button"
                    onClick={onRegenerate}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-line bg-elevated px-3 py-1.5 text-[12.5px] font-semibold text-ink transition-colors hover:border-brand-400/50"
                  >
                    <RefreshCw
                      className={cn('h-3.5 w-3.5', isRegenerating && 'animate-spin')}
                      aria-hidden
                    />
                    Try again
                  </button>
                ) : null}
              </div>
            </div>
          ) : (
            <>
              {/*
                While revealing, the partial text renders as plain text: parsing
                markdown on every frame is wasteful and shows half-built tables.
                The full markdown render swaps in the moment the reveal finishes.
              */}
              {isRevealing ? (
                <div
                  onClick={skip}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') skip();
                  }}
                  title="Click to show the full answer"
                  className="cursor-pointer whitespace-pre-wrap text-[14.5px] leading-[1.75] text-ink-muted"
                >
                  {visible}
                  <span className="ml-0.5 inline-block h-[1.05em] w-[2px] translate-y-[2px] animate-caret-blink bg-brand-500 align-middle" />
                </div>
              ) : (
                <MarkdownContent content={turn.content} />
              )}

              {turn.grounded === false ? (
                <p className="mt-3 flex items-start gap-2 rounded-xl bg-warning-500/[0.07] px-3 py-2 text-[12.5px] leading-relaxed text-ink-muted">
                  <Info
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warning-500"
                    aria-hidden
                  />
                  The knowledge base had no matching passage, so this answer is not
                  grounded in a college document.
                </p>
              ) : null}

              {turn.sources && turn.sources.length > 0 ? (
                <SourcePanel sources={turn.sources} />
              ) : null}
            </>
          )}
        </div>

        {/* ------------------------------ actions ----------------------------- */}
        {!isPending && !isError ? (
          <div className="mt-2 flex items-center gap-1">
            <button
              type="button"
              onClick={() => void copy(turn.content)}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12px] font-medium text-ink-faint transition-colors hover:bg-ink/[0.05] hover:text-ink dark:hover:bg-white/[0.06]"
            >
              {isCopied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-success-500" aria-hidden />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden />
                  Copy
                </>
              )}
            </button>

            {onRegenerate ? (
              <button
                type="button"
                onClick={onRegenerate}
                disabled={isRegenerating}
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12px] font-medium text-ink-faint transition-colors hover:bg-ink/[0.05] hover:text-ink disabled:opacity-50 dark:hover:bg-white/[0.06]"
              >
                <RefreshCw
                  className={cn('h-3.5 w-3.5', isRegenerating && 'animate-spin')}
                  aria-hidden
                />
                {isRegenerating ? 'Regenerating' : 'Regenerate'}
              </button>
            ) : null}

            {turn.audioUrl ? (
              <a
                href={turn.audioUrl}
                target="_blank"
                rel="noreferrer noopener"
                className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[12px] font-medium text-ink-faint transition-colors hover:bg-ink/[0.05] hover:text-ink dark:hover:bg-white/[0.06]"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden />
                Spoken reply
              </a>
            ) : null}
          </div>
        ) : null}
      </div>
    </motion.div>
  );
}
