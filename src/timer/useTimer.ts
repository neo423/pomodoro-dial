import { useCallback, useEffect, useState } from 'react';
import { startAlarm, stopAlarm } from './alarm';
import { prepareCompletionAudio } from './audio';
import {
  acknowledgeFinished,
  createTimerSnapshot,
  editTimerDuration,
  pauseTimer,
  resetTimer,
  startTimer,
  tickTimer
} from './timerMachine';
import {
  DEFAULT_DURATION_MINUTES,
  LAST_DURATION_STORAGE_KEY,
  readStoredMinutes
} from './time';
import type { TimerSnapshot } from './timer.types';

export interface TimerController {
  snapshot: TimerSnapshot;
  start: () => void;
  pause: () => void;
  resume: () => void;
  reset: () => void;
  acknowledge: () => void;
  setMinutes: (minutes: number) => void;
}

function createInitialSnapshot(): TimerSnapshot {
  if (typeof window === 'undefined') {
    return createTimerSnapshot(DEFAULT_DURATION_MINUTES);
  }

  try {
    const stored = readStoredMinutes(window.localStorage.getItem(LAST_DURATION_STORAGE_KEY));
    return createTimerSnapshot(stored ?? DEFAULT_DURATION_MINUTES);
  } catch {
    return createTimerSnapshot(DEFAULT_DURATION_MINUTES);
  }
}

interface UseTimerOptions {
  soundEnabled?: boolean;
  vibrationEnabled?: boolean;
}

export function useTimer(
  { soundEnabled = true, vibrationEnabled = false }: UseTimerOptions = {}
): TimerController {
  const [snapshot, setSnapshot] = useState<TimerSnapshot>(createInitialSnapshot);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        LAST_DURATION_STORAGE_KEY,
        String(snapshot.selectedMinutes)
      );
    } catch {
      // Timer operation remains available when storage is blocked or full.
    }
  }, [snapshot.selectedMinutes]);

  useEffect(() => {
    if (snapshot.state !== 'running') {
      return;
    }

    const requestFrame =
      window.requestAnimationFrame?.bind(window) ??
      ((callback: FrameRequestCallback) =>
        window.setTimeout(() => callback(window.performance.now()), 16));
    const cancelFrame =
      window.cancelAnimationFrame?.bind(window) ?? ((frame: number) => window.clearTimeout(frame));
    let frame = 0;

    const update = () => {
      setSnapshot((current) => tickTimer(current));
      frame = requestFrame(update);
    };

    frame = requestFrame(update);
    return () => cancelFrame(frame);
  }, [snapshot.state, snapshot.endAt]);

  useEffect(() => {
    const reconcile = () => {
      setSnapshot((current) => tickTimer(current));
    };
    document.addEventListener('visibilitychange', reconcile);
    window.addEventListener('pageshow', reconcile);
    return () => {
      document.removeEventListener('visibilitychange', reconcile);
      window.removeEventListener('pageshow', reconcile);
    };
  }, []);

  useEffect(() => {
    if (snapshot.state === 'finished') {
      startAlarm({ soundEnabled, vibrationEnabled });
    } else {
      stopAlarm();
    }
  }, [snapshot.state, soundEnabled, vibrationEnabled]);

  useEffect(() => () => stopAlarm(), []);

  const begin = useCallback(() => {
    if (soundEnabled) {
      prepareCompletionAudio();
    }
    setSnapshot((current) => startTimer(current));
  }, [soundEnabled]);

  const pause = useCallback(() => {
    setSnapshot((current) => pauseTimer(current));
  }, []);

  const reset = useCallback(() => {
    stopAlarm();
    setSnapshot((current) => resetTimer(current));
  }, []);

  const acknowledge = useCallback(() => {
    stopAlarm();
    setSnapshot((current) => acknowledgeFinished(current));
  }, []);

  const setMinutes = useCallback((minutes: number) => {
    setSnapshot((current) => editTimerDuration(current, minutes));
  }, []);

  return {
    snapshot,
    start: begin,
    pause,
    resume: begin,
    reset,
    acknowledge,
    setMinutes
  };
}
