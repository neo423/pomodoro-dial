interface TimerControlsProps {
  showReset: boolean;
  onReset: () => void;
}

export function TimerControls({ showReset, onReset }: TimerControlsProps) {
  if (!showReset) {
    return null;
  }

  return (
    <div className="timer-controls">
      <button className="timer-controls__reset" type="button" aria-label="重設計時器" onClick={onReset}>
        重設
      </button>
    </div>
  );
}
