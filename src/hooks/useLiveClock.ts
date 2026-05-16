import { useEffect, useState } from 'react';

/** Returns a timestamp that updates on an interval while `active` is true. */
export function useLiveClock(active: boolean, intervalMs = 1000): number {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    if (!active) return;

    setNowMs(Date.now());
    const id = setInterval(() => setNowMs(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [active, intervalMs]);

  return nowMs;
}
