import { clampMinutes, minutesToMilliseconds } from './time';
import type { TimerSnapshot } from './timer.types';

export function createTimerSnapshot(minutes: number): TimerSnapshot {
  const selectedMinutes = clampMinutes(minutes);
  return {
    state: 'idle',
    selectedMinutes,
    remainingMilliseconds: minutesToMilliseconds(selectedMinutes),
    endAt: null
  };
}

export function startTimer(snapshot: TimerSnapshot, now = Date.now()): TimerSnapshot {
  if (snapshot.state !== 'idle' && snapshot.state !== 'paused') {
    return snapshot;
  }

  return {
    ...snapshot,
    state: 'running',
    endAt: now + snapshot.remainingMilliseconds
  };
}

export function tickTimer(snapshot: TimerSnapshot, now = Date.now()): TimerSnapshot {
  if (snapshot.state !== 'running' || snapshot.endAt === null) {
    return snapshot;
  }

  const remainingMilliseconds = Math.max(0, snapshot.endAt - now);
  if (remainingMilliseconds === 0) {
    return {
      ...snapshot,
      state: 'finished',
      remainingMilliseconds: 0,
      endAt: null
    };
  }

  return {
    ...snapshot,
    remainingMilliseconds
  };
}

export function pauseTimer(snapshot: TimerSnapshot, now = Date.now()): TimerSnapshot {
  const current = tickTimer(snapshot, now);
  if (current.state !== 'running') {
    return current;
  }

  return {
    ...current,
    state: 'paused',
    endAt: null
  };
}

export function editTimerDuration(snapshot: TimerSnapshot, minutes: number): TimerSnapshot {
  if (snapshot.state !== 'idle' && snapshot.state !== 'paused') {
    return snapshot;
  }

  const selectedMinutes = clampMinutes(minutes);
  return {
    ...snapshot,
    selectedMinutes,
    remainingMilliseconds: minutesToMilliseconds(selectedMinutes),
    endAt: null
  };
}

export function resetTimer(snapshot: TimerSnapshot): TimerSnapshot {
  return createTimerSnapshot(snapshot.selectedMinutes);
}

export function acknowledgeFinished(snapshot: TimerSnapshot): TimerSnapshot {
  return snapshot.state === 'finished' ? createTimerSnapshot(snapshot.selectedMinutes) : snapshot;
}
