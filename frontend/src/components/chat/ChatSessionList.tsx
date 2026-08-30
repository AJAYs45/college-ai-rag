import { AnimatePresence, motion } from 'framer-motion';
import { MessageSquare, Plus, Trash2, X } from 'lucide-react';

import { Skeleton } from '@/components/ui/Skeleton';
import type { ChatHistoryItem } from '@/types/api';
import { cn } from '@/utils/cn';
import type { ChatSessionMeta } from '@/utils/chatSessions';
import { formatRelative, truncate } from '@/utils/format';

export interface ChatSessionListProps {
  sessions: ChatSessionMeta[];
  activeSessionId: string | null;
  onSelect: (sessionId: string) => void;
  onForget: (sessionId: string) => void;
  onNewChat: () => void;
  recent: ChatHistoryItem[] | undefined;
  isRecentLoading: boolean;
  onPickRecent: (query: string) => void;
  /** Mobile only — the panel is a drawer below lg. */
  onClose?: () => void;
}

export function ChatSessionList({
  sessions,
  activeSessionId,
  onSelect,
  onForget,
  onNewChat,
  recent,
  isRecentLoading,
  onPickRecent,
  onClose,
}: ChatSessionListProps) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 px-4 pb-3 pt-4">
        <p className="t-label text-ink-faint">Conversations</p>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close conversations"
            className="grid h-8 w-8 place-items-center rounded-lg text-ink-faint transition-colors hover:bg-ink/[0.06] hover:text-ink lg:hidden dark:hover:bg-white/[0.06]"
          >
            <X className="h-4 w-4" aria-hidden />
          </button>
        ) : null}
      </div>

      <div className="px-3">
        <button
          type="button"
          onClick={onNewChat}
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line bg-transparent px-3 py-2.5 text-[13px] font-semibold text-ink-muted transition-colors hover:border-brand-400/60 hover:bg-brand-500/[0.05] hover:text-ink"
        >
          <Plus className="h-4 w-4" aria-hidden />
          New conversation
        </button>
      </div>

      <div className="no-scrollbar mt-4 min-h-0 flex-1 overflow-y-auto px-3 pb-5">
        {sessions.length === 0 ? (
          <p className="px-1 py-4 text-[12.5px] leading-relaxed text-ink-faint">
            Your conversations will be listed here once you ask something.
          </p>
        ) : (
          <ul className="space-y-1">
            <AnimatePresence initial={false}>
              {sessions.map((session) => {
                const isActive = session.id === activeSessionId;
                return (
                  <motion.li
                    key={session.id}
                    layout
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, height: 0 }}
                    className="group/session relative"
                  >
                    <button
                      type="button"
                      onClick={() => onSelect(session.id)}
                      className={cn(
                        'flex w-full items-start gap-2.5 rounded-xl px-3 py-2.5 pr-9 text-left transition-colors',
                        isActive
                          ? 'bg-brand-500/[0.1] text-ink'
                          : 'text-ink-muted hover:bg-ink/[0.04] hover:text-ink dark:hover:bg-white/[0.04]',
                      )}
                    >
                      <MessageSquare
                        className={cn(
                          'mt-0.5 h-4 w-4 shrink-0',
                          isActive ? 'text-brand-500' : 'text-ink-faint',
                        )}
                        aria-hidden
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium">
                          {session.title}
                        </span>
                        <span className="mt-0.5 block text-[11.5px] text-ink-faint">
                          {formatRelative(session.updatedAt)} ·{' '}
                          {session.messageCount} question
                          {session.messageCount === 1 ? '' : 's'}
                        </span>
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onForget(session.id)}
                      aria-label={`Remove ${session.title} from this list`}
                      title="Remove from this list (messages stay on the server)"
                      className="absolute right-2 top-2.5 grid h-7 w-7 place-items-center rounded-lg text-ink-faint opacity-0 transition-all hover:bg-danger-500/10 hover:text-danger-500 focus-visible:opacity-100 group-hover/session:opacity-100"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden />
                    </button>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        )}

        {/* ------------------------- recent questions ------------------------ */}
        <div className="mt-6 border-t border-line/70 pt-4">
          <p className="t-label mb-2.5 px-1 text-ink-faint">Recent questions</p>

          {isRecentLoading ? (
            <div className="space-y-2 px-1">
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} className="h-9 w-full rounded-lg" />
              ))}
            </div>
          ) : recent && recent.length > 0 ? (
            <ul className="space-y-0.5">
              {recent.slice(0, 8).map((item) => (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => onPickRecent(item.query)}
                    title={item.query}
                    className="w-full rounded-lg px-3 py-2 text-left text-[12.5px] leading-snug text-ink-muted transition-colors hover:bg-ink/[0.04] hover:text-ink dark:hover:bg-white/[0.04]"
                  >
                    {truncate(item.query, 64)}
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-1 text-[12.5px] leading-relaxed text-ink-faint">
              Nothing yet — your questions from any device will appear here.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
