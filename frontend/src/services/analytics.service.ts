/**
 * Analytics — backend/app/api/analytics.py
 *
 * ADMIN ONLY (403 for students and teachers). These are retrieval-augmented
 * *usage* analytics for the assistant — query volume, how often it failed to
 * find an answer, popular topics, most active users and most-retrieved
 * documents. The backend exposes no academic-performance, attendance,
 * quiz-trend or placement-progress aggregates.
 */
import { get } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import type { AnalyticsDashboard } from '@/types/api';

export async function fetchAnalyticsDashboard(): Promise<AnalyticsDashboard> {
  return get<AnalyticsDashboard>(endpoints.analytics.dashboard);
}
