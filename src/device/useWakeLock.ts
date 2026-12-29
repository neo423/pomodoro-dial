import { useEffect } from 'react';

export function isWakeLockSupported(): boolean {
  return typeof navigator !== 'undefined' && 'wakeLock' in navigator;
}

/** Keeps the screen on while active. The browser drops the lock whenever the page is hidden. */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !isWakeLockSupported()) {
      return;
    }

    let released = false;
    let lock: WakeLockSentinel | null = null;

    const acquire = async () => {
      if (document.visibilityState !== 'visible' || (lock && !lock.released)) {
        return;
      }
      try {
        const next = await navigator.wakeLock.request('screen');
        if (released) {
          await next.release();
        } else {
          lock = next;
        }
      } catch {
        // Low battery or browser policy can refuse the lock; the timer is unaffected.
      }
    };

    void acquire();
    document.addEventListener('visibilitychange', acquire);
    return () => {
      released = true;
      document.removeEventListener('visibilitychange', acquire);
      void lock?.release().catch(() => undefined);
    };
  }, [active]);
}
