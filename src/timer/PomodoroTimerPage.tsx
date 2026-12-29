import { useCallback, useEffect, useState } from 'react';
import { isNotificationGranted, notify } from '../device/notification';
import { useWakeLock } from '../device/useWakeLock';
import { isVibrationSupported } from '../device/vibration';
import { SettingsSheet } from '../preferences/SettingsSheet';
import { usePreferences } from '../preferences/usePreferences';
import { FocusSummaryCard } from './FocusSummaryCard';
import { PhaseHeader } from './PhaseHeader';
import { PHASE_LABELS } from './phases';
import { nextPhase } from './session';
import type { PomodoroSession } from './session';
import { formatRemainingTime } from './time';
import { TimerDial } from './TimerDial';
import { TimerPanel } from './TimerPanel';
import { useKeyboardShortcuts } from './useKeyboardShortcuts';
import { useTimer } from './useTimer';

const APP_NAME = 'Pomodoro Dial';

/** An unattended alarm must not keep the screen on until the battery is empty. */
const RINGING_AWAKE_LIMIT_MILLISECONDS = 5 * 60_000;

function pageTitle({ phase, timer }: PomodoroSession): string {
  const label = PHASE_LABELS[phase];
  switch (timer.state) {
    case 'running':
      return `${formatRemainingTime(timer.remainingMilliseconds)} ${label}`;
    case 'paused':
      return `已暫停 ${formatRemainingTime(timer.remainingMilliseconds)}`;
    case 'finished':
      return `${label}結束`;
    default:
      return APP_NAME;
  }
}

/** Announces state changes only; reading out every second would drown a screen reader. */
function announcement({ phase, timer }: PomodoroSession): string {
  const label = PHASE_LABELS[phase];
  switch (timer.state) {
    case 'running':
      return `${label}倒數中`;
    case 'paused':
      return `已暫停，剩餘 ${formatRemainingTime(timer.remainingMilliseconds)}`;
    case 'finished':
      return `${label}倒數完成`;
    default:
      return `${label}，已設定 ${timer.selectedMinutes} 分鐘`;
  }
}

function useHasElapsed(active: boolean, delay: number): boolean {
  const [elapsed, setElapsed] = useState(false);
  useEffect(() => {
    if (!active) {
      return;
    }
    const timeout = window.setTimeout(() => setElapsed(true), delay);
    return () => {
      window.clearTimeout(timeout);
      setElapsed(false);
    };
  }, [active, delay]);
  return active && elapsed;
}

export function PomodoroTimerPage() {
  const preferences = usePreferences();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const vibrationEnabled = isVibrationSupported() && preferences.vibrationEnabled;
  const notificationsEnabled = preferences.notificationsEnabled && isNotificationGranted();
  const timer = useTimer({
    soundEnabled: preferences.soundEnabled,
    vibrationEnabled,
    tone: {
      sound: preferences.alarmSound,
      volume: preferences.alarmVolume,
      ignoreSilentMode: preferences.ignoreSilentMode
    }
  });
  const { session } = timer;
  const { state } = session.timer;
  const upcomingPhase = nextPhase(session);
  const upcomingMinutes = session.durations[upcomingPhase];

  const handlePrimaryAction = () => {
    if (state === 'running') {
      timer.pause();
    } else if (state === 'finished') {
      timer.acknowledge();
    } else {
      timer.start();
    }
  };

  const ringing = state === 'finished';
  const ringingTooLong = useHasElapsed(ringing, RINGING_AWAKE_LIMIT_MILLISECONDS);
  const wakeLock = useWakeLock(
    preferences.keepAwakeEnabled && (state === 'running' || (ringing && !ringingTooLong))
  );
  useKeyboardShortcuts({
    onToggle: handlePrimaryAction,
    onReset: () => {
      if (state === 'paused') {
        timer.reset();
      }
    }
  });

  const title = pageTitle(session);
  useEffect(() => {
    document.title = title;
  }, [title]);

  useEffect(() => {
    if (state !== 'finished' || !notificationsEnabled || !document.hidden) {
      return;
    }
    return notify(
      `${PHASE_LABELS[session.phase]}結束`,
      `接下來：${PHASE_LABELS[upcomingPhase]} ${upcomingMinutes} 分鐘`
    );
  }, [state, notificationsEnabled, session.phase, upcomingPhase, upcomingMinutes]);

  const openSettings = useCallback(() => setSettingsOpen(true), []);
  const closeSettings = useCallback(() => setSettingsOpen(false), []);

  return (
    <main className="pomodoro-page" data-state={state} data-phase={session.phase}>
      <h1 className="sr-only">{APP_NAME}</h1>
      <PhaseHeader
        phase={session.phase}
        completedRounds={session.completedRounds}
        locked={state !== 'idle'}
        onPhaseChange={timer.setPhase}
        onOpenSettings={openSettings}
      />
      <section className="timer-stage" aria-label="番茄倒數計時器">
        <TimerDial
          snapshot={session.timer}
          vibrationEnabled={vibrationEnabled}
          onMinutesChange={timer.setMinutes}
          onPrimaryAction={handlePrimaryAction}
        />
      </section>
      <TimerPanel
        state={state}
        phase={session.phase}
        selectedMinutes={session.timer.selectedMinutes}
        endAt={session.timer.endAt}
        wakeLock={wakeLock}
        upcomingPhase={upcomingPhase}
        upcomingMinutes={upcomingMinutes}
        onPresetChange={timer.setMinutes}
        onReset={timer.reset}
        onStartNext={timer.startNext}
      />
      <FocusSummaryCard history={session.history} />
      <SettingsSheet
        open={settingsOpen}
        alarmRinging={ringing}
        preferences={preferences}
        onClose={closeSettings}
      />
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement(session)}
      </p>
    </main>
  );
}
