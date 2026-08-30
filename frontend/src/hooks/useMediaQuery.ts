import { useEffect, useState } from 'react';

/** Tracks a CSS media query. Used to switch the sidebar between rail and drawer. */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (!window.matchMedia) return;
    const list = window.matchMedia(query);
    setMatches(list.matches);

    const handleChange = (event: MediaQueryListEvent) => setMatches(event.matches);
    list.addEventListener('change', handleChange);
    return () => list.removeEventListener('change', handleChange);
  }, [query]);

  return matches;
}

/** Tailwind's `lg` breakpoint — the point where the persistent sidebar appears. */
export function useIsDesktop(): boolean {
  return useMediaQuery('(min-width: 1024px)');
}
