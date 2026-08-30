import { useEffect, useRef, useState } from 'react';

/**
 * Animates a number from 0 to `target` once, on mount and whenever the target
 * changes. Used by stat cards so figures count up rather than snap in.
 *
 * Uses rAF rather than a CSS/Framer tween because the value has to be readable
 * text (screen readers get the final value via aria-label on the caller side).
 */
export function useCountUp(target: number, durationMs = 900): number {
  const [value, setValue] = useState(0);
  const frameRef = useRef<number>();

  useEffect(() => {
    // Respect the OS reduced-motion setting: jump straight to the value.
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || !Number.isFinite(target) || durationMs <= 0) {
      setValue(target);
      return;
    }

    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min((now - start) / durationMs, 1);
      // easeOutCubic — fast start, gentle settle
      const eased = 1 - (1 - progress) ** 3;
      setValue(target * eased);
      if (progress < 1) frameRef.current = requestAnimationFrame(tick);
    };

    frameRef.current = requestAnimationFrame(tick);
    return () => {
      if (frameRef.current !== undefined) cancelAnimationFrame(frameRef.current);
    };
  }, [target, durationMs]);

  return value;
}
