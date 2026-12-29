export type TimerState = 'idle' | 'running' | 'paused' | 'finished';
export type TimerPhase = 'focus' | 'shortBreak' | 'longBreak';

export interface TimerSnapshot {
  state: TimerState;
  selectedMinutes: number;
  remainingMilliseconds: number;
  endAt: number | null;
}
