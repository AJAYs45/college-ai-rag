import { AnimatePresence, motion } from 'framer-motion';
import {
  BookOpen,
  Briefcase,
  Building2,
  CalendarDays,
  FileQuestion,
  History,
  Info,
  Plus,
  ScrollText,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

import { backdrop, drawerLeft, staggerContainer, staggerItem } from '@/animations/variants';
import { ApiError, normalizeError } from '@/api/errors';
import { AIMessage } from '@/components/chat/AIMessage';
import { AIOrb } from '@/components/chat/AIOrb';
import {
  ChatInput,
  EMPTY_CHAT_FILTERS,
  type ChatFilters,
} from '@/components/chat/ChatInput';
import { ChatSessionList } from '@/components/chat/ChatSessionList';
import { UserMessage } from '@/components/chat/UserMessage';
import { Badge } from '@/components/ui/Badge';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import {
  useChatHistory,
  useRecentChatActivity,
  useSendMessage,
  useVoiceQuery,
} from '@/hooks/useChat';
import { buildAudioUrl } from '@/services/voice.service';
import type { UserRole } from '@/types/api';
import type { ChatTurn } from '@/types/chat';
import { paths } from '@/routes/paths';
import { cn } from '@/utils/cn';
import {
  forgetChatSession,
  listChatSessions,
  recordChatSession,
  type ChatSessionMeta,
} from '@/utils/chatSessions';
import { firstName } from '@/utils/format';

/* -------------------------------------------------------------------------- */
/*  Suggested prompts                                                          */
/* -------------------------------------------------------------------------- */

const SHARED_PROMPTS = [
  { icon: ScrollText, text: 'What are the latest notices?' },
  { icon: CalendarDays, text: 'When do the semester exams begin?' },
  { icon: Building2, text: 'What are the hostel mess timings and rules?' },
] as const;

const ROLE_PROMPTS: Record<UserRole, { icon: typeof BookOpen; text: string }[]> = {
  student: [
    { icon: BookOpen, text: 'Summarise the syllabus for my current semester.' },
    { icon: Briefcase, text: 'Which companies are visiting for placements?' },
    { icon: FileQuestion, text: 'Give me important questions for the unit test.' },
  ],
  teacher: [
    { icon: BookOpen, text: 'What does the syllabus cover for this subject?' },
    { icon: FileQuestion, text: 'Summarise the lab manual for the current experiment.' },
    { icon: ScrollText, text: 'What is the policy on internal assessment marks?' },
  ],
  admin: [
    { icon: ScrollText, text: 'Summarise the current admission policy.' },
    { icon: Briefcase, text: 'What scholarships are available this year?' },
    { icon: Building2, text: 'What are the hostel fee rules?' },
  ],
};

function promptsFor(role: UserRole | null) {
  const roleSpecific = role ? ROLE_PROMPTS[role] : ROLE_PROMPTS.student;
  return [...roleSpecific, ...SHARED_PROMPTS].slice(0, 5);
}

/* -------------------------------------------------------------------------- */

let turnCounter = 0;
const nextTurnId = (prefix: string) => `${prefix}-${Date.now()}-${(turnCounter += 1)}`;

export function AssistantPage() {
  const { user, role, isStaff } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [sessionId, setSessionId] = useState<string | null>(null);
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [draft, setDraft] = useState('');
  const [filters, setFilters] = useState<ChatFilters>(EMPTY_CHAT_FILTERS);
  const [sessions, setSessions] = useState<ChatSessionMeta[]>(() => listChatSessions());
  const [isPanelOpen, setIsPanelOpen] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  /**
   * Which session's transcript is already in `turns`.
   *
   * Without this, the background refetch triggered after every send would
   * replace local state — remounting bubbles and cutting the reveal short.
   */
  const hydratedRef = useRef<string | null>(null);

  const sendMessage = useSendMessage();
  const voiceQuery = useVoiceQuery();
  const historyQuery = useChatHistory(sessionId);
  const recentQuery = useRecentChatActivity();

  /* ---------------------- prefill from the navbar search ------------------- */
  useEffect(() => {
    const prefill = (location.state as { prefill?: string } | null)?.prefill;
    if (prefill) {
      setDraft(prefill);
      // Clear it so a refresh or back-navigation doesn't refill the box.
      navigate(paths.assistant, { replace: true, state: null });
    }
  }, [location.state, navigate]);

  /* ------------- load a past conversation's transcript on switch ----------- */
  useEffect(() => {
    if (sessionId === null) {
      hydratedRef.current = null;
      return;
    }
    // Already showing this conversation — leave local state alone.
    if (hydratedRef.current === sessionId) return;
    if (!historyQuery.data) return;

    hydratedRef.current = sessionId;
    setTurns(
      historyQuery.data.flatMap<ChatTurn>((item) => [
        {
          id: `${item.id}-q`,
          role: 'user',
          content: item.query,
          createdAt: item.created_at,
          status: 'done',
        },
        {
          id: `${item.id}-a`,
          role: 'assistant',
          content: item.answer,
          createdAt: item.created_at,
          status: 'done',
          sources: item.sources ?? [],
          query: item.query,
          // History never replays the reveal — it would look like a fresh answer.
          reveal: false,
        },
      ]),
    );
  }, [historyQuery.data]);

  /* ------------------------------ autoscroll ------------------------------- */
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [turns]);

  const isBusy = sendMessage.isPending || voiceQuery.isPending;

  /* -------------------------------- sending -------------------------------- */
  const ask = useCallback(
    async (query: string, options: { replaceTurnId?: string } = {}) => {
      const trimmed = query.trim();
      if (!trimmed || isBusy) return;

      const pendingId = nextTurnId('a');
      const now = new Date().toISOString();

      setTurns((current) => {
        // Regeneration swaps the existing answer in place instead of appending.
        if (options.replaceTurnId) {
          return current.map((turn) =>
            turn.id === options.replaceTurnId
              ? { ...turn, id: pendingId, status: 'pending', content: '' }
              : turn,
          );
        }
        return [
          ...current,
          {
            id: nextTurnId('q'),
            role: 'user',
            content: trimmed,
            createdAt: now,
            status: 'done',
          },
          {
            id: pendingId,
            role: 'assistant',
            content: '',
            createdAt: now,
            status: 'pending',
            query: trimmed,
          },
        ];
      });

      try {
        const response = await sendMessage.mutateAsync({
          query: trimmed,
          session_id: sessionId,
          department: filters.department || null,
          subject: filters.subject || null,
          document_type: filters.document_type || null,
          language: filters.language,
        });

        // Claim the session before its history refetch lands (see hydratedRef).
        hydratedRef.current = response.session_id;
        setSessionId(response.session_id);
        setSessions(recordChatSession(response.session_id, trimmed));

        setTurns((current) =>
          current.map((turn) =>
            turn.id === pendingId
              ? {
                  ...turn,
                  content: response.answer,
                  status: 'done',
                  sources: response.sources,
                  grounded: response.grounded,
                  reveal: true,
                  query: trimmed,
                }
              : turn,
          ),
        );
      } catch (cause) {
        const error = cause instanceof ApiError ? cause : normalizeError(cause);
        setTurns((current) =>
          current.map((turn) =>
            turn.id === pendingId
              ? { ...turn, status: 'error', errorMessage: error.message, query: trimmed }
              : turn,
          ),
        );
        toast.error("Couldn't get an answer", { description: error.message });
      }
    },
    [filters, isBusy, sendMessage, sessionId, toast],
  );

  const handleSubmit = () => {
    const query = draft;
    setDraft('');
    void ask(query);
  };

  /* --------------------------------- voice --------------------------------- */
  const handleVoiceRecording = async (audio: Blob) => {
    const pendingQuestionId = nextTurnId('q');
    const pendingId = nextTurnId('a');
    const now = new Date().toISOString();

    setTurns((current) => [
      ...current,
      {
        id: pendingQuestionId,
        role: 'user',
        content: 'Transcribing your question…',
        createdAt: now,
        status: 'done',
        viaVoice: true,
      },
      {
        id: pendingId,
        role: 'assistant',
        content: '',
        createdAt: now,
        status: 'pending',
      },
    ]);

    try {
      const response = await voiceQuery.mutateAsync({
        audio,
        session_id: sessionId,
        language: filters.language,
        respond_with_audio: false,
      });

      hydratedRef.current = response.session_id;
      setSessionId(response.session_id);
      setSessions(recordChatSession(response.session_id, response.transcribed_query));

      setTurns((current) =>
        current.map((turn) => {
          if (turn.id === pendingQuestionId) {
            return { ...turn, content: response.transcribed_query };
          }
          if (turn.id === pendingId) {
            return {
              ...turn,
              content: response.answer,
              status: 'done',
              sources: response.sources,
              grounded: response.grounded,
              reveal: true,
              query: response.transcribed_query,
              audioUrl: response.audio_response_path
                ? buildAudioUrl(response.audio_response_path)
                : undefined,
            };
          }
          return turn;
        }),
      );
    } catch (cause) {
      const error = cause instanceof ApiError ? cause : normalizeError(cause);
      setTurns((current) =>
        current.map((turn) =>
          turn.id === pendingId
            ? { ...turn, status: 'error', errorMessage: error.message }
            : turn.id === pendingQuestionId
              ? { ...turn, content: 'Voice question' }
              : turn,
        ),
      );
      toast.error('Voice question failed', {
        description:
          error.status === 502
            ? 'Speech-to-text is not configured on the server.'
            : error.message,
      });
    }
  };

  /* ------------------------------ conversation ----------------------------- */
  const startNewChat = () => {
    setSessionId(null);
    setTurns([]);
    setDraft('');
    setIsPanelOpen(false);
  };

  const selectSession = (id: string) => {
    if (id === sessionId) {
      setIsPanelOpen(false);
      return;
    }
    hydratedRef.current = null;
    setSessionId(id);
    setTurns([]);
    setIsPanelOpen(false);
  };

  const handleForget = (id: string) => {
    setSessions(forgetChatSession(id));
    if (id === sessionId) startNewChat();
    toast.info('Removed from this list', {
      description: 'The messages themselves stay on the server.',
    });
  };

  /** Only the newest answer offers regeneration — earlier ones are settled. */
  const lastAssistantId = useMemo(() => {
    for (let index = turns.length - 1; index >= 0; index -= 1) {
      if (turns[index].role === 'assistant') return turns[index].id;
    }
    return null;
  }, [turns]);

  const suggestions = useMemo(() => promptsFor(role), [role]);
  const isEmpty = turns.length === 0 && !historyQuery.isLoading;

  return (
    <div className="flex h-[calc(100dvh-11.5rem)] min-h-[520px] gap-5 lg:h-[calc(100dvh-8.5rem)]">
      {/* ------------------------- conversations (desktop) -------------------- */}
      <aside className="hidden w-[264px] shrink-0 rounded-2xl border border-line/70 bg-surface/50 xl:block">
        <ChatSessionList
          sessions={sessions}
          activeSessionId={sessionId}
          onSelect={selectSession}
          onForget={handleForget}
          onNewChat={startNewChat}
          recent={recentQuery.data}
          isRecentLoading={recentQuery.isLoading}
          onPickRecent={(query) => setDraft(query)}
        />
      </aside>

      {/* -------------------------- conversations (drawer) -------------------- */}
      <AnimatePresence>
        {isPanelOpen ? (
          /*
            The wrapper must be a motion component: AnimatePresence only defers
            unmounting for motion children, and presence propagates from here
            down to the backdrop and panel so both animate out.
          */
          <motion.div key="chat-sessions-drawer" className="fixed inset-0 z-50 xl:hidden">
            <motion.div
              variants={backdrop}
              initial="initial"
              animate="animate"
              exit="exit"
              onClick={() => setIsPanelOpen(false)}
              className="absolute inset-0 bg-slate-950/60 backdrop-blur-sm"
            />
            <motion.aside
              variants={drawerLeft}
              initial="initial"
              animate="animate"
              exit="exit"
              className="glass-strong relative h-full w-[290px] max-w-[86vw] border-r border-line/70"
            >
              <ChatSessionList
                sessions={sessions}
                activeSessionId={sessionId}
                onSelect={selectSession}
                onForget={handleForget}
                onNewChat={startNewChat}
                recent={recentQuery.data}
                isRecentLoading={recentQuery.isLoading}
                onPickRecent={(query) => {
                  setDraft(query);
                  setIsPanelOpen(false);
                }}
                onClose={() => setIsPanelOpen(false)}
              />
            </motion.aside>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* ------------------------------- chat pane ---------------------------- */}
      <section className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-2xl border border-line/70 bg-surface/40 sm:rounded-3xl">
        {/* header */}
        <header className="flex shrink-0 items-center gap-3 border-b border-line/70 px-4 py-3 sm:px-5">
          <button
            type="button"
            onClick={() => setIsPanelOpen(true)}
            aria-label="Open conversations"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-ink-muted transition-colors hover:bg-ink/[0.06] hover:text-ink xl:hidden dark:hover:bg-white/[0.06]"
          >
            <History className="h-[18px] w-[18px]" aria-hidden />
          </button>

          <AIOrb size="sm" isActive={isBusy} />

          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-semibold text-ink">
              Campus Assistant
            </p>
            <p className="truncate text-[12px] text-ink-faint">
              {isBusy
                ? 'Searching the knowledge base…'
                : 'Answers grounded in your college documents'}
            </p>
          </div>

          <Badge tone="success" dot pulse className="hidden sm:inline-flex">
            AI Assistant Online
          </Badge>

          <button
            type="button"
            onClick={startNewChat}
            aria-label="New conversation"
            title="New conversation"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-ink-muted transition-colors hover:bg-ink/[0.06] hover:text-ink dark:hover:bg-white/[0.06]"
          >
            <Plus className="h-[18px] w-[18px]" aria-hidden />
          </button>
        </header>

        {/* transcript */}
        <div
          ref={scrollRef}
          className="no-scrollbar min-h-0 flex-1 space-y-6 overflow-y-auto px-4 py-6 sm:px-6"
        >
          {historyQuery.isLoading ? (
            <div className="space-y-6">
              {[0, 1, 2].map((index) => (
                <div
                  key={index}
                  className={cn(
                    'flex gap-3',
                    index % 2 === 0 ? 'justify-end' : 'justify-start',
                  )}
                >
                  <Skeleton
                    className={cn(
                      'h-20 rounded-2xl',
                      index % 2 === 0 ? 'w-[55%]' : 'w-[78%]',
                    )}
                  />
                </div>
              ))}
            </div>
          ) : historyQuery.isError ? (
            <ErrorState
              error={historyQuery.error}
              title="Couldn't load this conversation"
              onRetry={() => void historyQuery.refetch()}
              isRetrying={historyQuery.isFetching}
            />
          ) : isEmpty ? (
            /* --------------------------- empty state -------------------------- */
            <motion.div
              variants={staggerContainer}
              initial="initial"
              animate="animate"
              className="flex h-full flex-col items-center justify-center py-6 text-center"
            >
              <motion.div variants={staggerItem}>
                <AIOrb size="lg" />
              </motion.div>

              <motion.h1
                variants={staggerItem}
                className="t-title mt-6 max-w-md text-ink"
              >
                Hello {firstName(user?.full_name)}, what would you like to know?
              </motion.h1>

              <motion.p
                variants={staggerItem}
                className="t-body mt-2.5 max-w-md text-[14px]"
              >
                Ask in plain language. Every answer is retrieved from documents your
                college has uploaded, with the sources attached.
              </motion.p>

              <motion.div
                variants={staggerItem}
                className="mt-8 grid w-full max-w-2xl gap-2.5 sm:grid-cols-2"
              >
                {suggestions.map((prompt) => (
                  <button
                    key={prompt.text}
                    type="button"
                    onClick={() => void ask(prompt.text)}
                    className="group flex items-start gap-3 rounded-2xl border border-line/80 bg-surface/60 px-4 py-3.5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-brand-400/50 hover:shadow-soft"
                  >
                    <span className="mt-px grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-brand-500/[0.1] text-brand-500 transition-colors group-hover:bg-brand-500/20">
                      <prompt.icon className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="text-[13.5px] leading-snug text-ink-muted transition-colors group-hover:text-ink">
                      {prompt.text}
                    </span>
                  </button>
                ))}
              </motion.div>

              {!isStaff ? (
                <motion.p
                  variants={staggerItem}
                  className="mt-7 flex max-w-md items-start gap-2 text-[12px] leading-relaxed text-ink-faint"
                >
                  <Info className="mt-px h-3.5 w-3.5 shrink-0" aria-hidden />
                  If the assistant can't find something, the document may not be in the
                  knowledge base yet — ask a teacher or admin to upload it.
                </motion.p>
              ) : null}
            </motion.div>
          ) : (
            <>
              {turns.map((turn) =>
                turn.role === 'user' ? (
                  <UserMessage
                    key={turn.id}
                    turn={turn}
                    name={user?.full_name ?? 'You'}
                  />
                ) : (
                  <AIMessage
                    key={turn.id}
                    turn={turn}
                    isRegenerating={isBusy}
                    onRegenerate={
                      turn.id === lastAssistantId && turn.query && !isBusy
                        ? () => void ask(turn.query as string, { replaceTurnId: turn.id })
                        : undefined
                    }
                  />
                ),
              )}
              <div ref={bottomRef} />
            </>
          )}
        </div>

        {/* composer */}
        <div className="shrink-0 border-t border-line/70 px-3 pb-3 pt-3 sm:px-4">
          <ChatInput
            value={draft}
            onChange={setDraft}
            onSubmit={handleSubmit}
            isSending={sendMessage.isPending}
            isVoiceBusy={voiceQuery.isPending}
            filters={filters}
            onFiltersChange={setFilters}
            onVoiceRecording={(audio) => void handleVoiceRecording(audio)}
            onVoiceError={(message) =>
              toast.error('Microphone unavailable', { description: message })
            }
            canUpload={isStaff}
            onUploadClick={() => navigate(paths.documents)}
          />
        </div>
      </section>
    </div>
  );
}
