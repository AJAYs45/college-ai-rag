import { cn } from '@/utils/cn';
import { initials } from '@/utils/format';

const SIZE = {
  xs: 'h-7 w-7 text-[10.5px]',
  sm: 'h-9 w-9 text-[12px]',
  md: 'h-10 w-10 text-[13px]',
  lg: 'h-12 w-12 text-[15px]',
  xl: 'h-16 w-16 text-xl',
  '2xl': 'h-24 w-24 text-3xl',
} as const;

/**
 * Deterministic gradient per person, so the same user is always the same
 * colour across the app. The backend stores no avatar image, so initials on a
 * generated gradient is the whole implementation.
 */
const GRADIENTS = [
  'from-brand-500 to-accent-500',
  'from-violet-500 to-brand-500',
  'from-accent-500 to-emerald-500',
  'from-rose-500 to-orange-400',
  'from-amber-500 to-rose-500',
  'from-sky-500 to-indigo-500',
] as const;

function gradientFor(seed: string): string {
  let hash = 0;
  for (let index = 0; index < seed.length; index += 1) {
    hash = (hash * 31 + seed.charCodeAt(index)) % 100_000;
  }
  return GRADIENTS[hash % GRADIENTS.length];
}

interface AvatarProps {
  name: string | null | undefined;
  size?: keyof typeof SIZE;
  /** Small dot in the corner — used for the "AI online" and presence states. */
  status?: 'online' | 'offline' | null;
  className?: string;
}

export function Avatar({ name, size = 'md', status = null, className }: AvatarProps) {
  const label = name?.trim() || 'Unknown user';

  return (
    <span className={cn('relative inline-flex shrink-0', className)}>
      <span
        role="img"
        aria-label={label}
        title={label}
        className={cn(
          'grid place-items-center rounded-full bg-gradient-to-br font-semibold text-white shadow-soft ring-2 ring-white/10',
          gradientFor(label),
          SIZE[size],
        )}
      >
        {initials(name)}
      </span>

      {status ? (
        <span
          className={cn(
            'absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-surface',
            status === 'online' ? 'bg-success-500' : 'bg-ink-faint',
          )}
          aria-hidden
        />
      ) : null}
    </span>
  );
}
