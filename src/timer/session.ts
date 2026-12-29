import {
  createTimerSnapshot,
  editTimerDuration,
  pauseTimer,
  resetTimer,
  startTimer,
  tickTimer
} from './timerMachine';
import { localDay, parseHistory, recordFocus } from './history';
import type { FocusHistory } from './history';
import { DEFAULT_DURATION_MINUTES, MAX_DURATION_MINUTES } from './time';
import type { TimerPhase, TimerSnapshot, TimerState } from './timer.types';

export const SESSION_STORAGE_KEY = 'pomodoroDial.session.v1';
export const FOCUS_ROUNDS_PER_SET = 4;

/** A countdown that ended longer ago than this is closed quietly instead of ringing on launch. */
const STALE_FINISH_MILLISECONDS = 10 * 60_000;

export type PhaseDurations = Record<TimerPhase, number>;

export interface PomodoroSession {
  phase: TimerPhase;
  /** Focus rounds finished in the current set, 0 to FOCUS_ROUNDS_PER_SET. */
  completedRounds: number;
  durations: PhaseDurations;
  history: FocusHistory;
  timer: TimerSnapshot;
}

export const DEFAULT_DURATIONS: PhaseDurations = {
  focus: DEFAULT_DURATION_MINUTES,
  shortBreak: 5,
  longBreak: 15
};

export function createSession(focusMinutes = DEFAULT_DURATION_MINUTES): PomodoroSession {
  const timer = createTimerSnapshot(focusMinutes);
  return {
    phase: 'focus',
    completedRounds: 0,
    durations: { ...DEFAULT_DURATIONS, focus: timer.selectedMinutes },
    history: {},
    timer
  };
}

export function nextPhase(session: PomodoroSession): TimerPhase {
  if (session.phase !== 'focus') {
    return 'focus';
  }
  return session.completedRounds >= FOCUS_ROUNDS_PER_SET ? 'longBreak' : 'shortBreak';
}

/** Applies a timer transition and counts the focus round exactly once, when it finishes. */
function withTimer(session: PomodoroSession, timer: TimerSnapshot): PomodoroSession {
  if (timer === session.timer) {
    return session;
  }

  const justFinished = timer.state === 'finished' && session.timer.state !== 'finished';
  if (!justFinished || session.phase !== 'focus') {
    return { ...session, timer };
  }

  const roundsInSet =
    session.completedRounds >= FOCUS_ROUNDS_PER_SET ? 0 : session.completedRounds;
  return {
    ...session,
    timer,
    completedRounds: roundsInSet + 1,
    history: recordFocus(
      session.history,
      session.timer.endAt ?? Date.now(),
      session.timer.selectedMinutes
    )
  };
}

export function startSession(session: PomodoroSession, now = Date.now()): PomodoroSession {
  return withTimer(session, startTimer(session.timer, now));
}

export function tickSession(session: PomodoroSession, now = Date.now()): PomodoroSession {
  return withTimer(session, tickTimer(session.timer, now));
}

export function pauseSession(session: PomodoroSession, now = Date.now()): PomodoroSession {
  return withTimer(session, pauseTimer(session.timer, now));
}

export function resetSession(session: PomodoroSession): PomodoroSession {
  return withTimer(session, resetTimer(session.timer));
}

export function editSessionMinutes(session: PomodoroSession, minutes: number): PomodoroSession {
  const timer = editTimerDuration(session.timer, minutes);
  if (timer === session.timer) {
    return session;
  }
  return {
    ...session,
    timer,
    durations: { ...session.durations, [session.phase]: timer.selectedMinutes }
  };
}

export function selectPhase(session: PomodoroSession, phase: TimerPhase): PomodoroSession {
  if (session.timer.state !== 'idle' || session.phase === phase) {
    return session;
  }
  return { ...session, phase, timer: createTimerSnapshot(session.durations[phase]) };
}

/** Closes a finished countdown and lines up the following phase, ready to start. */
export function advanceSession(session: PomodoroSession): PomodoroSession {
  if (session.timer.state !== 'finished') {
    return session;
  }
  const phase = nextPhase(session);
  return {
    ...session,
    phase,
    completedRounds: session.phase === 'longBreak' ? 0 : session.completedRounds,
    timer: createTimerSnapshot(session.durations[phase])
  };
}

export function serializeSession(session: PomodoroSession, now = Date.now()): string {
  return JSON.stringify({ ...session, day: localDay(now) });
}

const PHASES: readonly TimerPhase[] = ['focus', 'shortBreak', 'longBreak'];
const STATES: readonly TimerState[] = ['idle', 'running', 'paused', 'finished'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isWholeMinutes(value: unknown): value is number {
  return (
    Number.isInteger(value) && (value as number) >= 1 && (value as number) <= MAX_DURATION_MINUTES
  );
}

function parseTimer(value: unknown): TimerSnapshot | null {
  if (!isRecord(value)) {
    return null;
  }
  const { state, selectedMinutes, remainingMilliseconds, endAt } = value;
  if (
    !STATES.includes(state as TimerState) ||
    !isWholeMinutes(selectedMinutes) ||
    typeof remainingMilliseconds !== 'number' ||
    !(remainingMilliseconds >= 0 && remainingMilliseconds <= MAX_DURATION_MINUTES * 60_000) ||
    (state === 'running' ? !Number.isFinite(endAt) : endAt !== null)
  ) {
    return null;
  }
  return {
    state: state as TimerState,
    selectedMinutes,
    remainingMilliseconds,
    endAt: endAt as number | null
  };
}

/** Rebuilds a stored session, catching up on time that passed while the app was closed. */
export function restoreSession(value: string | null, now = Date.now()): PomodoroSession | null {
  if (!value) {
    return null;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return null;
  }

  if (!isRecord(parsed) || !isRecord(parsed.durations)) {
    return null;
  }
  const timer = parseTimer(parsed.timer);
  const { phase, completedRounds, durations } = parsed;
  if (
    timer === null ||
    !PHASES.includes(phase as TimerPhase) ||
    !Number.isInteger(completedRounds) ||
    (completedRounds as number) < 0 ||
    (completedRounds as number) > FOCUS_ROUNDS_PER_SET ||
    !PHASES.every((key) => isWholeMinutes(durations[key]))
  ) {
    return null;
  }

  const stored: PomodoroSession = {
    phase: phase as TimerPhase,
    completedRounds: completedRounds as number,
    durations: {
      focus: durations.focus as number,
      shortBreak: durations.shortBreak as number,
      longBreak: durations.longBreak as number
    },
    history: parseHistory(parsed.history),
    timer
  };

  let session = stored;
  if (timer.state === 'running' && timer.endAt !== null) {
    if (timer.endAt - now > MAX_DURATION_MINUTES * 60_000) {
      // The device clock moved backwards; the stored deadline is no longer meaningful.
      session = resetSession(stored);
    } else {
      session = tickSession(stored, now);
      if (now - timer.endAt > STALE_FINISH_MILLISECONDS) {
        session = advanceSession(session);
      }
    }
  } else if (timer.state === 'finished') {
    session = advanceSession(stored);
  }

  const isNewDay = parsed.day !== localDay(now);
  if (isNewDay && session.timer.state === 'idle') {
    return {
      ...session,
      phase: 'focus',
      completedRounds: 0,
      timer: createTimerSnapshot(session.durations.focus)
    };
  }
  return session;
}
