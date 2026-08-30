import { useEffect, useState } from 'react';

/**
 * Delays propagating a fast-changing value (typing in a search box) so it can be
 * used as part of a query key without firing a request per keystroke.
 */
export function useDebouncedValue<T>(value: T, delayMs = 350): T {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(value), delayMs);
    return () => window.clearTimeout(timer);
  }, [value, delayMs]);

  return debounced;
}
