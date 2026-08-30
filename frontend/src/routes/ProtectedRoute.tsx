import { GraduationCap } from 'lucide-react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { useAuth } from '@/context/AuthContext';
import { paths } from '@/routes/paths';

/** Brand-consistent full-screen loader for the pre-auth boot window. */
export function AuthBootScreen() {
  return (
    <div className="grid min-h-[100dvh] place-items-center bg-canvas">
      <div className="flex flex-col items-center gap-5">
        <span className="relative grid h-14 w-14 place-items-center rounded-2xl bg-gradient-brand text-white shadow-glow">
          <span className="absolute inset-0 animate-pulse-ring rounded-2xl bg-brand-500/40" />
          <GraduationCap className="relative h-7 w-7" aria-hidden />
        </span>
        <p className="text-[13px] font-medium text-ink-muted">Restoring your session…</p>
      </div>
    </div>
  );
}

/**
 * Gate for everything behind sign-in.
 *
 * Note this is a UX gate only — the JWT is verified server-side on every
 * request, and the axios interceptor tears the session down on any 401. Hiding
 * a route here never stands in for a backend permission check.
 */
export function ProtectedRoute() {
  const { isAuthenticated, isBootstrapping } = useAuth();
  const location = useLocation();

  if (isBootstrapping) return <AuthBootScreen />;

  if (!isAuthenticated) {
    // Remember where they were headed so sign-in can return them there.
    return <Navigate to={paths.login} replace state={{ from: location.pathname }} />;
  }

  return <Outlet />;
}

/** Keeps signed-in users off the login and register screens. */
export function PublicOnlyRoute() {
  const { isAuthenticated, isBootstrapping } = useAuth();

  if (isBootstrapping) return <AuthBootScreen />;
  if (isAuthenticated) return <Navigate to={paths.dashboard} replace />;

  return <Outlet />;
}
