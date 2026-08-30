import { useEffect, useRef, useState } from 'react';

interface TypewriterOptions {
  /** Pass false for messages loaded from history — only fresh replies reveal. */
  enabled?: boolean;
  onDone?: () => void;
}

/**
 * Client-side progressive reveal.
 *
 * IMPORTANT: this is a presentation effect, not streaming. `POST /api/v1/chat`
 * returns the whole answer in one JSON response — the backend has no SSE or
 * chunked variant — so there is nothing to stream. The reveal simply paces text
 * we already hold, and can be skipped at any time.
 */
export function useTypewriter(text: string, options: TypewriterOptions = {}) {
  const { enabled = true, onDone } = options;

  const [visibleCount, setVisibleCount] = useState(() => (enabled ? 0 : text.length));
  const frameRef = useRef<number | null>(null);
  const doneRef = useRef(onDone);
  doneRef.current = onDone;

  useEffect(() => {
    if (!enabled) {
      setVisibleCount(text.length);
      return;
    }

    const prefersReduced =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || text.length === 0) {
      setVisibleCount(text.length);
      doneRef.current?.();
      return;
    }

    /*
     * Duration scales with length but stays bounded, so a three-line answer
     * feels alive and a thousand-word one doesn't hold the reader hostage.
     */
    const duration = Math.min(2600, Math.max(420, text.length * 6));
    const start = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      setVisibleCount(Math.floor(progress * text.length));

      if (progress < 1) {
        frameRef.current = requestAnimationFrame(step);
      } else {
        setVisibleCount(text.length);
        frameRef.current = null;
        doneRef.current?.();
      }
    };

    frameRef.current = requestAnimationFrame(step);

    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    };
  }, [text, enabled]);

  const skip = () => {
    if (frameRef.current !== null) {
      cancelAnimationFrame(frameRef.current);
      frameRef.current = null;
    }
    setVisibleCount(text.length);
    doneRef.current?.();
  };

  return {
    visible: text.slice(0, visibleCount),
    isRevealing: visibleCount < text.length,
    skip,
  };
}
