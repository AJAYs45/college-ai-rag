import { motion } from 'framer-motion';
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  ClipboardList,
  FileStack,
  Megaphone,
  MessageSquare,
  MessageSquareWarning,
  Mic,
  Sparkles,
  Upload,
  Video,
} from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { staggerContainer, staggerItem } from '@/animations/variants';
import { AIOrb } from '@/components/chat/AIOrb';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card, CardHeader } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton, SkeletonStat } from '@/components/ui/Skeleton';
import { StatCard } from '@/components/ui/StatCard';
import { useAuth } from '@/context/AuthContext';
import { useAnalyticsDashboard } from '@/hooks/useAnalytics';
import { useAssignments } from '@/hooks/useAssignments';
import { useRecentChatActivity } from '@/hooks/useChat';
import { useDocuments, useNotices } from '@/hooks/useDocuments';
import { useGrievances } from '@/hooks/useGrievances';
import { useNotifications } from '@/hooks/useNotifications';
import { useQuizzes } from '@/hooks/useQuizzes';
import { paths } from '@/routes/paths';
import { DOCUMENT_TYPE_LABEL, GRIEVANCE_STATUS_TONE, GRIEVANCE_STATUS_LABEL } from '@/utils/labels';
import { firstName, formatRelative, greeting, truncate } from '@/utils/format';

/* -------------------------------------------------------------------------- */
/*  Quick actions                                                             */
/* -------------------------------------------------------------------------- */

interface QuickAction {
  to: string;
  label: string;
  description: string;
  icon: ReactNode;
}

const STUDENT_ACTIONS: QuickAction[] = [
  {
    to: paths.quizzes,
    label: 'Take a quiz',
    description: 'Practice and score instantly',
    icon: <BookOpen className="h-4 w-4" aria-hidden />,
  },
  {
    to: paths.viva,
    label: 'Prep for viva',
    description: 'Questions with model answers',
    icon: <Mic className="h-4 w-4" aria-hidden />,
  },
  {
    to: paths.placements,
    label: 'Browse openings',
    description: 'Jobs, internships, scholarships',
    icon: <Briefcase className="h-4 w-4" aria-hidden />,
  },
  {
    to: paths.grievances,
    label: 'Raise an issue',
    description: 'Tracked with a reference code',
    icon: <MessageSquareWarning className="h-4 w-4" aria-hidden />,
  },
];

const STAFF_ACTIONS: QuickAction[] = [
  {
    to: paths.documents,
    label: 'Add documents',
    description: 'Teach the assistant something new',
    icon: <Upload className="h-4 w-4" aria-hidden />,
  },
  {
    to: paths.quizzes,
    label: 'Generate a quiz',
    description: 'From your indexed material',
    icon: <BookOpen className="h-4 w-4" aria-hidden />,
  },
  {
    to: paths.assignments,
    label: 'Create a paper',
    description: 'Question sets by difficulty',
    icon: <ClipboardList className="h-4 w-4" aria-hidden />,
  },
  {
    to: paths.lectures,
    label: 'Upload a lecture',
    description: 'Transcribed and searchable',
    icon: <Video className="h-4 w-4" aria-hidden />,
  },
];

/* -------------------------------------------------------------------------- */
/*  Admin-only usage strip                                                    */
/*  Split into its own component because GET /analytics/dashboard is           */
/*  require_role(ADMIN) — students and teachers must never fire it.            */
/* -------------------------------------------------------------------------- */

function AdminUsageStrip() {
  const analytics = useAnalyticsDashboard();

  if (analytics.isError) return null;

  const data = analytics.data;
  const answered =
    data && data.total_queries > 0
      ? Math.round(((data.total_queries - data.unanswered_queries) / data.total_queries) * 100)
      : 0;

  return (
    <Card variant="ai" padding="md">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-brand-500/[0.1] text-brand-500">
            <BarChart3 className="h-5 w-5" aria-hidden />
          </span>
          <div>
            <p className="t-label text-ink-faint">Assistant usage</p>
            {analytics.isPending ? (
              <Skeleton className="mt-1.5 h-5 w-56" />
            ) : (
              <p className="mt-0.5 text-[14.5px] font-medium text-ink">
                {data?.total_queries.toLocaleString()} questions asked ·{' '}
                <span className="text-success-500">{answered}% answered</span> from
                your documents
              </p>
            )}
          </div>
        </div>
        <Link to={paths.analytics}>
          <Button
            variant="secondary"
            size="sm"
            rightIcon={<ArrowUpRight className="h-4 w-4" aria-hidden />}
          >
            Open analytics
          </Button>
        </Link>
      </div>
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/*  Page                                                                      */
/* -------------------------------------------------------------------------- */

export function DashboardPage() {
  const { user, isStudent, isStaff, isAdmin } = useAuth();
  const navigate = useNavigate();
  const [draft, setDraft] = useState('');

  /*
   * Every number below is derived from a real endpoint. Students get their own
   * grievances (the API scopes the list by role), staff get all of them.
   */
  const noticesQuery = useNotices(6);
  const documentsQuery = useDocuments();
  const quizzesQuery = useQuizzes();
  const assignmentsQuery = useAssignments();
  const grievancesQuery = useGrievances();
  const notificationsQuery = useNotifications();
  const recentQuery = useRecentChatActivity(6);

  const notices = noticesQuery.data ?? [];
  const grievances = grievancesQuery.data ?? [];
  const openGrievances = grievances.filter((item) => item.status !== 'resolved');
  const unreadCount = (notificationsQuery.data ?? []).filter(
    (item) => !item.is_read,
  ).length;

  const askAssistant = (query: string) => {
    const trimmed = query.trim();
    if (!trimmed) return;
    // AssistantPage reads `state.prefill` and drops it into the composer.
    navigate(paths.assistant, { state: { prefill: trimmed } });
  };

  const quickActions = isStaff ? STAFF_ACTIONS : STUDENT_ACTIONS;

  return (
    <div className="space-y-6">
      {/* ------------------------------- hero ------------------------------- */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
      >
        <Card variant="ai" padding="lg" className="sheen relative overflow-hidden">
          <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="min-w-0">
              <Badge tone="success" dot pulse className="mb-4">
                AI Assistant Online
              </Badge>

              <h1 className="t-display">
                {greeting()}, {firstName(user?.full_name) || 'there'}{' '}
                <span aria-hidden>👋</span>
              </h1>
              <p className="t-body mt-2 max-w-xl text-ink-muted">
                Your intelligent college companion is ready.
              </p>

              {/* Quick ask — hands off to the real chat page, no fake answer here. */}
              <div className="mt-6 flex max-w-xl flex-col gap-2 sm:flex-row">
                <input
                  value={draft}
                  onChange={(event) => setDraft(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') askAssistant(draft);
                  }}
                  placeholder="Ask about exams, fees, hostel rules…"
                  aria-label="Ask the campus assistant"
                  className="h-11 min-w-0 flex-1 rounded-xl border border-line bg-surface/80 px-4 text-[14px] text-ink outline-none transition-colors placeholder:text-ink-faint focus:border-brand-400/60"
                />
                <Button
                  onClick={() => askAssistant(draft)}
                  disabled={draft.trim().length === 0}
                  rightIcon={<ArrowRight className="h-4 w-4" aria-hidden />}
                >
                  Ask
                </Button>
              </div>

              <div className="mt-3 flex flex-wrap gap-2">
                {(isStaff
                  ? ['What has been indexed recently?', 'Summarise the latest notices']
                  : ['When are the semester exams?', 'What are the hostel timings?']
                ).map((suggestion) => (
                  <button
                    key={suggestion}
                    type="button"
                    onClick={() => askAssistant(suggestion)}
                    className="rounded-full border border-line bg-surface/60 px-3 py-1.5 text-[12.5px] text-ink-muted transition-colors hover:border-brand-400/50 hover:text-ink"
                  >
                    {suggestion}
                  </button>
                ))}
              </div>
            </div>

            <div className="hidden shrink-0 lg:block">
              <AIOrb size="lg" isActive />
            </div>
          </div>
        </Card>
      </motion.div>

      {isAdmin ? <AdminUsageStrip /> : null}

      {/* ------------------------------ stats ------------------------------- */}
      <motion.div
        variants={staggerContainer}
        initial="initial"
        animate="animate"
        className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {documentsQuery.isPending ? (
          <SkeletonStat />
        ) : (
          <motion.div variants={staggerItem}>
            <StatCard
              label="Knowledge base"
              value={documentsQuery.data?.length ?? 0}
              icon={<FileStack className="h-4 w-4" aria-hidden />}
              tone="brand"
              footnote="Documents the assistant can cite"
              onClick={() => navigate(paths.documents)}
            />
          </motion.div>
        )}

        {quizzesQuery.isPending ? (
          <SkeletonStat />
        ) : (
          <motion.div variants={staggerItem}>
            <StatCard
              label={isStaff ? 'Quizzes created' : 'Quizzes available'}
              value={quizzesQuery.data?.length ?? 0}
              icon={<BookOpen className="h-4 w-4" aria-hidden />}
              tone="accent"
              footnote={isStaff ? 'Across every subject' : 'Ready to attempt'}
              onClick={() => navigate(paths.quizzes)}
            />
          </motion.div>
        )}

        {assignmentsQuery.isPending ? (
          <SkeletonStat />
        ) : (
          <motion.div variants={staggerItem}>
            <StatCard
              label="Question papers"
              value={assignmentsQuery.data?.length ?? 0}
              icon={<ClipboardList className="h-4 w-4" aria-hidden />}
              tone="success"
              footnote="AI-generated practice sets"
              onClick={() => navigate(paths.assignments)}
            />
          </motion.div>
        )}

        {grievancesQuery.isPending ? (
          <SkeletonStat />
        ) : (
          <motion.div variants={staggerItem}>
            <StatCard
              label={isStudent ? 'My open grievances' : 'Open grievances'}
              value={openGrievances.length}
              icon={<MessageSquareWarning className="h-4 w-4" aria-hidden />}
              tone={openGrievances.length > 0 ? 'warning' : 'success'}
              footnote={
                grievances.length > 0
                  ? `${grievances.length} total · ${grievances.length - openGrievances.length} resolved`
                  : 'Nothing raised yet'
              }
              onClick={() => navigate(paths.grievances)}
            />
          </motion.div>
        )}
      </motion.div>

      {/* --------------------------- feeds + rails -------------------------- */}
      <div className="grid gap-5 xl:grid-cols-3">
        {/* ----------------------------- notices ---------------------------- */}
        <Card padding="md" className="xl:col-span-2">
          <CardHeader
            icon={<Megaphone className="h-5 w-5" aria-hidden />}
            title="Latest notices"
            description="Straight from the college notice board"
            action={
              <Link to={paths.documents}>
                <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="h-4 w-4" aria-hidden />}>
                  All
                </Button>
              </Link>
            }
          />

          {noticesQuery.isPending ? (
            <div className="space-y-3">
              {[0, 1, 2, 3].map((index) => (
                <div key={index} className="flex gap-3">
                  <Skeleton className="h-10 w-10 rounded-xl" />
                  <div className="flex-1 space-y-2 py-1">
                    <Skeleton className="h-3.5 w-2/3" />
                    <Skeleton className="h-3 w-1/3" />
                  </div>
                </div>
              ))}
            </div>
          ) : noticesQuery.isError ? (
            <ErrorState
              error={noticesQuery.error}
              title="Couldn't load notices"
              onRetry={() => void noticesQuery.refetch()}
              isRetrying={noticesQuery.isFetching}
              size="inline"
            />
          ) : notices.length === 0 ? (
            <EmptyState
              icon={<Megaphone className="h-6 w-6" aria-hidden />}
              title="No notices yet"
              description={
                isStaff
                  ? 'Upload a notice to the knowledge base and it will appear here.'
                  : 'Announcements from your college will show up here.'
              }
              action={
                isStaff ? (
                  <Link to={paths.documents}>
                    <Button size="sm" variant="secondary">
                      Add a notice
                    </Button>
                  </Link>
                ) : null
              }
            />
          ) : (
            <ul className="divide-y divide-line">
              {notices.map((notice) => (
                <li key={notice.id}>
                  <button
                    type="button"
                    onClick={() =>
                      askAssistant(`Summarise the notice titled "${notice.title}"`)
                    }
                    title="Ask the assistant to summarise this notice"
                    className="flex w-full items-start gap-3 py-3.5 text-left transition-colors hover:bg-ink/[0.02] dark:hover:bg-white/[0.02]"
                  >
                    <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-accent-500/[0.1] text-accent-500">
                      <Megaphone className="h-4 w-4" aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] font-medium text-ink">
                        {notice.title}
                      </span>
                      <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] text-ink-faint">
                        <span>{formatRelative(notice.created_at)}</span>
                        <span aria-hidden>·</span>
                        <span>{DOCUMENT_TYPE_LABEL[notice.document_type]}</span>
                        {notice.department ? (
                          <>
                            <span aria-hidden>·</span>
                            <span>{notice.department}</span>
                          </>
                        ) : null}
                      </span>
                    </span>
                    <Sparkles
                      className="mt-2.5 h-4 w-4 shrink-0 text-ink-faint"
                      aria-hidden
                    />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* --------------------------- right column ------------------------- */}
        <div className="space-y-5">
          {/* quick actions */}
          <Card padding="md">
            <CardHeader
              icon={<Sparkles className="h-5 w-5" aria-hidden />}
              title="Quick actions"
            />
            <div className="grid gap-2">
              {quickActions.map((action) => (
                <Link
                  key={action.to + action.label}
                  to={action.to}
                  className="group flex items-center gap-3 rounded-xl border border-line bg-elevated/40 px-3.5 py-3 transition-colors hover:border-brand-400/50 hover:bg-brand-500/[0.04]"
                >
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-500/[0.1] text-brand-500">
                    {action.icon}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold text-ink">
                      {action.label}
                    </span>
                    <span className="block truncate text-[12px] text-ink-faint">
                      {action.description}
                    </span>
                  </span>
                  <ArrowRight
                    className="h-4 w-4 shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5"
                    aria-hidden
                  />
                </Link>
              ))}
            </div>
          </Card>

          {/* recent questions */}
          <Card padding="md">
            <CardHeader
              icon={<MessageSquare className="h-5 w-5" aria-hidden />}
              title="Pick up where you left off"
              action={
                <Link to={paths.assistant}>
                  <Button variant="ghost" size="sm">
                    Open
                  </Button>
                </Link>
              }
            />

            {recentQuery.isPending ? (
              <div className="space-y-2">
                {[0, 1, 2].map((index) => (
                  <Skeleton key={index} className="h-9 w-full rounded-lg" />
                ))}
              </div>
            ) : recentQuery.data && recentQuery.data.length > 0 ? (
              <ul className="space-y-1">
                {recentQuery.data.slice(0, 5).map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => askAssistant(item.query)}
                      title={item.query}
                      className="w-full rounded-lg px-3 py-2 text-left text-[13px] leading-snug text-ink-muted transition-colors hover:bg-ink/[0.04] hover:text-ink dark:hover:bg-white/[0.04]"
                    >
                      {truncate(item.query, 70)}
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState
                icon={<Sparkles className="h-5 w-5" aria-hidden />}
                title="No questions yet"
                description="Ask the assistant anything about your college."
              />
            )}
          </Card>

          {/* notifications teaser */}
          <Card padding="md">
            <div className="flex items-center gap-4">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-warning-500/[0.12] text-warning-500">
                <Bell className="h-5 w-5" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold text-ink">
                  {notificationsQuery.isPending
                    ? 'Checking notifications…'
                    : unreadCount > 0
                      ? `${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}`
                      : 'No unread notifications'}
                </p>
                <p className="mt-0.5 text-[12.5px] text-ink-faint">
                  {unreadCount > 0 ? 'Tap to review them' : "You're all caught up"}
                </p>
              </div>
              <Link to={paths.notifications}>
                <Button variant="ghost" size="icon-sm" aria-label="Open notifications">
                  <ArrowRight className="h-4 w-4" aria-hidden />
                </Button>
              </Link>
            </div>
          </Card>

          {/* grievance status rail — only meaningful once something exists */}
          {openGrievances.length > 0 ? (
            <Card padding="md">
              <CardHeader
                icon={<MessageSquareWarning className="h-5 w-5" aria-hidden />}
                title={isStudent ? 'Your open issues' : 'Needs attention'}
              />
              <ul className="space-y-2">
                {openGrievances.slice(0, 4).map((grievance) => (
                  <li key={grievance.id}>
                    <Link
                      to={paths.grievanceDetail(grievance.id)}
                      className="flex items-center gap-3 rounded-xl border border-line bg-elevated/40 px-3.5 py-2.5 transition-colors hover:border-brand-400/50"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[13px] font-medium text-ink">
                          {grievance.subject}
                        </span>
                        <span className="t-mono block text-[11.5px] text-ink-faint">
                          {grievance.reference_code}
                        </span>
                      </span>
                      <Badge tone={GRIEVANCE_STATUS_TONE[grievance.status]}>
                        {GRIEVANCE_STATUS_LABEL[grievance.status]}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          ) : null}
        </div>
      </div>
    </div>
  );
}
