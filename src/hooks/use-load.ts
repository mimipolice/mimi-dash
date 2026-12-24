import { useCallback, useEffect, useRef, useState } from "react";

/** Reads one address. The last answer stays while a newer one is on its way. */
export function useLoad<T>(url: string | null, read: (r: Response) => Promise<T> = (r) => r.json()) {
  const [state, setState] = useState<{ data: T | null; failed: boolean; busy: boolean }>({
    data: null,
    failed: false,
    busy: true,
  });
  const how = useRef(read);
  how.current = read;
  const [turn, setTurn] = useState(0);

  useEffect(() => {
    if (!url) return;
    const stop = new AbortController();
    setState((s) => ({ ...s, busy: true }));
    fetch(url, { signal: stop.signal })
      .then(async (r) => {
        if (!r.ok) throw new Error(String(r.status));
        return how.current(r);
      })
      .then(
        (data) => setState({ data, failed: false, busy: false }),
        () => !stop.signal.aborted && setState((s) => ({ ...s, failed: true, busy: false }))
      );
    return () => stop.abort();
  }, [url, turn]);

  const again = useCallback(() => setTurn((n) => n + 1), []);
  return { ...state, again };
}
