/**
 * Token persistence.
 *
 * The backend issues a bare JWT bearer token with no refresh token and no
 * httpOnly cookie support, so the browser has to hold it. "Remember me"
 * chooses the storage lifetime:
 *   - checked   -> localStorage   (survives browser restart, until exp)
 *   - unchecked -> sessionStorage (cleared when the tab closes)
 *
 * Only the token and a cached user object are stored. Nothing is written that
 * the JWT itself doesn't already contain.
 */

const TOKEN_KEY = 'college-ai.token';
const USER_KEY = 'college-ai.user';
const THEME_KEY = 'college-ai.theme';

type Store = 'local' | 'session';

function store(kind: Store): Storage | null {
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    // Storage can throw in private-mode / blocked-cookie contexts
    return null;
  }
}

function readFromEither(key: string): string | null {
  try {
    return (
      window.localStorage.getItem(key) ?? window.sessionStorage.getItem(key)
    );
  } catch {
    return null;
  }
}

function removeFromBoth(key: string): void {
  try {
    window.localStorage.removeItem(key);
    window.sessionStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

/* ------------------------------- token ---------------------------------- */

export function getToken(): string | null {
  return readFromEither(TOKEN_KEY);
}

export function setToken(token: string, remember: boolean): void {
  // Clear both first so a token can never linger in the other store
  removeFromBoth(TOKEN_KEY);
  store(remember ? 'local' : 'session')?.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  removeFromBoth(TOKEN_KEY);
}

/* --------------------------- cached user -------------------------------- */

/**
 * Cached so a refresh renders the shell immediately instead of flashing a
 * spinner. It is always revalidated against GET /auth/me on boot.
 */
export function getCachedUser<T>(): T | null {
  const raw = readFromEither(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    removeFromBoth(USER_KEY);
    return null;
  }
}

export function setCachedUser(user: unknown, remember: boolean): void {
  removeFromBoth(USER_KEY);
  try {
    store(remember ? 'local' : 'session')?.setItem(
      USER_KEY,
      JSON.stringify(user),
    );
  } catch {
    /* quota or serialisation failure is non-fatal */
  }
}

export function clearCachedUser(): void {
  removeFromBoth(USER_KEY);
}

export function clearSession(): void {
  clearToken();
  clearCachedUser();
}

/** Whether the active session was created with "remember me" ticked. */
export function isPersistentSession(): boolean {
  try {
    return window.localStorage.getItem(TOKEN_KEY) !== null;
  } catch {
    return false;
  }
}

/* ------------------------------- theme ---------------------------------- */

export type ThemeMode = 'light' | 'dark';

export function getStoredTheme(): ThemeMode | null {
  const value = readFromEither(THEME_KEY);
  return value === 'light' || value === 'dark' ? value : null;
}

export function setStoredTheme(mode: ThemeMode): void {
  try {
    window.localStorage.setItem(THEME_KEY, mode);
  } catch {
    /* ignore */
  }
}

/* ---------------------------- JWT inspection ---------------------------- */

/**
 * Reads the `exp` claim without verifying the signature — used only to avoid
 * firing requests we know will 401. Never used for access decisions; the
 * server remains the only authority.
 */
export function getTokenExpiry(token: string): number | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(
      normalized.length + ((4 - (normalized.length % 4)) % 4),
      '=',
    );
    const decoded = JSON.parse(atob(padded)) as { exp?: number };
    return typeof decoded.exp === 'number' ? decoded.exp * 1000 : null;
  } catch {
    return null;
  }
}

export function isTokenExpired(token: string, skewMs = 5_000): boolean {
  const expiry = getTokenExpiry(token);
  if (expiry === null) return false; // unreadable: let the server decide
  return Date.now() + skewMs >= expiry;
}
