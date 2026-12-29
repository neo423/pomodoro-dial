import { memo } from 'react';
import type { WakeLockStatus } from '../device/useWakeLock';
import { PHASE_LABELS, PHASE_PRESETS } from './phases';
import type { TimerPhase, TimerState } from './timer.types';

interface TimerPanelProps {
  state: TimerState;
  phase: TimerPhase;
  selectedMinutes: number;
  endAt: number | null;
  wakeLock: WakeLockStatus;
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
  wakeLock,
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
        {state === 'running' && (wakeLock === 'held' || wakeLock === 'blocked') ? (
          <p className="awake-status" data-status={wakeLock}>
            <svg viewBox="0 0 18 18" aria-hidden="true">
              {wakeLock === 'held' ? (
                <>
                  <circle cx="9" cy="9" r="2.8" />
                  <path d="M9 2.6v1.3M9 14.1v1.3M2.6 9h1.3M14.1 9h1.3M4.5 4.5l.9.9M12.6 12.6l.9.9M13.5 4.5l-.9.9M5.4 12.6l-.9.9" />
                </>
              ) : (
                <path d="M9 2.8 16 15H2zM9 7.4v3.4M9 12.9v.1" />
              )}
            </svg>
            {wakeLock === 'held' ? '螢幕保持開啟' : '無法保持螢幕開啟，可能會自動鎖定'}
          </p>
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
