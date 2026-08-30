/**
 * Local index of chat sessions.
 *
 * Why this exists: the backend's `GET /api/v1/chat/history` rows do NOT include
 * `session_id` (see backend/app/schemas/chat.py — ChatHistoryItem), so the
 * server cannot tell us which conversation a stored message belongs to. It
 * *does* accept `?session_id=` as a filter, and `POST /chat` returns the id it
 * used. So conversations are grouped by remembering the ids this browser has
 * created; the messages inside each one are always fetched from the backend.
 *
 * Consequence, surfaced in the UI: signing in on another device shows the same
 * messages under "Recent questions" but not the same conversation list.
 */

const SESSIONS_KEY = 'college-ai.chat-sessions';
const MAX_SESSIONS = 40;

export interface ChatSessionMeta {
  id: string;
  /** First question asked, trimmed — used as the conversation label. */
  title: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
}

function readRaw(): ChatSessionMeta[] {
  try {
    const raw = window.localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (entry): entry is ChatSessionMeta =>
        typeof entry === 'object' &&
        entry !== null &&
        typeof (entry as ChatSessionMeta).id === 'string',
    );
  } catch {
    return [];
  }
}

function write(sessions: ChatSessionMeta[]): void {
  try {
    window.localStorage.setItem(
      SESSIONS_KEY,
      JSON.stringify(sessions.slice(0, MAX_SESSIONS)),
    );
  } catch {
    /* storage full or blocked — the chat still works, just without the list */
  }
}

/** Newest activity first. */
export function listChatSessions(): ChatSessionMeta[] {
  return readRaw().sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export function titleFromQuery(query: string): string {
  const cleaned = query.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= 52) return cleaned || 'New conversation';
  return `${cleaned.slice(0, 52).trimEnd()}…`;
}

/** Creates the entry on the first message, then just bumps it afterwards. */
export function recordChatSession(
  sessionId: string,
  firstQuery: string,
): ChatSessionMeta[] {
  const now = new Date().toISOString();
  const sessions = readRaw();
  const existing = sessions.find((session) => session.id === sessionId);

  if (existing) {
    existing.updatedAt = now;
    existing.messageCount += 1;
  } else {
    sessions.unshift({
      id: sessionId,
      title: titleFromQuery(firstQuery),
      createdAt: now,
      updatedAt: now,
      messageCount: 1,
    });
  }

  const next = sessions.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  write(next);
  return next.slice(0, MAX_SESSIONS);
}

export function renameChatSession(sessionId: string, title: string): ChatSessionMeta[] {
  const sessions = readRaw();
  const target = sessions.find((session) => session.id === sessionId);
  if (target) target.title = titleFromQuery(title);
  write(sessions);
  return listChatSessions();
}

/**
 * Removes the conversation from this browser's list only — there is no delete
 * endpoint, so the messages stay on the server and remain visible under
 * "Recent questions".
 */
export function forgetChatSession(sessionId: string): ChatSessionMeta[] {
  const next = readRaw().filter((session) => session.id !== sessionId);
  write(next);
  return listChatSessions();
}

export function clearChatSessions(): void {
  write([]);
}
