import { cn } from '@/utils/cn';

/**
 * Ambient background for the auth screens: a dot grid plus three slow-drifting
 * gradient blobs. Purely decorative, so it is hidden from assistive tech, and
 * the drift animation is suppressed by the reduced-motion rule in index.css.
 */
export function AnimatedBackground({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn('pointer-events-none absolute inset-0 overflow-hidden', className)}
    >
      <div className="absolute inset-0 bg-grid bg-grid-tile opacity-40" />

      <div className="absolute -left-32 -top-32 h-[420px] w-[420px] animate-float rounded-full bg-brand-500/25 blur-[110px]" />
      <div className="absolute -bottom-40 -right-24 h-[460px] w-[460px] animate-float-slow rounded-full bg-accent-500/20 blur-[120px]" />
      <div className="absolute left-1/2 top-1/3 h-[320px] w-[320px] -translate-x-1/2 animate-float rounded-full bg-violet-500/20 blur-[100px] [animation-delay:-8s]" />

      {/* Fades the blobs into the page so they never fight with card contrast */}
      <div className="absolute inset-0 bg-gradient-to-b from-canvas/20 via-transparent to-canvas/70" />
    </div>
  );
}
