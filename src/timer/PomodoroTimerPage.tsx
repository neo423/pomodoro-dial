import { useCallback, useEffect, useState } from 'react';
import {
  isNotificationGranted,
  isNotificationSupported,
  notify,
  requestNotificationPermission
} from '../device/notification';
import { isWakeLockSupported, useWakeLock } from '../device/useWakeLock';
import { isVibrationSupported } from '../device/vibration';
import { SettingsSheet } from '../preferences/SettingsSheet';
import type { SettingItem } from '../preferences/SettingsSheet';
import { usePreferences } from '../preferences/usePreferences';
import { prepareCompletionAudio } from './audio';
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

export function PomodoroTimerPage() {
  const preferences = usePreferences();
  const { setSwitch } = preferences;
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notificationsBlocked, setNotificationsBlocked] = useState(false);
  const vibrationSupported = isVibrationSupported();
  const vibrationEnabled = vibrationSupported && preferences.vibrationEnabled;
  const notificationsEnabled = preferences.notificationsEnabled && isNotificationGranted();
  const timer = useTimer({ soundEnabled: preferences.soundEnabled, vibrationEnabled });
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

  useWakeLock(preferences.keepAwakeEnabled && state === 'running');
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

  const changeNotifications = async (enabled: boolean) => {
    const granted = enabled && (await requestNotificationPermission());
    setNotificationsBlocked(enabled && !granted);
    setSwitch('notificationsEnabled', granted);
  };

  const settings: SettingItem[] = [
    {
      id: 'sound',
      label: '提示音',
      icon: (
        <>
          <path d="M3.4 7.1h2.5l3-2.5v8.8l-3-2.5H3.4z" />
          <path d="M11.4 6.5c.7.6 1.1 1.5 1.1 2.5s-.4 1.9-1.1 2.5" />
          <path d="M13.4 4.6A5.8 5.8 0 0 1 15 9a5.8 5.8 0 0 1-1.6 4.4" />
        </>
      ),
      checked: preferences.soundEnabled,
      onChange: (enabled) => {
        if (enabled) {
          prepareCompletionAudio();
        }
        setSwitch('soundEnabled', enabled);
      }
    }
  ];
  if (vibrationSupported) {
    settings.push({
      id: 'vibration',
      label: '震動回饋',
      icon: (
        <>
          <rect x="6.2" y="3.3" width="5.6" height="11.4" rx="1.5" />
          <path d="M3.9 6.1c-.7.8-1 1.8-1 2.9s.3 2.1 1 2.9M14.1 6.1c.7.8 1 1.8 1 2.9s-.3 2.1-1 2.9" />
        </>
      ),
      checked: preferences.vibrationEnabled,
      onChange: (enabled) => setSwitch('vibrationEnabled', enabled)
    });
  }
  if (isNotificationSupported()) {
    settings.push({
      id: 'notification',
      label: '完成通知',
      description: notificationsBlocked
        ? '通知已被封鎖，請到瀏覽器的網站設定開啟'
        : '畫面在背景時跳出系統通知',
      icon: (
        <>
          <path d="M4.6 12.2h8.8c-.8-.9-1.1-1.8-1.1-3.7a3.3 3.3 0 0 0-6.6 0c0 1.9-.3 2.8-1.1 3.7z" />
          <path d="M7.7 14.3a1.4 1.4 0 0 0 2.6 0" />
        </>
      ),
      checked: notificationsEnabled,
      onChange: (enabled) => void changeNotifications(enabled)
    });
  }
  if (isWakeLockSupported()) {
    settings.push({
      id: 'keep-awake',
      label: '保持螢幕開啟',
      description: '倒數時不自動鎖定，確保準時響鈴',
      icon: (
        <>
          <circle cx="9" cy="9" r="2.8" />
          <path d="M9 2.6v1.3M9 14.1v1.3M2.6 9h1.3M14.1 9h1.3M4.5 4.5l.9.9M12.6 12.6l.9.9M13.5 4.5l-.9.9M5.4 12.6l-.9.9" />
        </>
      ),
      checked: preferences.keepAwakeEnabled,
      onChange: (enabled) => setSwitch('keepAwakeEnabled', enabled)
    });
  }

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
        upcomingPhase={upcomingPhase}
        upcomingMinutes={upcomingMinutes}
        onPresetChange={timer.setMinutes}
        onReset={timer.reset}
        onStartNext={timer.startNext}
      />
      <SettingsSheet
        open={settingsOpen}
        themeMode={preferences.themeMode}
        settings={settings}
        onThemeModeChange={preferences.setThemeMode}
        onClose={closeSettings}
      />
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement(session)}
      </p>
    </main>
  );
}
