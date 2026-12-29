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

const actionIcons: Record<TimerState, string> = {
  idle: 'M4 2.6v8.8L11 7z',
  running: 'M3.6 2.8h2.3v8.4H3.6zM8.1 2.8h2.3v8.4H8.1z',
  paused: 'M4 2.6v8.8L11 7z',
  finished: 'M3 3h8v8H3z'
};

function KnobAction({ state }: { state: TimerState }) {
  return (
    <span className="center-knob__action">
      <svg viewBox="0 0 14 14" aria-hidden="true">
        <path d={actionIcons[state]} />
      </svg>
      <span>{actionLabels[state]}</span>
    </span>
  );
}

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
            <KnobAction state={state} />
          </>
        ) : (
          <>
            <span className={`center-knob__value ${isIdle ? '' : 'center-knob__value--time'}`}>
              {isIdle ? selectedMinutes : formatRemainingTime(remainingMilliseconds)}
            </span>
            {isIdle ? <span className="center-knob__unit">分鐘</span> : null}
            <span className="center-knob__divider" aria-hidden="true" />
            <KnobAction state={state} />
          </>
        )}
      </span>
    </button>
  );
}
