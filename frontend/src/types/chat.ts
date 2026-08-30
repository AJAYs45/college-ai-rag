import type { SourceRef } from '@/types/api';

export type ChatTurnStatus = 'pending' | 'done' | 'error';

/**
 * One rendered bubble.
 *
 * The backend stores a query+answer pair per row (`ChatMessage`), so a history
 * row expands into two turns here — that keeps the transcript shape identical
 * whether it came from cache, from a fresh POST, or from the voice endpoint.
 */
export interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  status: ChatTurnStatus;
  /** Retrieved chunks behind an answer, straight from ChatResponse.sources. */
  sources?: SourceRef[];
  /** false when the retriever found nothing relevant — worth flagging in the UI. */
  grounded?: boolean;
  /** Set only on replies that just arrived, so the reveal effect runs once. */
  reveal?: boolean;
  /** The question that produced this answer; needed to regenerate it. */
  query?: string;
  errorMessage?: string;
  /** Playable URL when the backend synthesised a spoken reply. */
  audioUrl?: string;
  /** Marks a question that was dictated rather than typed. */
  viaVoice?: boolean;
}
