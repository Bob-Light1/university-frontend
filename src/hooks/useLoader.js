/**
 * @file useLoader.js
 * @description Runs an async loader whenever its identity changes and exposes
 * { data, loading, error, reload }.
 *
 * `loading` is derived — the last settled result belongs to an older loader —
 * instead of being set at the start of the request. Setting it synchronously
 * inside the effect is what react-hooks/set-state-in-effect refuses (an extra
 * render per request); deriving it also means a slow response to an older
 * loader can never overwrite the newer one (each run ignores itself once
 * superseded).
 *
 * The previous data stays visible while the next load runs, and after a
 * failure, as the hand-written fetch effects it replaces did.
 *
 * @template T
 * @param {(() => Promise<T>) | null} load — memoized (useCallback/useMemo):
 *   a new identity starts a new load; `null` means there is nothing to load.
 * @param {T} initial — data before the first load settles, and while `load` is null.
 * @returns {{ data: T, loading: boolean, error: unknown, reload: () => void }}
 */
import { useCallback, useEffect, useState } from 'react';

export default function useLoader(load, initial) {
  const [run, setRun] = useState(0);
  const [settled, setSettled] = useState({ load: null, run: -1, data: initial, error: null });

  useEffect(() => {
    if (!load) return undefined;
    let superseded = false;
    load().then(
      (data) => { if (!superseded) setSettled({ load, run, data, error: null }); },
      (error) => { if (!superseded) setSettled((previous) => ({ load, run, data: previous.data, error })); },
    );
    return () => { superseded = true; };
  }, [load, run]);

  const reload = useCallback(() => setRun((value) => value + 1), []);

  if (!load) return { data: initial, loading: false, error: null, reload };
  const loading = settled.load !== load || settled.run !== run;
  return { data: settled.data, loading, error: loading ? null : settled.error, reload };
}
