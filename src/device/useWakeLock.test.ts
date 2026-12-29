import { act, renderHook } from '@testing-library/react';
import { isWakeLockIneffective, useWakeLock } from './useWakeLock';

class FakeSentinel extends EventTarget {
  released = false;
  release = vi.fn(async () => {
    if (!this.released) {
      this.released = true;
      this.dispatchEvent(new Event('release'));
    }
  });
}

function stubWakeLock(request: () => Promise<FakeSentinel>) {
  const spy = vi.fn(request);
  Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: spy } });
  return spy;
}

function setVisibility(state: DocumentVisibilityState) {
  vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
}

const flush = () => act(async () => undefined);

describe('isWakeLockIneffective', () => {
  const iPhone = (version: string) =>
    `Mozilla/5.0 (iPhone; CPU iPhone OS ${version} like Mac OS X) AppleWebKit/605.1.15`;

  it.each([
    ['17_6', true, true],
    ['18_3_1', true, true],
    ['18_4', true, false],
    ['18_10', true, false],
    ['26_1', true, false],
    ['18_3_1', false, false]
  ])('iOS %s, Home Screen app %s: %s', (version, standalone, expected) => {
    expect(isWakeLockIneffective(iPhone(version), standalone)).toBe(expected);
  });

  it('leaves other systems alone', () => {
    expect(isWakeLockIneffective('Mozilla/5.0 (Linux; Android 15)', true)).toBe(false);
  });
});

describe('useWakeLock', () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'wakeLock');
    vi.restoreAllMocks();
  });

  it('holds one lock while active and releases it afterwards', async () => {
    const sentinel = new FakeSentinel();
    const request = stubWakeLock(async () => sentinel);
    const { result, rerender } = renderHook(({ active }) => useWakeLock(active), {
      initialProps: { active: true }
    });
    expect(result.current).toBe('pending');
    await flush();
    expect(result.current).toBe('held');

    act(() => void document.dispatchEvent(new Event('pointerup')));
    expect(request).toHaveBeenCalledTimes(1);

    rerender({ active: false });
    await flush();
    expect(sentinel.release).toHaveBeenCalledTimes(1);
    expect(result.current).toBe('inactive');
  });

  it('requests the lock again when the page returns', async () => {
    const sentinels = [new FakeSentinel(), new FakeSentinel()];
    let index = 0;
    const request = stubWakeLock(async () => sentinels[index++]!);
    const { result } = renderHook(() => useWakeLock(true));
    await flush();

    setVisibility('hidden');
    await act(async () => sentinels[0]!.release());
    expect(result.current).toBe('pending');

    setVisibility('visible');
    await act(async () => void document.dispatchEvent(new Event('visibilitychange')));
    expect(request).toHaveBeenCalledTimes(2);
    expect(result.current).toBe('held');
  });

  it('reports a refusal and tries again on the next tap', async () => {
    let refuse = true;
    stubWakeLock(async () => {
      if (refuse) {
        throw new DOMException('refused', 'NotAllowedError');
      }
      return new FakeSentinel();
    });
    const { result } = renderHook(() => useWakeLock(true));
    await flush();
    expect(result.current).toBe('blocked');

    refuse = false;
    await act(async () => void document.dispatchEvent(new Event('pointerup')));
    expect(result.current).toBe('held');
  });

  it('reports a lock the system takes away while the page is visible', async () => {
    const sentinel = new FakeSentinel();
    stubWakeLock(async () => sentinel);
    const { result } = renderHook(() => useWakeLock(true));
    await flush();
    await act(async () => sentinel.release());
    expect(result.current).toBe('blocked');
  });

  it('releases a lock that arrives after it is no longer needed', async () => {
    const sentinel = new FakeSentinel();
    let resolve!: (value: FakeSentinel) => void;
    stubWakeLock(() => new Promise((done) => (resolve = done)));
    const { unmount } = renderHook(() => useWakeLock(true));
    unmount();
    await act(async () => resolve(sentinel));
    expect(sentinel.release).toHaveBeenCalledTimes(1);
  });

  it('counts an unsupported browser as blocked only while active', () => {
    const { result, rerender } = renderHook(({ active }) => useWakeLock(active), {
      initialProps: { active: false }
    });
    expect(result.current).toBe('inactive');
    rerender({ active: true });
    expect(result.current).toBe('blocked');
  });
});
