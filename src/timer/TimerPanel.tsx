import { memo } from 'react';
import { PHASE_LABELS, PHASE_PRESETS } from './phases';
import type { TimerPhase, TimerState } from './timer.types';

interface TimerPanelProps {
  state: TimerState;
  phase: TimerPhase;
  selectedMinutes: number;
  endAt: number | null;
  upcomingPhase: TimerPhase;
  upcomingMinutes: number;
  onPresetChange: (minutes: number) => void;
  onReset: () => void;
  onStartNext: () => void;
}

const clock = new Intl.DateTimeFormat('zh-Hant', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23'
});

function statusText(state: TimerState, phase: TimerPhase, endAt: number | null): string {
  if (state === 'running') {
    return endAt === null ? '' : `預計 ${clock.format(endAt)} 結束`;
  }
  if (state === 'paused') {
    return '已暫停，可轉動圓盤調整時間';
  }
  if (state === 'finished') {
    return phase === 'focus' ? '這一輪專注完成了' : '休息結束了';
  }
  return '點擊刻度或拖曳外圈設定時間';
}

export const TimerPanel = memo(function TimerPanel({
  state,
  phase,
  selectedMinutes,
  endAt,
  upcomingPhase,
  upcomingMinutes,
  onPresetChange,
  onReset,
  onStartNext
}: TimerPanelProps) {
  return (
    <div className="timer-panel">
      <p className="timer-panel__status">{statusText(state, phase, endAt)}</p>
      <div className="timer-panel__actions">
        {state === 'idle' ? (
          <div className="preset-group" aria-label="快速時間" role="group">
            {PHASE_PRESETS[phase].map((minutes) => (
              <button
                className="preset-button"
                type="button"
                key={minutes}
                aria-label={`設定 ${minutes} 分鐘`}
                aria-pressed={selectedMinutes === minutes}
                onClick={() => onPresetChange(minutes)}
              >
                {minutes}
              </button>
            ))}
          </div>
        ) : null}
        {state === 'paused' ? (
          <button className="pill-button" type="button" aria-label="重設計時器" onClick={onReset}>
            重設
          </button>
        ) : null}
        {state === 'finished' ? (
          <button
            className="pill-button pill-button--primary"
            type="button"
            data-phase={upcomingPhase}
            onClick={onStartNext}
          >
            開始{PHASE_LABELS[upcomingPhase]} {upcomingMinutes} 分鐘
          </button>
        ) : null}
      </div>
    </div>
  );
});
