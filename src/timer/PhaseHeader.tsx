import { memo } from 'react';
import { PHASE_LABELS, PHASE_ORDER } from './phases';
import { FOCUS_ROUNDS_PER_SET } from './session';
import type { TimerPhase } from './timer.types';

interface PhaseHeaderProps {
  phase: TimerPhase;
  completedRounds: number;
  locked: boolean;
  onPhaseChange: (phase: TimerPhase) => void;
  onOpenSettings: () => void;
}

export const PhaseHeader = memo(function PhaseHeader({
  phase,
  completedRounds,
  locked,
  onPhaseChange,
  onOpenSettings
}: PhaseHeaderProps) {
  return (
    <header className="page-header">
      <div
        className="round-dots"
        role="img"
        aria-label={`本輪已完成 ${completedRounds} / ${FOCUS_ROUNDS_PER_SET} 次專注`}
      >
        {Array.from({ length: FOCUS_ROUNDS_PER_SET }, (_, index) => (
          <span className="round-dots__dot" data-done={index < completedRounds} key={index} />
        ))}
      </div>

      <div className="segmented phase-control" role="group" aria-label="計時階段">
        {PHASE_ORDER.map((option) => (
          <button
            className="segmented__button"
            type="button"
            key={option}
            aria-pressed={phase === option}
            disabled={locked}
            onClick={() => onPhaseChange(option)}
          >
            {PHASE_LABELS[option]}
          </button>
        ))}
      </div>

      <button
        className="icon-button page-header__settings"
        type="button"
        aria-label="開啟設定"
        aria-haspopup="dialog"
        onClick={onOpenSettings}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M4 7.5h9M18.5 7.5H20M4 16.5h1.5M11 16.5h9" />
          <circle cx="15.75" cy="7.5" r="2.5" />
          <circle cx="8.25" cy="16.5" r="2.5" />
        </svg>
      </button>
    </header>
  );
});
