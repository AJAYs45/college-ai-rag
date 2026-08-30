/**
 * A tiny per-browser index of records this device has created.
 *
 * Why this exists: two backend modules expose `POST /generate` (or `/upload`)
 * and `GET /{id}` but **no list endpoint** —
 *   - `POST /api/v1/viva/generate` + `GET /api/v1/viva/{viva_set_id}`
 *   - `POST /api/v1/lectures/upload` + `GET /api/v1/lectures/{lecture_id}`
 *
 * Rather than invent a listing API, the pages remember the ids they receive so
 * the user can navigate back to them. Every detail view still fetches the real
 * record from the server; only the *index* is local.
 *
 * Consequence, surfaced in the UI: this list is per-browser. Signing in
 * elsewhere will not show it, and clearing site data loses it. Anything indexed
 * into the knowledge base remains searchable through the assistant regardless.
 */

export interface LocalIndexEntry {
  id: string;
  title: string;
  /** Optional second line, e.g. "Data Structures · Experiment 4". */
  subtitle?: string;
  /** ISO timestamp — when this device first saw the record. */
  createdAt: string;
}

export interface LocalIndex {
  list: () => LocalIndexEntry[];
  remember: (entry: LocalIndexEntry) => LocalIndexEntry[];
  forget: (id: string) => LocalIndexEntry[];
  clear: () => LocalIndexEntry[];
}

function isEntry(value: unknown): value is LocalIndexEntry {
  if (typeof value !== 'object' || value === null) return false;
  const candidate = value as Record<string, unknown>;
  return (
    typeof candidate.id === 'string' &&
    typeof candidate.title === 'string' &&
    typeof candidate.createdAt === 'string'
  );
}

export function createLocalIndex(storageKey: string, max = 40): LocalIndex {
  function read(): LocalIndexEntry[] {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (!raw) return [];
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(isEntry);
    } catch {
      // Corrupt or unavailable storage must never break the page.
      return [];
    }
  }

  function write(entries: LocalIndexEntry[]): LocalIndexEntry[] {
    const trimmed = entries.slice(0, max);
    try {
      window.localStorage.setItem(storageKey, JSON.stringify(trimmed));
    } catch {
      /* private mode / quota — the in-memory copy still works this session */
    }
    return trimmed;
  }

  return {
    list: () =>
      read().sort((a, b) => b.createdAt.localeCompare(a.createdAt)),

    remember: (entry) => {
      const existing = read().filter((item) => item.id !== entry.id);
      return write([entry, ...existing]);
    },

    forget: (id) => write(read().filter((item) => item.id !== id)),

    clear: () => write([]),
  };
}

/** Viva question sets generated on this device. */
export const vivaIndex = createLocalIndex('college-ai.viva-sets');

/** Lecture recordings uploaded from this device. */
export const lectureIndex = createLocalIndex('college-ai.lectures');
