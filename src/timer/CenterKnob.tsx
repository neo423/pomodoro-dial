import type { TimerState } from './timer.types';
import { formatRemainingTime } from './time';

interface CenterKnobProps {
  state: TimerState;
  selectedMinutes: number;
  remainingMilliseconds: number;
  onAction: () => void;
}

const actionLabels: Record<TimerState, string> = {
  idle: '開始',
  running: '暫停',
  paused: '繼續',
  finished: '關閉'
};

const ariaLabels: Record<TimerState, string> = {
  idle: '開始倒數',
  running: '暫停倒數',
  paused: '繼續倒數',
  finished: '關閉完成提醒'
};

export function CenterKnob({
  state,
  selectedMinutes,
  remainingMilliseconds,
  onAction
}: CenterKnobProps) {
  const isIdle = state === 'idle';
  const isFinished = state === 'finished';

  return (
    <button
      className="center-knob"
      type="button"
      aria-label={ariaLabels[state]}
      onClick={onAction}
    >
      <span className="center-knob__content">
        {isFinished ? (
          <>
            <span className="center-knob__finish-mark" aria-hidden="true" />
            <span className="center-knob__finished">完成</span>
            <span className="center-knob__divider" aria-hidden="true" />
            <span className="center-knob__action">{actionLabels.finished}</span>
          </>
        ) : (
          <>
            <span className={`center-knob__value ${isIdle ? '' : 'center-knob__value--time'}`}>
              {isIdle ? selectedMinutes : formatRemainingTime(remainingMilliseconds)}
            </span>
            {isIdle ? <span className="center-knob__unit">分鐘</span> : null}
            <span className="center-knob__divider" aria-hidden="true" />
            <span className="center-knob__action">{actionLabels[state]}</span>
          </>
        )}
      </span>
    </button>
  );
}
