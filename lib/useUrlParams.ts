'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';

const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener('popstate', listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('popstate', listener);
  };
}

const snapshot = () => window.location.search;

/**
 * Page filters kept in the query string, so a filtered view can be shared or
 * linked to. Changes replace the history entry rather than adding one.
 */
export function useUrlParams() {
  const search = useSyncExternalStore(subscribe, snapshot, () => '');
  const params = useMemo(() => new URLSearchParams(search), [search]);

  const set = useCallback((change: Record<string, string | null>) => {
    const next = new URLSearchParams(window.location.search);
    for (const [key, value] of Object.entries(change)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const query = next.toString();
    window.history.replaceState(window.history.state, '', `${window.location.pathname}${query ? `?${query}` : ''}${window.location.hash}`);
    listeners.forEach((listener) => listener());
  }, []);

  return [params, set] as const;
}
