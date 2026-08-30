/**
 * Notifications — backend/app/api/notifications.py
 *
 * Supports listing (optionally unread-only) and marking a single item read.
 * There is no bulk "mark all read" and no delete/clear endpoint, so the UI
 * marks items individually and offers no clear action.
 */
import { cleanParams, get, patch } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import type { NotificationOut } from '@/types/api';

export async function listNotifications(
  unreadOnly = false,
): Promise<NotificationOut[]> {
  return get<NotificationOut[]>(endpoints.notifications.list, {
    params: cleanParams({ unread_only: unreadOnly }),
  });
}

export async function markNotificationRead(
  notificationId: string,
): Promise<NotificationOut> {
  return patch<NotificationOut>(endpoints.notifications.markRead(notificationId));
}
