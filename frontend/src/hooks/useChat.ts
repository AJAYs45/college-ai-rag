import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { qk } from '@/api/queryClient';
import { fetchHistory, sendMessage } from '@/services/chat.service';
import { sendVoiceQuery } from '@/services/voice.service';
import type {
  ChatHistoryItem,
  ChatRequest,
  ChatResponse,
  VoiceQueryPayload,
  VoiceQueryResponse,
} from '@/types/api';

/**
 * Messages for one conversation, oldest first.
 *
 * The endpoint returns newest-first (`ORDER BY created_at DESC LIMIT n`), which
 * is right for "recent activity" but backwards for a transcript, so it is
 * reversed here rather than in the component.
 */
export function useChatHistory(sessionId: string | null, limit = 50) {
  return useQuery({
    queryKey: qk.chat.history(sessionId, limit),
    queryFn: () => fetchHistory(sessionId, limit),
    enabled: sessionId !== null,
    select: (rows: ChatHistoryItem[]) => [...rows].reverse(),
    staleTime: 30_000,
  });
}

/** Newest questions across every session — powers the "Recent questions" rail. */
export function useRecentChatActivity(limit = 20) {
  return useQuery({
    queryKey: qk.chat.history(null, limit),
    queryFn: () => fetchHistory(null, limit),
    staleTime: 30_000,
  });
}

export function useSendMessage() {
  const queryClient = useQueryClient();

  return useMutation<ChatResponse, unknown, ChatRequest>({
    mutationFn: (payload) => sendMessage(payload),
    onSuccess: () => {
      /*
       * The answer is already in component state, so this is only to keep the
       * history lists honest. Invalidating the `chat` root covers both the
       * per-session transcript and the cross-session recent list.
       */
      void queryClient.invalidateQueries({ queryKey: qk.chat.all });
    },
  });
}

/** Same RAG pipeline, entered by microphone instead of the keyboard. */
export function useVoiceQuery() {
  const queryClient = useQueryClient();

  return useMutation<VoiceQueryResponse, unknown, VoiceQueryPayload>({
    mutationFn: (payload) => sendVoiceQuery(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: qk.chat.all });
    },
  });
}
