import type { TimerPhase } from './timer.types';

export const PHASE_ORDER: readonly TimerPhase[] = ['focus', 'shortBreak', 'longBreak'];

export const PHASE_LABELS: Record<TimerPhase, string> = {
  focus: '專注',
  shortBreak: '短休息',
  longBreak: '長休息'
};

export const PHASE_PRESETS: Record<TimerPhase, readonly number[]> = {
  focus: [15, 25, 30, 45, 60],
  shortBreak: [3, 5, 10, 15],
  longBreak: [15, 20, 25, 30]
};
