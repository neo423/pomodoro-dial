import { stopVibration, vibrateIfSupported } from '../device/vibration';
import { playCompletionChime, releaseAudioSession, stopSoundPreview } from './audio';
import type { AlarmTone } from './sounds';

export interface AlarmOptions {
  soundEnabled: boolean;
  vibrationEnabled: boolean;
  tone?: AlarmTone;
}

export interface AlarmDependencies {
  playAlert: (tone?: AlarmTone) => () => void;
  vibrate: (pattern: number[]) => void;
  stopVibration: () => void;
  setTimer: (callback: () => void, delay: number) => number;
  clearTimer: (timer: number) => void;
}

export interface AlarmController {
  start: (options: AlarmOptions) => void;
  stop: () => void;
  isActive: () => boolean;
}

const ALARM_CYCLE_MILLISECONDS = 2_200;
const ALARM_VIBRATION_PATTERN = [220, 130, 220];

function isSameTone(left?: AlarmTone, right?: AlarmTone): boolean {
  return (
    left?.sound === right?.sound &&
    left?.volume === right?.volume &&
    left?.ignoreSilentMode === right?.ignoreSilentMode
  );
}

export function createAlarmController(dependencies: AlarmDependencies): AlarmController {
  let active = false;
  let options: AlarmOptions = { soundEnabled: false, vibrationEnabled: false };
  let cycleTimer: number | null = null;
  let stopActiveAudio: (() => void) | null = null;

  const clearCycleTimer = () => {
    if (cycleTimer !== null) {
      dependencies.clearTimer(cycleTimer);
      cycleTimer = null;
    }
  };

  const stopAudio = () => {
    stopActiveAudio?.();
    stopActiveAudio = null;
  };

  const hasActiveOutput = () => options.soundEnabled || options.vibrationEnabled;

  const runCycle = () => {
    if (!active || !hasActiveOutput()) {
      cycleTimer = null;
      return;
    }

    stopAudio();
    if (options.soundEnabled) {
      stopActiveAudio = dependencies.playAlert(options.tone);
    }
    if (options.vibrationEnabled) {
      dependencies.vibrate([...ALARM_VIBRATION_PATTERN]);
    }

    cycleTimer = dependencies.setTimer(runCycle, ALARM_CYCLE_MILLISECONDS);
  };

  return {
    start: (nextOptions) => {
      if (!active) {
        active = true;
        options = nextOptions;
        runCycle();
        return;
      }

      const toneChanged = !isSameTone(options.tone, nextOptions.tone);
      if (
        !toneChanged &&
        options.soundEnabled === nextOptions.soundEnabled &&
        options.vibrationEnabled === nextOptions.vibrationEnabled
      ) {
        return;
      }

      const soundStarted = !options.soundEnabled && nextOptions.soundEnabled;
      const vibrationStarted = !options.vibrationEnabled && nextOptions.vibrationEnabled;
      options = nextOptions;

      if (!options.soundEnabled) {
        stopAudio();
      }
      if (!options.vibrationEnabled) {
        dependencies.stopVibration();
      }

      if (!hasActiveOutput()) {
        clearCycleTimer();
      } else if (soundStarted || vibrationStarted || (toneChanged && options.soundEnabled) || cycleTimer === null) {
        clearCycleTimer();
        runCycle();
      }
    },
    stop: () => {
      if (!active) {
        return;
      }

      active = false;
      clearCycleTimer();
      stopAudio();
      dependencies.stopVibration();
      options = { soundEnabled: false, vibrationEnabled: false };
    },
    isActive: () => active
  };
}

const sharedAlarmController = createAlarmController({
  playAlert: (tone) => playCompletionChime(tone),
  vibrate: (pattern) => vibrateIfSupported(pattern),
  stopVibration,
  setTimer: (callback, delay) => window.setTimeout(callback, delay),
  clearTimer: (timer) => window.clearTimeout(timer)
});

export function startAlarm(options: AlarmOptions): void {
  stopSoundPreview();
  sharedAlarmController.start(options);
}

export function stopAlarm(): void {
  if (sharedAlarmController.isActive()) {
    sharedAlarmController.stop();
    releaseAudioSession();
  }
}
