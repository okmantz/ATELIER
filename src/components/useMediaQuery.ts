import { useEffect, useState } from 'react';

/** Reactive `window.matchMedia` — used to pick desktop vs. phone layouts. */
export function useMediaQuery(query: string): boolean {
  const get = () => (typeof window !== 'undefined' && typeof window.matchMedia === 'function' ? window.matchMedia(query).matches : false);
  const [matches, setMatches] = useState(get);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setMatches(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return matches;
}

/** True on laptop / desktop widths, where ATELIER switches to a sidebar layout. */
export const useIsDesktop = () => useMediaQuery('(min-width: 960px)');
