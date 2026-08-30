import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { qk } from '@/api/queryClient';
import { useToast } from '@/context/ToastContext';
import {
  listNotifications,
  markNotificationRead,
} from '@/services/notifications.service';
import type { NotificationOut } from '@/types/api';

/**
 * The full list is fetched once and the unread count is derived from it, so the
 * navbar badge and the notifications page share a single request. Polls slowly
 * so the badge stays roughly current without hammering the API.
 */
export function useNotifications() {
  return useQuery({
    queryKey: qk.notifications.list(false),
    queryFn: () => listNotifications(false),
    staleTime: 30_000,
    refetchInterval: 120_000,
  });
}

export function useUnreadCount(): number {
  const { data } = useNotifications();
  return useMemo(
    () => (data ?? []).filter((notification) => !notification.is_read).length,
    [data],
  );
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const listKey = qk.notifications.list(false);

  return useMutation({
    mutationFn: (notificationId: string) => markNotificationRead(notificationId),

    // Optimistic: the badge should drop the instant the user clicks.
    onMutate: async (notificationId) => {
      await queryClient.cancelQueries({ queryKey: listKey });
      const previous = queryClient.getQueryData<NotificationOut[]>(listKey);

      queryClient.setQueryData<NotificationOut[]>(listKey, (current) =>
        (current ?? []).map((notification) =>
          notification.id === notificationId
            ? { ...notification, is_read: true }
            : notification,
        ),
      );

      return { previous };
    },

    onError: (error, _notificationId, context) => {
      if (context?.previous) {
        queryClient.setQueryData(listKey, context.previous);
      }
      toast.fromError(error, "Couldn't mark as read");
    },

    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: qk.notifications.all });
    },
  });
}

/**
 * Marks every unread item read by firing the single-item endpoint per row.
 *
 * The backend has no bulk endpoint, so this is a client-side loop rather than
 * one request — worth knowing if a user ever has hundreds of unread items.
 */
export function useMarkAllNotificationsRead() {
  const queryClient = useQueryClient();
  const toast = useToast();

  return useMutation({
    mutationFn: async (ids: string[]) => {
      const results = await Promise.allSettled(ids.map(markNotificationRead));
      const failed = results.filter((result) => result.status === 'rejected').length;
      return { total: ids.length, failed };
    },
    onSuccess: ({ total, failed }) => {
      if (failed === 0) {
        toast.success(`Marked ${total} notification${total === 1 ? '' : 's'} as read`);
      } else {
        toast.warning(`${total - failed} of ${total} marked as read`, {
          description: 'Some updates were rejected by the server.',
        });
      }
    },
    onError: (error) => toast.fromError(error, "Couldn't update notifications"),
    onSettled: () => {
      void queryClient.invalidateQueries({ queryKey: qk.notifications.all });
    },
  });
}
