import { useEffect, useRef, useState } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import {
  isNotificationGranted,
  isNotificationSupported,
  requestNotificationPermission
} from '../device/notification';
import { isWakeLockSupported } from '../device/useWakeLock';
import { isVibrationSupported } from '../device/vibration';
import {
  isSilentModeOverrideSupported,
  prepareCompletionAudio,
  previewSound,
  stopSoundPreview
} from '../timer/audio';
import { ALARM_SOUNDS } from '../timer/sounds';
import type { AlarmTone } from '../timer/sounds';
import { COLORWAYS } from './preferences';
import type { ThemeMode } from './preferences';
import type { PreferencesController } from './usePreferences';

/** Demo: points at the unpublished form. Before release this becomes https://kuanyu.app/?work=pomodoro#feedback */
const FEEDBACK_URL =
  'https://claude-project-thread-pfash6.kuanyu-home.pages.dev/?work=pomodoro#feedback';

const THEME_OPTIONS: ReadonlyArray<{ mode: ThemeMode; label: string }> = [
  { mode: 'light', label: '淺色' },
  { mode: 'dark', label: '純黑' },
  { mode: 'auto', label: '自動' }
];

interface SettingSwitchProps {
  id: string;
  label: string;
  description?: string;
  icon: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

function SettingSwitch({ id, label, description, icon, checked, onChange }: SettingSwitchProps) {
  return (
    <button
      className="setting-row"
      type="button"
      role="switch"
      aria-label={label}
      aria-describedby={description ? `setting-${id}` : undefined}
      aria-checked={checked}
      onClick={() => onChange(!checked)}
    >
      <span className="setting-row__icon">
        <svg viewBox="0 0 18 18" aria-hidden="true">
          {icon}
        </svg>
      </span>
      <span className="setting-row__text">
        <span>{label}</span>
        {description ? (
          <span className="setting-row__description" id={`setting-${id}`}>
            {description}
          </span>
        ) : null}
      </span>
      <span className="toggle-track" aria-hidden="true">
        <span className="toggle-thumb" />
      </span>
    </button>
  );
}

interface SettingsSheetProps {
  open: boolean;
  /** While the alarm rings, changes are heard in the alarm itself, so nothing is previewed. */
  alarmRinging: boolean;
  preferences: PreferencesController;
  onClose: () => void;
}

export function SettingsSheet({ open, alarmRinging, preferences, onClose }: SettingsSheetProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [notificationsBlocked, setNotificationsBlocked] = useState(false);
  const { setPreference } = preferences;
  const vibrationSupported = isVibrationSupported();
  const tone: AlarmTone = {
    sound: preferences.alarmSound,
    volume: preferences.alarmVolume,
    ignoreSilentMode: preferences.ignoreSilentMode
  };

  useEffect(() => {
    const element = dialog.current;
    if (!element || element.open === open) {
      return;
    }
    if (open) {
      element.showModal();
    } else {
      element.close();
      stopSoundPreview();
    }
  }, [open]);

  const preview = (change: Partial<AlarmTone> = {}) => {
    if (!alarmRinging) {
      previewSound({ ...tone, ...change });
    }
  };

  const closeFromBackdrop = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) {
      onClose();
    }
  };

  const changeNotifications = async (enabled: boolean) => {
    const granted = enabled && (await requestNotificationPermission());
    setNotificationsBlocked(enabled && !granted);
    setPreference('notificationsEnabled', granted);
  };

  return (
    <dialog
      className="settings-sheet"
      ref={dialog}
      aria-labelledby="settings-title"
      onClose={onClose}
      onClick={closeFromBackdrop}
    >
      <div className="settings-sheet__body">
        <div className="settings-sheet__header">
          <h2 id="settings-title">設定</h2>
          <button className="icon-button" type="button" aria-label="關閉設定" onClick={onClose}>
            <svg viewBox="0 0 24 24" aria-hidden="true">
              <path d="m6.5 6.5 11 11M17.5 6.5l-11 11" />
            </svg>
          </button>
        </div>

        <div className="segmented theme-control" role="group" aria-label="主題模式">
          {THEME_OPTIONS.map(({ mode, label }) => (
            <button
              className="segmented__button"
              type="button"
              key={mode}
              aria-pressed={preferences.themeMode === mode}
              onClick={() => setPreference('themeMode', mode)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="colorway-group" role="group" aria-label="圓盤配色">
          {COLORWAYS.map(({ id, label }) => (
            <button
              className="colorway-button"
              type="button"
              key={id}
              data-colorway-option={id}
              aria-pressed={preferences.colorway === id}
              onClick={() => setPreference('colorway', id)}
            >
              <span className="colorway-button__swatch" aria-hidden="true" />
              {label}
            </button>
          ))}
        </div>

        <h3 className="settings-sheet__section">提醒聲音</h3>
        <div className="sound-group" role="group" aria-label="提醒聲音">
          {ALARM_SOUNDS.map(({ id, label }) => (
            <button
              className="sound-button"
              type="button"
              key={id}
              aria-pressed={preferences.alarmSound === id}
              disabled={!preferences.soundEnabled}
              onClick={() => {
                setPreference('alarmSound', id);
                preview({ sound: id });
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <label className="volume-control">
          <span>音量</span>
          <input
            type="range"
            aria-label="音量"
            min="10"
            max="100"
            step="5"
            value={preferences.alarmVolume}
            disabled={!preferences.soundEnabled}
            aria-valuetext={`${preferences.alarmVolume}%`}
            onChange={(event) => setPreference('alarmVolume', Number(event.target.value))}
            onPointerUp={(event) => preview({ volume: Number(event.currentTarget.value) })}
            onKeyUp={(event) => {
              if (event.key.startsWith('Arrow')) {
                preview({ volume: Number(event.currentTarget.value) });
              }
            }}
          />
          <output>{preferences.alarmVolume}</output>
        </label>

        <div className="setting-list" role="group" aria-label="裝置偏好">
          <SettingSwitch
            id="sound"
            label="提示音"
            icon={
              <>
                <path d="M3.4 7.1h2.5l3-2.5v8.8l-3-2.5H3.4z" />
                <path d="M11.4 6.5c.7.6 1.1 1.5 1.1 2.5s-.4 1.9-1.1 2.5" />
                <path d="M13.4 4.6A5.8 5.8 0 0 1 15 9a5.8 5.8 0 0 1-1.6 4.4" />
              </>
            }
            checked={preferences.soundEnabled}
            onChange={(enabled) => {
              if (enabled) {
                prepareCompletionAudio();
              } else {
                stopSoundPreview();
              }
              setPreference('soundEnabled', enabled);
            }}
          />
          {isSilentModeOverrideSupported() ? (
            <SettingSwitch
              id="silent-mode"
              label="靜音模式也響鈴"
              description="響鈴時會暫停其他 App 的音樂"
              icon={
                <>
                  <path d="M3.4 7.1h2.5l3-2.5v8.8l-3-2.5H3.4z" />
                  <path d="m12 7 3.6 4M15.6 7 12 11" />
                </>
              }
              checked={preferences.ignoreSilentMode}
              onChange={(enabled) => {
                setPreference('ignoreSilentMode', enabled);
                if (enabled && preferences.soundEnabled) {
                  preview({ ignoreSilentMode: true });
                }
              }}
            />
          ) : null}
          {vibrationSupported ? (
            <SettingSwitch
              id="vibration"
              label="震動回饋"
              description="手機設為靜音或勿擾時，系統可能不會震動"
              icon={
                <>
                  <rect x="6.2" y="3.3" width="5.6" height="11.4" rx="1.5" />
                  <path d="M3.9 6.1c-.7.8-1 1.8-1 2.9s.3 2.1 1 2.9M14.1 6.1c.7.8 1 1.8 1 2.9s-.3 2.1-1 2.9" />
                </>
              }
              checked={preferences.vibrationEnabled}
              onChange={(enabled) => setPreference('vibrationEnabled', enabled)}
            />
          ) : null}
          {isNotificationSupported() ? (
            <SettingSwitch
              id="notification"
              label="完成通知"
              description={
                notificationsBlocked
                  ? '通知已被封鎖，請到瀏覽器的網站設定開啟'
                  : '畫面在背景時跳出系統通知'
              }
              icon={
                <>
                  <path d="M4.6 12.2h8.8c-.8-.9-1.1-1.8-1.1-3.7a3.3 3.3 0 0 0-6.6 0c0 1.9-.3 2.8-1.1 3.7z" />
                  <path d="M7.7 14.3a1.4 1.4 0 0 0 2.6 0" />
                </>
              }
              checked={preferences.notificationsEnabled && isNotificationGranted()}
              onChange={(enabled) => void changeNotifications(enabled)}
            />
          ) : null}
          {isWakeLockSupported() ? (
            <SettingSwitch
              id="keep-awake"
              label="保持螢幕開啟"
              description="倒數和響鈴時不自動鎖定"
              icon={
                <>
                  <circle cx="9" cy="9" r="2.8" />
                  <path d="M9 2.6v1.3M9 14.1v1.3M2.6 9h1.3M14.1 9h1.3M4.5 4.5l.9.9M12.6 12.6l.9.9M13.5 4.5l-.9.9M5.4 12.6l-.9.9" />
                </>
              }
              checked={preferences.keepAwakeEnabled}
              onChange={(enabled) => setPreference('keepAwakeEnabled', enabled)}
            />
          ) : null}
        </div>

        <a
          className="setting-row feedback-row"
          href={FEEDBACK_URL}
          target="_blank"
          rel="noopener"
        >
          <span className="setting-row__icon">
            <svg viewBox="0 0 18 18" aria-hidden="true">
              <path d="M3 4.2h12v8H8.4L5.4 14.8v-2.6H3z" />
            </svg>
          </span>
          <span className="setting-row__text">
            <span>說說感想</span>
            <span className="setting-row__description">喜歡哪裡、哪裡可以更好，寫一句話就夠了</span>
          </span>
          <span className="setting-row__icon">
            <svg viewBox="0 0 18 18" aria-hidden="true">
              <path d="m7 4.5 4.5 4.5L7 13.5" />
            </svg>
          </span>
        </a>

        {vibrationSupported ? null : (
          <p className="settings-sheet__note">
            這個瀏覽器不支援網頁震動。時間到時，整個畫面會閃爍提醒。
          </p>
        )}
        <p className="settings-sheet__note settings-sheet__shortcuts">
          <kbd>空白鍵</kbd> 開始或暫停<span aria-hidden="true">・</span>
          <kbd>R</kbd> 暫停時重設
        </p>
        <p className="settings-sheet__note">
          <a className="settings-sheet__link" href={`${import.meta.env.BASE_URL}privacy.html`}>
            隱私權政策
          </a>
        </p>
      </div>
    </dialog>
  );
}
