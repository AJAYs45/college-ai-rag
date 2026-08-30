import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';

import { onUnauthorized } from '@/api/client';
import { qk } from '@/api/queryClient';
import { useToast } from '@/context/ToastContext';
import {
  fetchCurrentUser,
  login as loginRequest,
  register as registerRequest,
} from '@/services/auth.service';
import type {
  LoginCredentials,
  UserOut,
  UserRegisterPayload,
  UserRole,
} from '@/types/api';
import {
  clearSession,
  getCachedUser,
  getToken,
  isPersistentSession,
  isTokenExpired,
  setCachedUser,
  setToken as persistToken,
} from '@/utils/storage';

interface AuthContextValue {
  user: UserOut | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  /** True only while the very first /auth/me round-trip is in flight. */
  isBootstrapping: boolean;
  signIn: (credentials: LoginCredentials, remember: boolean) => Promise<UserOut>;
  signUp: (payload: UserRegisterPayload, remember: boolean) => Promise<UserOut>;
  signOut: () => void;
  hasRole: (...roles: UserRole[]) => boolean;
  isStudent: boolean;
  isTeacher: boolean;
  isAdmin: boolean;
  /** Teacher or admin — the two roles allowed to create content. */
  isStaff: boolean;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Reads the stored token, discarding it up front if it has already expired. */
function initialToken(): string | null {
  const token = getToken();
  if (!token) return null;
  if (isTokenExpired(token)) {
    clearSession();
    return null;
  }
  return token;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const toast = useToast();

  const [token, setTokenState] = useState<string | null>(initialToken);
  const [remember, setRemember] = useState<boolean>(isPersistentSession);

  // Read once on mount so a hard refresh paints the app shell immediately
  // instead of a spinner. Always revalidated below.
  const cachedUser = useRef<UserOut | undefined>(
    getCachedUser<UserOut>() ?? undefined,
  );

  const meQuery = useQuery({
    queryKey: qk.auth.me,
    queryFn: fetchCurrentUser,
    enabled: token !== null,
    retry: false,
    staleTime: 5 * 60_000,
    initialData: token !== null ? cachedUser.current : undefined,
    // Marks the cached copy as stale on mount so it refetches in the
    // background — the server stays the source of truth for role and profile.
    initialDataUpdatedAt: 0,
  });

  const user = meQuery.data ?? null;

  const signOut = useCallback(() => {
    clearSession();
    cachedUser.current = undefined;
    setTokenState(null);
    setRemember(false);
    // Wipe every cached response so a second sign-in never shows the previous
    // account's data.
    queryClient.clear();
  }, [queryClient]);

  /* Keep the cached copy in step with whatever the server last returned. */
  useEffect(() => {
    if (user) setCachedUser(user, remember);
  }, [user, remember]);

  /* A rejected /auth/me means the stored token is no longer usable. */
  useEffect(() => {
    if (meQuery.isError) signOut();
  }, [meQuery.isError, signOut]);

  /*
   * The axios interceptor broadcasts on any 401 so an expired token discovered
   * mid-session tears down the session immediately rather than on next reload.
   * Subscribing here (instead of importing this context into the client) keeps
   * the api layer free of React dependencies.
   */
  const isSignedInRef = useRef(false);
  isSignedInRef.current = token !== null;

  useEffect(
    () =>
      onUnauthorized(() => {
        if (!isSignedInRef.current) return;
        signOut();
        toast.warning('Your session expired', {
          description: 'Please sign in again to continue.',
        });
      }),
    [signOut, toast],
  );

  const applySession = useCallback(
    (accessToken: string, nextUser: UserOut, rememberMe: boolean) => {
      persistToken(accessToken, rememberMe);
      setCachedUser(nextUser, rememberMe);
      cachedUser.current = nextUser;
      setRemember(rememberMe);
      setTokenState(accessToken);
      // Seed the cache so no /auth/me round-trip is needed before first paint.
      queryClient.setQueryData(qk.auth.me, nextUser);
    },
    [queryClient],
  );

  const signIn = useCallback(
    async (credentials: LoginCredentials, rememberMe: boolean) => {
      const result = await loginRequest(credentials);
      applySession(result.access_token, result.user, rememberMe);
      return result.user;
    },
    [applySession],
  );

  const signUp = useCallback(
    async (payload: UserRegisterPayload, rememberMe: boolean) => {
      // Registration returns a Token too, so the user lands signed in.
      const result = await registerRequest(payload);
      applySession(result.access_token, result.user, rememberMe);
      return result.user;
    },
    [applySession],
  );

  const hasRole = useCallback(
    (...roles: UserRole[]) => (user ? roles.includes(user.role) : false),
    [user],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      role: user?.role ?? null,
      isAuthenticated: token !== null && user !== null,
      isBootstrapping: token !== null && meQuery.isPending,
      signIn,
      signUp,
      signOut,
      hasRole,
      isStudent: user?.role === 'student',
      isTeacher: user?.role === 'teacher',
      isAdmin: user?.role === 'admin',
      isStaff: user?.role === 'teacher' || user?.role === 'admin',
    }),
    [user, token, meQuery.isPending, signIn, signUp, signOut, hasRole],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used inside <AuthProvider>.');
  }
  return context;
}
