import { AnimatePresence, motion } from 'framer-motion';
import { Bell, BellOff, Check, CheckCheck, Info } from 'lucide-react';
import { useMemo, useState } from 'react';

import { staggerContainer, staggerItem } from '@/animations/variants';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { PageHeader } from '@/components/ui/PageHeader';
import { SkeletonList } from '@/components/ui/Skeleton';
import { Tabs } from '@/components/ui/Tabs';
import {
  useMarkAllNotificationsRead,
  useMarkNotificationRead,
  useNotifications,
} from '@/hooks/useNotifications';
import { cn } from '@/utils/cn';
import { formatDateTime, formatRelative, humanize } from '@/utils/format';

type Filter = 'all' | 'unread';

export function NotificationsPage() {
  const [filter, setFilter] = useState<Filter>('all');

  const notificationsQuery = useNotifications();
  const markRead = useMarkNotificationRead();
  const markAllRead = useMarkAllNotificationsRead();

  const all = notificationsQuery.data ?? [];
  const unreadIds = useMemo(
    () => all.filter((item) => !item.is_read).map((item) => item.id),
    [all],
  );

  /*
   * `unread_only=true` exists on the API, but the navbar badge already keeps the
   * full list in cache — filtering that copy avoids a second request and keeps
   * the two views perfectly in sync.
   */
  const visible = filter === 'unread' ? all.filter((item) => !item.is_read) : all;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Notifications"
        description="Alerts raised by the backend — new notices, grievance updates and indexing results."
        icon={<Bell className="h-5 w-5" aria-hidden />}
        meta={
          unreadIds.length > 0 ? (
            <Badge tone="brand" dot>
              {unreadIds.length} unread
            </Badge>
          ) : (
            <Badge tone="success" dot>
              All caught up
            </Badge>
          )
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Tabs<Filter>
              layoutId="notifications-filter"
              value={filter}
              onChange={setFilter}
              items={[
                { value: 'all', label: 'All', count: all.length },
                { value: 'unread', label: 'Unread', count: unreadIds.length },
              ]}
            />
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<CheckCheck className="h-4 w-4" aria-hidden />}
              disabled={unreadIds.length === 0 || markAllRead.isPending}
              isLoading={markAllRead.isPending}
              loadingText="Marking…"
              onClick={() => markAllRead.mutate(unreadIds)}
            >
              Mark all read
            </Button>
          </div>
        }
      />

      {/*
        Scope note: the API has PATCH /{id}/read only — no bulk endpoint and no
        delete. "Mark all read" therefore loops the single-item route client-side,
        and there is deliberately no "clear" action.
      */}
      <div className="flex items-start gap-3 rounded-2xl border border-line bg-elevated/50 px-4 py-3">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-ink-faint" aria-hidden />
        <p className="text-[12.5px] leading-relaxed text-ink-muted">
          Notifications can be marked as read but not deleted — the backend has no
          delete route, so nothing here pretends to remove them. "Mark all read"
          sends one request per item.
        </p>
      </div>

      {notificationsQuery.isPending ? (
        <SkeletonList rows={5} />
      ) : notificationsQuery.isError ? (
        <ErrorState
          error={notificationsQuery.error}
          title="Couldn't load notifications"
          onRetry={() => void notificationsQuery.refetch()}
          isRetrying={notificationsQuery.isFetching}
        />
      ) : visible.length === 0 ? (
        <EmptyState
          icon={<BellOff className="h-6 w-6" aria-hidden />}
          title={filter === 'unread' ? 'No unread notifications' : 'Nothing yet'}
          description={
            filter === 'unread'
              ? "You've read everything. New alerts will appear here."
              : 'When your college publishes a notice or updates a grievance, it shows up here.'
          }
          action={
            filter === 'unread' ? (
              <Button variant="secondary" size="sm" onClick={() => setFilter('all')}>
                View all
              </Button>
            ) : null
          }
          size="page"
        />
      ) : (
        <motion.ul
          variants={staggerContainer}
          initial="initial"
          animate="animate"
          className="space-y-3"
        >
          <AnimatePresence initial={false}>
            {visible.map((notification) => (
              <motion.li
                key={notification.id}
                variants={staggerItem}
                layout
                exit={{ opacity: 0, height: 0, marginBottom: 0 }}
              >
                <Card
                  padding="none"
                  className={cn(
                    'overflow-hidden transition-colors',
                    notification.is_read ? '' : 'border-brand-500/30',
                  )}
                >
                  <div className="flex items-start gap-4 p-4 sm:p-5">
                    <span
                      className={cn(
                        'mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl',
                        notification.is_read
                          ? 'bg-ink/[0.05] text-ink-faint dark:bg-white/[0.06]'
                          : 'bg-brand-500/[0.1] text-brand-500',
                      )}
                    >
                      <Bell className="h-4 w-4" aria-hidden />
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3
                          className={cn(
                            'text-[14.5px] leading-snug',
                            notification.is_read
                              ? 'font-medium text-ink-muted'
                              : 'font-semibold text-ink',
                          )}
                        >
                          {notification.title}
                        </h3>
                        {notification.category ? (
                          <Badge tone="neutral">{humanize(notification.category)}</Badge>
                        ) : null}
                        {!notification.is_read ? (
                          <Badge tone="brand" dot>
                            New
                          </Badge>
                        ) : null}
                      </div>

                      <p className="mt-1.5 whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink-muted">
                        {notification.body}
                      </p>

                      <p
                        className="mt-2 text-[12px] text-ink-faint"
                        title={formatDateTime(notification.created_at)}
                      >
                        {formatRelative(notification.created_at)}
                      </p>
                    </div>

                    {!notification.is_read ? (
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Mark as read"
                        title="Mark as read"
                        onClick={() => markRead.mutate(notification.id)}
                      >
                        <Check className="h-4 w-4" aria-hidden />
                      </Button>
                    ) : null}
                  </div>
                </Card>
              </motion.li>
            ))}
          </AnimatePresence>
        </motion.ul>
      )}
    </div>
  );
}
