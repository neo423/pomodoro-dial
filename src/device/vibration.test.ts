import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  isVibrationSupported,
  stopVibration,
  vibrateIfSupported
} from './vibration';

describe('Vibration capability', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reports unsupported and never attempts vibration without the API', () => {
    vi.stubGlobal('navigator', { vibrate: undefined });

    expect(isVibrationSupported()).toBe(false);
    expect(() => vibrateIfSupported([220, 130, 220])).not.toThrow();
    expect(() => stopVibration()).not.toThrow();
  });

  it('uses the browser capability for alert patterns and explicit stop', () => {
    const vibrate = vi.fn(() => true);
    vi.stubGlobal('navigator', { vibrate });

    expect(isVibrationSupported()).toBe(true);
    vibrateIfSupported([220, 130, 220]);
    stopVibration();

    expect(vibrate).toHaveBeenNthCalledWith(1, [220, 130, 220]);
    expect(vibrate).toHaveBeenNthCalledWith(2, 0);
  });

  it('keeps vibration as progressive enhancement when the browser throws', () => {
    vi.stubGlobal('navigator', {
      vibrate: () => {
        throw new Error('vibration unavailable');
      }
    });

    expect(() => vibrateIfSupported(4)).not.toThrow();
    expect(() => stopVibration()).not.toThrow();
  });
});
