async function importFreshAudioModule() {
  vi.resetModules();
  return import('./audio');
}

describe('completion audio progressive enhancement', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('does not block timer actions when AudioContext construction is rejected', async () => {
    let constructions = 0;
    class ThrowingAudioContext {
      constructor() {
        constructions += 1;
        throw new Error('audio permission denied');
      }
    }
    vi.stubGlobal('AudioContext', ThrowingAudioContext);
    const { playCompletionChime, prepareCompletionAudio } = await importFreshAudioModule();

    expect(() => prepareCompletionAudio()).not.toThrow();
    expect(() => playCompletionChime()).not.toThrow();
    expect(() => playCompletionChime()).not.toThrow();
    expect(constructions).toBe(1);

    expect(() => prepareCompletionAudio()).not.toThrow();
    expect(constructions).toBe(2);
  });

  it('handles both synchronous and asynchronous resume failures', async () => {
    let rejectionWasHandled = false;
    const rejectedResume = {
      catch: () => {
        rejectionWasHandled = true;
        return rejectedResume;
      }
    };

    class ResumeFailingAudioContext {
      state = 'suspended';
      resume = vi
        .fn()
        .mockImplementationOnce(() => {
          throw new Error('synchronous resume failure');
        })
        .mockImplementationOnce(() => rejectedResume);
    }
    vi.stubGlobal('AudioContext', ResumeFailingAudioContext);
    const { playCompletionChime, prepareCompletionAudio } = await importFreshAudioModule();

    expect(() => prepareCompletionAudio()).not.toThrow();
    expect(() => playCompletionChime()).not.toThrow();
    expect(rejectionWasHandled).toBe(true);
  });

  it('does not break the finished state when audio node creation fails', async () => {
    class NodeFailingAudioContext {
      state = 'running';
      currentTime = 0;
      createGain() {
        throw new Error('audio device unavailable');
      }
    }
    vi.stubGlobal('AudioContext', NodeFailingAudioContext);
    const { playCompletionChime } = await importFreshAudioModule();

    expect(() => playCompletionChime()).not.toThrow();
  });

  it('reuses one AudioContext across repeated alert cycles', async () => {
    let constructions = 0;

    class ReusableAudioContext {
      state = 'running';
      currentTime = 0;
      destination = {};

      constructor() {
        constructions += 1;
      }

      createGain() {
        return {
          gain: {
            setValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn()
          },
          connect: vi.fn(),
          disconnect: vi.fn()
        };
      }

      createDynamicsCompressor() {
        return { connect: vi.fn(), disconnect: vi.fn() };
      }

      createOscillator() {
        return {
          type: 'sine',
          frequency: { setValueAtTime: vi.fn() },
          connect: vi.fn(),
          disconnect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn()
        };
      }
    }

    vi.stubGlobal('AudioContext', ReusableAudioContext);
    const { playCompletionChime, prepareCompletionAudio } = await importFreshAudioModule();

    prepareCompletionAudio();
    playCompletionChime();
    playCompletionChime();

    expect(constructions).toBe(1);
  });

  it('returns an idempotent cleanup that stops and disconnects every active node', async () => {
    const gains: Array<{
      connect: ReturnType<typeof vi.fn>;
      disconnect: ReturnType<typeof vi.fn>;
    }> = [];
    const oscillators: Array<{
      stop: ReturnType<typeof vi.fn>;
      disconnect: ReturnType<typeof vi.fn>;
    }> = [];

    class CancellableAudioContext {
      state = 'running';
      currentTime = 0;
      destination = {};

      createGain() {
        const gain = {
          gain: {
            setValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn()
          },
          connect: vi.fn(),
          disconnect: vi.fn()
        };
        gains.push(gain);
        return gain;
      }

      createDynamicsCompressor() {
        return { connect: vi.fn(), disconnect: vi.fn() };
      }

      createOscillator() {
        const oscillator = {
          type: 'sine',
          frequency: { setValueAtTime: vi.fn() },
          connect: vi.fn(),
          disconnect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn()
        };
        oscillators.push(oscillator);
        return oscillator;
      }
    }

    vi.stubGlobal('AudioContext', CancellableAudioContext);
    const { playCompletionChime } = await importFreshAudioModule();

    const stopChime = playCompletionChime();
    expect(stopChime).toEqual(expect.any(Function));

    stopChime();
    stopChime();

    expect(oscillators.length).toBeGreaterThan(0);
    // One envelope per oscillator, plus the master volume.
    expect(gains).toHaveLength(oscillators.length + 1);
    for (const oscillator of oscillators) {
      expect(oscillator.stop).toHaveBeenCalledTimes(2);
      expect(oscillator.disconnect).toHaveBeenCalledTimes(1);
    }
    for (const gain of gains) {
      expect(gain.disconnect).toHaveBeenCalledTimes(1);
    }
  });

  it('overrides the silent switch only while the alarm needs it', async () => {
    const audioSession = { type: 'auto' };
    vi.stubGlobal('navigator', { ...window.navigator, audioSession });
    vi.stubGlobal(
      'AudioContext',
      class {
        state = 'running';
      }
    );
    const { playCompletionChime, prepareCompletionAudio, releaseAudioSession } =
      await importFreshAudioModule();

    prepareCompletionAudio();
    expect(audioSession.type).toBe('auto');
    playCompletionChime({ sound: 'bell', volume: 80, ignoreSilentMode: true });
    expect(audioSession.type).toBe('playback');
    releaseAudioSession();
    expect(audioSession.type).toBe('auto');
  });
});
