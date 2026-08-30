import { ShieldAlert } from 'lucide-react';
import { Navigate, Outlet } from 'react-router-dom';

import { Button } from '@/components/ui/Button';
import { useAuth } from '@/context/AuthContext';
import { AuthBootScreen } from '@/routes/ProtectedRoute';
import { paths } from '@/routes/paths';
import type { UserRole } from '@/types/api';
import { humanize } from '@/utils/format';

interface RoleRouteProps {
  /** Mirrors the backend's `require_role(...)` for the wrapped endpoints. */
  allow: UserRole[];
}

/**
 * Blocks routes whose endpoints are role-gated server-side, so the user gets an
 * explanation instead of a page that loads and then 403s.
 */
export function RoleRoute({ allow }: RoleRouteProps) {
  const { role, isBootstrapping, isAuthenticated } = useAuth();

  if (isBootstrapping) return <AuthBootScreen />;
  if (!isAuthenticated) return <Navigate to={paths.login} replace />;

  if (role === null || !allow.includes(role)) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center rounded-2xl border border-warning-500/25 bg-warning-500/[0.04] px-6 py-16 text-center">
        <span className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-warning-500/[0.12] text-warning-500">
          <ShieldAlert className="h-7 w-7" aria-hidden />
        </span>

        <h1 className="t-title text-ink">This area is restricted</h1>
        <p className="mt-2.5 max-w-md text-[13.5px] leading-relaxed text-ink-muted">
          Your account is signed in as{' '}
          <strong className="font-semibold text-ink">{humanize(role)}</strong>. This
          section is limited to{' '}
          {allow.map((allowed) => humanize(allowed)).join(' and ')} accounts, and the
          backend will reject the requests behind it.
        </p>

        <Button
          variant="secondary"
          className="mt-7"
          onClick={() => window.history.back()}
        >
          Go back
        </Button>
      </div>
    );
  }

  return <Outlet />;
}
