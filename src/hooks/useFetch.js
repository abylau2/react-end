import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Generic async data hook with loading / error / data states.
 * - aborts the previous request when inputs change
 * - ignores responses that arrive out of order (a request id guards every state update)
 * - keeps the last good data while a new request is loading, so lists don't flash empty
 *
 * @param {(signal: AbortSignal) => Promise<any>} fetcher
 * @param {any[]} deps  re-run when these change; pass a stable key to avoid duplicate requests
 * @param {{ enabled?: boolean }} [options]
 */
export function useFetch(fetcher, deps, { enabled = true } = {}) {
  const [state, setState] = useState({ data: null, error: null, loading: enabled });
  const requestId = useRef(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const run = useCallback(() => {
    const id = ++requestId.current;
    const controller = new AbortController();
    setState((s) => ({ ...s, loading: true, error: null }));
    fetcherRef.current(controller.signal).then(
      (data) => { if (id === requestId.current) setState({ data, error: null, loading: false }); },
      (error) => {
        if (error?.name === 'AbortError' || id !== requestId.current) return;
        setState((s) => ({ ...s, error, loading: false }));
      }
    );
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    if (!enabled) { setState((s) => ({ ...s, loading: false })); return undefined; }
    return run();
  }, [run, enabled]);

  const reload = useCallback(() => { run(); }, [run]);
  return { ...state, reload };
}
