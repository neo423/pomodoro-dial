/**
 * One-shot scheduler for the countdown.
 *
 * Browsers pause animation frames and throttle page timers in background tabs, which would delay
 * the completion alarm. A worker timer keeps running there, while a page timer covers browsers
 * that block workers. Whichever fires first wins.
 */
let worker: Worker | null | undefined;
let sequence = 0;
let pending: { id: number; callback: () => void; fallback: number } | null = null;

function fire(id: number): void {
  if (pending?.id !== id) {
    return;
  }
  const { callback } = pending;
  cancelTick();
  callback();
}

function getWorker(): Worker | null {
  if (worker === undefined) {
    try {
      worker =
        typeof Worker === 'undefined'
          ? null
          : new Worker(new URL('./ticker.worker.ts', import.meta.url), { type: 'module' });
      worker?.addEventListener('message', (event: MessageEvent<number>) => fire(event.data));
    } catch {
      worker = null;
    }
  }
  return worker;
}

export function scheduleTick(callback: () => void, delay: number): void {
  cancelTick();
  const id = ++sequence;
  pending = { id, callback, fallback: window.setTimeout(() => fire(id), delay) };
  getWorker()?.postMessage({ id, delay });
}

export function cancelTick(): void {
  if (pending) {
    window.clearTimeout(pending.fallback);
    pending = null;
    worker?.postMessage(null);
  }
}
