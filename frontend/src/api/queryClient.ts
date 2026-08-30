/**
 * TanStack Query configuration + the single source of truth for cache keys.
 */
import { QueryClient } from '@tanstack/react-query';
import { ApiError } from './errors';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 5 * 60_000,
      refetchOnWindowFocus: false,
      retry: (failureCount, error) => {
        // Never retry things that cannot succeed on a second attempt
        if (error instanceof ApiError) {
          if (
            error.kind === 'unauthorized' ||
            error.kind === 'forbidden' ||
            error.kind === 'notFound' ||
            error.kind === 'validation' ||
            error.kind === 'conflict'
          ) {
            return false;
          }
        }
        return failureCount < 2;
      },
      retryDelay: (attempt) => Math.min(1_000 * 2 ** attempt, 8_000),
    },
    mutations: {
      retry: false,
    },
  },
});

/**
 * Hierarchical keys so a parent key invalidates all of its children, e.g.
 * `invalidateQueries({ queryKey: qk.quiz.all })` refreshes lists and details.
 */
export const qk = {
  auth: {
    me: ['auth', 'me'] as const,
  },
  chat: {
    all: ['chat'] as const,
    history: (sessionId?: string | null, limit?: number) =>
      ['chat', 'history', sessionId ?? 'all', limit ?? 50] as const,
  },
  documents: {
    all: ['documents'] as const,
    list: (params?: Record<string, unknown>) =>
      ['documents', 'list', params ?? {}] as const,
  },
  notices: {
    all: ['notices'] as const,
    list: (limit?: number) => ['notices', 'list', limit ?? 20] as const,
  },
  quiz: {
    all: ['quiz'] as const,
    list: (subject?: string) => ['quiz', 'list', subject ?? 'all'] as const,
    detail: (id: string) => ['quiz', 'detail', id] as const,
  },
  assignment: {
    all: ['assignment'] as const,
    list: (subject?: string) => ['assignment', 'list', subject ?? 'all'] as const,
    detail: (id: string) => ['assignment', 'detail', id] as const,
  },
  viva: {
    all: ['viva'] as const,
    detail: (id: string) => ['viva', 'detail', id] as const,
  },
  lectures: {
    all: ['lectures'] as const,
    detail: (id: string) => ['lectures', 'detail', id] as const,
  },
  placements: {
    all: ['placements'] as const,
    list: (department?: string) =>
      ['placements', 'list', department ?? 'all'] as const,
  },
  internships: {
    all: ['internships'] as const,
    list: (department?: string) =>
      ['internships', 'list', department ?? 'all'] as const,
  },
  scholarships: {
    all: ['scholarships'] as const,
    list: () => ['scholarships', 'list'] as const,
  },
  hostel: {
    all: ['hostel'] as const,
    list: (category?: string) => ['hostel', 'list', category ?? 'all'] as const,
  },
  grievances: {
    all: ['grievances'] as const,
    list: () => ['grievances', 'list'] as const,
    detail: (id: string) => ['grievances', 'detail', id] as const,
  },
  notifications: {
    all: ['notifications'] as const,
    list: (unreadOnly?: boolean) =>
      ['notifications', 'list', unreadOnly ?? false] as const,
  },
  analytics: {
    all: ['analytics'] as const,
    dashboard: ['analytics', 'dashboard'] as const,
  },
} as const;
