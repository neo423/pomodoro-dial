export type TimerState = 'idle' | 'running' | 'paused' | 'finished';

export interface TimerSnapshot {
  state: TimerState;
  selectedMinutes: number;
  remainingMilliseconds: number;
  endAt: number | null;
}
