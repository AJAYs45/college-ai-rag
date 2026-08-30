import { motion } from 'framer-motion';
import {
  Ban,
  FileQuestion,
  Lock,
  RefreshCw,
  ServerCrash,
  TriangleAlert,
  WifiOff,
  type LucideIcon,
} from 'lucide-react';

import { slideUp } from '@/animations/variants';
import { ApiError, type ApiErrorKind } from '@/api/errors';
import { Button } from '@/components/ui/Button';
import { cn } from '@/utils/cn';

/**
 * Per-kind presentation. The headline explains *what* happened in the user's
 * terms; the detail line carries the server's own message so support can act
 * on it.
 */
const PRESENTATION: Record<ApiErrorKind, { icon: LucideIcon; title: string }> = {
  network: { icon: WifiOff, title: "Can't reach the server" },
  timeout: { icon: RefreshCw, title: 'The request timed out' },
  unauthorized: { icon: Lock, title: 'Your session has ended' },
  forbidden: { icon: Ban, title: "You don't have access to this" },
  notFound: { icon: FileQuestion, title: 'Not found' },
  validation: { icon: TriangleAlert, title: "That request wasn't accepted" },
  conflict: { icon: TriangleAlert, title: 'That conflicts with existing data' },
  server: { icon: ServerCrash, title: 'The server ran into a problem' },
  unknown: { icon: TriangleAlert, title: 'Something went wrong' },
};

interface ErrorStateProps {
  error: unknown;
  onRetry?: () => void;
  isRetrying?: boolean;
  /** Overrides the kind-derived headline. */
  title?: string;
  size?: 'inline' | 'page';
  className?: string;
}

export function ErrorState({
  error,
  onRetry,
  isRetrying = false,
  title,
  size = 'inline',
  className,
}: ErrorStateProps) {
  const kind: ApiErrorKind = error instanceof ApiError ? error.kind : 'unknown';
  const { icon: Icon, title: defaultTitle } = PRESENTATION[kind];

  const detail =
    error instanceof ApiError
      ? error.message
      : error instanceof Error
        ? error.message
        : 'An unexpected error occurred.';

  // Retrying a 403 or a 404 just fails again — don't offer it.
  const canRetry =
    Boolean(onRetry) &&
    kind !== 'forbidden' &&
    kind !== 'notFound' &&
    kind !== 'unauthorized';

  return (
    <motion.div
      variants={slideUp}
      initial="initial"
      animate="animate"
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-danger-500/25 bg-danger-500/[0.04] px-6 text-center',
        size === 'page' ? 'min-h-[380px] py-16' : 'py-12',
        className,
      )}
    >
      <span className="mb-5 grid h-14 w-14 place-items-center rounded-2xl bg-danger-500/[0.1] text-danger-500">
        <Icon className="h-7 w-7" aria-hidden />
      </span>

      <h3 className="t-heading text-ink">{title ?? defaultTitle}</h3>
      <p className="mt-2 max-w-md text-[13.5px] leading-relaxed text-ink-muted">
        {detail}
      </p>

      {canRetry ? (
        <Button
          variant="secondary"
          size="sm"
          className="mt-6"
          isLoading={isRetrying}
          loadingText="Retrying…"
          leftIcon={<RefreshCw className="h-4 w-4" />}
          onClick={onRetry}
        >
          Try again
        </Button>
      ) : null}

      {error instanceof ApiError && error.status ? (
        <p className="mt-4 t-mono text-[11px] text-ink-faint">
          HTTP {error.status} · {kind}
        </p>
      ) : null}
    </motion.div>
  );
}
