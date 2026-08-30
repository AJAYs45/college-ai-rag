import { motion } from 'framer-motion';
import { Sparkles } from 'lucide-react';

import { cn } from '@/utils/cn';

export interface AIOrbProps {
  /** Adds the outward pulse used while a request is in flight. */
  isActive?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE = {
  sm: { box: 'h-9 w-9', icon: 'h-4 w-4' },
  md: { box: 'h-11 w-11', icon: 'h-[18px] w-[18px]' },
  lg: { box: 'h-16 w-16', icon: 'h-7 w-7' },
} as const;

/**
 * The assistant's avatar. Breathes gently at rest and pulses while thinking, so
 * "is it working?" is answerable at a glance without reading any text.
 */
export function AIOrb({ isActive = false, size = 'md', className }: AIOrbProps) {
  const dimensions = SIZE[size];

  return (
    <span className={cn('relative inline-grid shrink-0 place-items-center', className)}>
      {isActive ? (
        <span
          className={cn(
            'absolute inset-0 animate-pulse-ring rounded-2xl bg-brand-500/40',
            dimensions.box,
          )}
          aria-hidden
        />
      ) : null}

      <motion.span
        animate={
          isActive
            ? { scale: [1, 1.06, 1] }
            : { scale: [1, 1.02, 1] }
        }
        transition={{
          duration: isActive ? 1.4 : 4,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className={cn(
          'relative grid place-items-center rounded-2xl bg-gradient-brand text-white shadow-glow',
          dimensions.box,
        )}
      >
        <Sparkles className={dimensions.icon} aria-hidden />
      </motion.span>
    </span>
  );
}
