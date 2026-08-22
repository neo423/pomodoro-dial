import { useCallback } from 'react';
import { isVibrationSupported } from '../device/vibration';
import { usePreferences } from '../preferences/usePreferences';
import { AuxiliaryControls } from './AuxiliaryControls';
import { prepareCompletionAudio } from './audio';
import { TimerControls } from './TimerControls';
import { TimerDial } from './TimerDial';
import { formatRemainingTime } from './time';
import { useTimer } from './useTimer';

export function PomodoroTimerPage() {
  const preferences = usePreferences();
  const vibrationSupported = isVibrationSupported();
  const vibrationEnabled = vibrationSupported && preferences.vibrationEnabled;
  const timer = useTimer({
    soundEnabled: preferences.soundEnabled,
    vibrationEnabled
  });
  const { snapshot } = timer;

  const handlePrimaryAction = () => {
    if (snapshot.state === 'idle') {
      timer.start();
    } else if (snapshot.state === 'running') {
      timer.pause();
    } else if (snapshot.state === 'paused') {
      timer.resume();
    } else {
      timer.acknowledge();
    }
  };

  const handleToggleSound = useCallback(() => {
    if (!preferences.soundEnabled) {
      prepareCompletionAudio();
    }
    preferences.toggleSound();
  }, [preferences.soundEnabled, preferences.toggleSound]);

  return (
    <main className="pomodoro-page">
      <h1 className="sr-only">Pomodoro Dial</h1>
      <div className="timer-primary" role="group" aria-label="計時器主要區域">
        <section className="timer-stage" aria-label="番茄倒數計時器">
          <TimerDial
            snapshot={snapshot}
            vibrationEnabled={vibrationEnabled}
            onMinutesChange={timer.setMinutes}
            onPrimaryAction={handlePrimaryAction}
          />
        </section>
        <p className="dial-helper">點擊刻度或拖曳外圈設定時間</p>
        <TimerControls showReset={snapshot.state === 'paused'} onReset={timer.reset} />
      </div>
      <AuxiliaryControls
        selectedMinutes={snapshot.selectedMinutes}
        presetsDisabled={snapshot.state === 'running' || snapshot.state === 'finished'}
        themeMode={preferences.themeMode}
        soundEnabled={preferences.soundEnabled}
        vibrationSupported={vibrationSupported}
        vibrationEnabled={preferences.vibrationEnabled}
        onPresetChange={timer.setMinutes}
        onThemeModeChange={preferences.setThemeMode}
        onToggleSound={handleToggleSound}
        onToggleVibration={preferences.toggleVibration}
      />
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {snapshot.state === 'finished'
          ? '倒數完成'
          : snapshot.state === 'idle'
            ? `已設定 ${snapshot.selectedMinutes} 分鐘`
            : `剩餘 ${formatRemainingTime(snapshot.remainingMilliseconds)}`}
      </p>
    </main>
  );
}
