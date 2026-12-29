import { useEffect, useState } from 'react';

/** `pending` covers the moment before the browser answers, so nothing is claimed too early. */
export type WakeLockStatus = 'inactive' | 'pending' | 'held' | 'blocked';

export function isWakeLockSupported(): boolean {
  return typeof navigator !== 'undefined' && 'wakeLock' in navigator;
}

/**
 * Before iOS 18.4, Home Screen apps are granted a lock that does nothing (WebKit bug 254545),
 * so its success cannot be believed.
 */
export function isWakeLockIneffective(
  userAgent = navigator.userAgent,
  standalone = 'standalone' in navigator && navigator.standalone === true
): boolean {
  const version = /(?:iPhone|iPad|iPod).*? OS (\d+)_(\d+)/.exec(userAgent);
  if (!standalone || !version) {
    return false;
  }
  const [major, minor] = [Number(version[1]), Number(version[2])];
  return major < 18 || (major === 18 && minor < 4);
}

/** Keeps the screen on while active, and reports whether the browser actually agreed to. */
export function useWakeLock(active: boolean): WakeLockStatus {
  const [status, setStatus] = useState<WakeLockStatus>('pending');
  const supported = isWakeLockSupported() && !isWakeLockIneffective();

  useEffect(() => {
    if (!active || !supported) {
      return;
    }

    let disposed = false;
    let lock: WakeLockSentinel | null = null;
    const isHeld = () => lock !== null && !lock.released;

    const acquire = async () => {
      if (document.visibilityState !== 'visible' || isHeld()) {
        return;
      }
      try {
        const next = await navigator.wakeLock.request('screen');
        if (disposed || isHeld()) {
          await next.release();
          return;
        }
        lock = next;
        setStatus('held');
        next.addEventListener('release', () => {
          if (!disposed && lock === next) {
            lock = null;
            // Hiding the page always drops the lock; it is requested again on return.
            setStatus(document.visibilityState === 'visible' ? 'blocked' : 'pending');
          }
        });
      } catch {
        // Low battery or browser policy can refuse the lock; the timer is unaffected.
        if (!disposed && !isHeld()) {
          setStatus('blocked');
        }
      }
    };

    void acquire();
    document.addEventListener('visibilitychange', acquire);
    // Safari can insist on a user gesture, so every tap is another chance to get the lock.
    document.addEventListener('pointerup', acquire);
    return () => {
      disposed = true;
      document.removeEventListener('visibilitychange', acquire);
      document.removeEventListener('pointerup', acquire);
      void lock?.release().catch(() => undefined);
      setStatus('pending');
    };
  }, [active, supported]);

  if (!active) {
    return 'inactive';
  }
  return supported ? status : 'blocked';
}
