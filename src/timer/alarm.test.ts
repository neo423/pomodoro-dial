import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAlarmController } from './alarm';

function createTestAlarm() {
  const audioStops: Array<ReturnType<typeof vi.fn>> = [];
  const playAlert = vi.fn(() => {
    const stop = vi.fn();
    audioStops.push(stop);
    return stop;
  });
  const vibrate = vi.fn();
  const stopVibration = vi.fn();
  const controller = createAlarmController({
    playAlert,
    vibrate,
    stopVibration,
    setTimer: (callback, delay) => window.setTimeout(callback, delay),
    clearTimer: (timer) => window.clearTimeout(timer)
  });

  return { controller, playAlert, audioStops, vibrate, stopVibration };
}

describe('Alarm lifecycle', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('repeats the alert beyond two cycles without duplicating the loop', () => {
    const { controller, playAlert } = createTestAlarm();

    controller.start({ soundEnabled: true, vibrationEnabled: false });
    controller.start({ soundEnabled: true, vibrationEnabled: false });
    expect(playAlert).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(2_200);
    expect(playAlert).toHaveBeenCalledTimes(2);

    vi.advanceTimersByTime(2_200);
    expect(playAlert).toHaveBeenCalledTimes(3);
  });

  it('stops the active audio, future cycles, vibration and active state', () => {
    const { controller, playAlert, audioStops, stopVibration } = createTestAlarm();

    controller.start({ soundEnabled: true, vibrationEnabled: true });
    vi.advanceTimersByTime(2_200);
    expect(audioStops[0]).toHaveBeenCalledTimes(1);

    controller.stop();
    expect(audioStops[1]).toHaveBeenCalledTimes(1);
    expect(stopVibration).toHaveBeenCalledTimes(1);
    expect(controller.isActive()).toBe(false);

    vi.advanceTimersByTime(6_600);
    expect(playAlert).toHaveBeenCalledTimes(2);
  });

  it('uses a short vibration pattern on every supported alarm cycle', () => {
    const { controller, vibrate } = createTestAlarm();

    controller.start({ soundEnabled: false, vibrationEnabled: true });
    expect(vibrate).toHaveBeenNthCalledWith(1, [220, 130, 220]);

    vi.advanceTimersByTime(2_200);
    expect(vibrate).toHaveBeenNthCalledWith(2, [220, 130, 220]);
  });

  it('turns finished audio off immediately without stopping vibration cycles', () => {
    const { controller, playAlert, audioStops, vibrate } = createTestAlarm();

    controller.start({ soundEnabled: true, vibrationEnabled: true });
    controller.start({ soundEnabled: false, vibrationEnabled: true });

    expect(audioStops[0]).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(2_200);
    expect(playAlert).toHaveBeenCalledTimes(1);
    expect(vibrate).toHaveBeenCalledTimes(2);
    expect(controller.isActive()).toBe(true);
  });

  it('restarts one cycle when sound is re-enabled and still keeps only one loop', () => {
    const { controller, playAlert } = createTestAlarm();

    controller.start({ soundEnabled: false, vibrationEnabled: false });
    controller.start({ soundEnabled: true, vibrationEnabled: false });
    expect(playAlert).toHaveBeenCalledTimes(1);

    controller.start({ soundEnabled: true, vibrationEnabled: false });
    vi.advanceTimersByTime(2_200);
    expect(playAlert).toHaveBeenCalledTimes(2);
  });

  it('stops and resumes vibration without interrupting or duplicating the sound loop', () => {
    const { controller, playAlert, vibrate, stopVibration } = createTestAlarm();

    controller.start({ soundEnabled: true, vibrationEnabled: true });
    controller.start({ soundEnabled: true, vibrationEnabled: false });
    expect(stopVibration).toHaveBeenCalledTimes(1);
    expect(vi.getTimerCount()).toBe(1);

    vi.advanceTimersByTime(2_200);
    expect(playAlert).toHaveBeenCalledTimes(2);
    expect(vibrate).toHaveBeenCalledTimes(1);

    controller.start({ soundEnabled: true, vibrationEnabled: true });
    expect(playAlert).toHaveBeenCalledTimes(3);
    expect(vibrate).toHaveBeenCalledTimes(2);
    expect(vi.getTimerCount()).toBe(1);

    vi.advanceTimersByTime(2_200);
    expect(playAlert).toHaveBeenCalledTimes(4);
    expect(vibrate).toHaveBeenCalledTimes(3);
    expect(vi.getTimerCount()).toBe(1);
  });
});
