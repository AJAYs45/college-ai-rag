/** Chat / RAG — backend/app/api/chat.py */
import { cleanParams, get, post } from '@/api/client';
import { endpoints } from '@/api/endpoints';
import type {
  ChatHistoryItem,
  ChatRequest,
  ChatResponse,
} from '@/types/api';

/**
 * Sends one grounded question. Returns the complete answer in a single
 * response — the backend has no streaming/SSE variant, so any token-by-token
 * effect in the UI is a client-side reveal of this payload.
 */
export async function sendMessage(payload: ChatRequest): Promise<ChatResponse> {
  return post<ChatResponse>(endpoints.chat.send, {
    query: payload.query,
    session_id: payload.session_id ?? null,
    department: payload.department ?? null,
    subject: payload.subject ?? null,
    document_type: payload.document_type ?? null,
    language: payload.language ?? 'auto',
  });
}

/**
 * Newest-first history for the signed-in user. Omitting `sessionId` returns
 * messages across every session, which is how the conversation list is built.
 */
export async function fetchHistory(
  sessionId?: string | null,
  limit = 50,
): Promise<ChatHistoryItem[]> {
  return get<ChatHistoryItem[]>(endpoints.chat.history, {
    params: cleanParams({ session_id: sessionId, limit }),
  });
}
