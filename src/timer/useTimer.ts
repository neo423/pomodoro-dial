import { useCallback, useEffect, useState } from 'react';
import { startAlarm, stopAlarm } from './alarm';
import { prepareCompletionAudio } from './audio';
import {
  advanceSession,
  createSession,
  editSessionMinutes,
  pauseSession,
  resetSession,
  restoreSession,
  selectPhase,
  serializeSession,
  SESSION_STORAGE_KEY,
  startSession,
  tickSession
} from './session';
import type { PomodoroSession } from './session';
import { DEFAULT_TONE } from './sounds';
import type { AlarmTone } from './sounds';
import { cancelTick, scheduleTick } from './ticker';
import { LAST_DURATION_STORAGE_KEY, readStoredMinutes } from './time';
import type { TimerPhase } from './timer.types';

export interface TimerController {
  session: PomodoroSession;
  start: () => void;
  pause: () => void;
  reset: () => void;
  acknowledge: () => void;
  startNext: () => void;
  setMinutes: (minutes: number) => void;
  setPhase: (phase: TimerPhase) => void;
}

function createInitialSession(): PomodoroSession {
  try {
    return (
      restoreSession(window.localStorage.getItem(SESSION_STORAGE_KEY)) ??
      createSession(
        readStoredMinutes(window.localStorage.getItem(LAST_DURATION_STORAGE_KEY)) ?? undefined
      )
    );
  } catch {
    return createSession();
  }
}

interface UseTimerOptions {
  soundEnabled?: boolean;
  vibrationEnabled?: boolean;
  tone?: AlarmTone;
}

export function useTimer(
  { soundEnabled = true, vibrationEnabled = false, tone = DEFAULT_TONE }: UseTimerOptions = {}
): TimerController {
  const [session, setSession] = useState<PomodoroSession>(createInitialSession);
  const { sound, volume, ignoreSilentMode } = tone;
  const { state, endAt, remainingMilliseconds } = session.timer;

  // While running, endAt fully describes the countdown, so storage is not rewritten every tick.
  const storedRemaining = state === 'running' ? null : remainingMilliseconds;
  useEffect(() => {
    try {
      window.localStorage.setItem(SESSION_STORAGE_KEY, serializeSession(session));
      window.localStorage.setItem(LAST_DURATION_STORAGE_KEY, String(session.durations.focus));
    } catch {
      // Timer operation remains available when storage is blocked or full.
    }
  }, [state, endAt, storedRemaining, session.phase, session.completedRounds, session.durations]);

  useEffect(() => {
    if (state !== 'running' || endAt === null) {
      return;
    }

    // One update per displayed second, aligned to the moment the readout changes.
    const scheduleNext = () => {
      const remaining = endAt - Date.now();
      scheduleTick(update, remaining > 0 ? remaining % 1_000 || 1_000 : 0);
    };
    const update = () => {
      setSession((current) => tickSession(current));
      if (endAt > Date.now()) {
        scheduleNext();
      }
    };

    scheduleNext();
    return cancelTick;
  }, [state, endAt]);

  useEffect(() => {
    const reconcile = () => {
      setSession((current) => tickSession(current));
    };
    document.addEventListener('visibilitychange', reconcile);
    window.addEventListener('pageshow', reconcile);
    return () => {
      document.removeEventListener('visibilitychange', reconcile);
      window.removeEventListener('pageshow', reconcile);
    };
  }, []);

  useEffect(() => {
    if (state === 'finished') {
      startAlarm({
        soundEnabled,
        vibrationEnabled,
        tone: { sound, volume, ignoreSilentMode }
      });
    } else {
      stopAlarm();
    }
  }, [state, soundEnabled, vibrationEnabled, sound, volume, ignoreSilentMode]);

  useEffect(() => () => stopAlarm(), []);

  const start = useCallback(() => {
    if (soundEnabled) {
      prepareCompletionAudio();
    }
    setSession((current) => startSession(current));
  }, [soundEnabled]);

  const pause = useCallback(() => {
    setSession((current) => pauseSession(current));
  }, []);

  const reset = useCallback(() => {
    setSession((current) => resetSession(current));
  }, []);

  const acknowledge = useCallback(() => {
    stopAlarm();
    setSession((current) => advanceSession(current));
  }, []);

  const startNext = useCallback(() => {
    stopAlarm();
    if (soundEnabled) {
      prepareCompletionAudio();
    }
    setSession((current) => startSession(advanceSession(current)));
  }, [soundEnabled]);

  const setMinutes = useCallback((minutes: number) => {
    setSession((current) => editSessionMinutes(current, minutes));
  }, []);

  const setPhase = useCallback((phase: TimerPhase) => {
    setSession((current) => selectPhase(current, phase));
  }, []);

  return { session, start, pause, reset, acknowledge, startNext, setMinutes, setPhase };
}
