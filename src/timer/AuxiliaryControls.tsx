import { memo, type ReactNode } from 'react';
import type { ThemeMode } from '../preferences/preferences';

const PRESET_MINUTES = [15, 25, 30, 45, 60] as const;
const THEME_OPTIONS: ReadonlyArray<{ mode: ThemeMode; label: string }> = [
  { mode: 'light', label: 'Light' },
  { mode: 'dark', label: 'Dark' },
  { mode: 'auto', label: 'Auto' }
];

interface AuxiliaryControlsProps {
  selectedMinutes: number;
  presetsDisabled: boolean;
  themeMode: ThemeMode;
  soundEnabled: boolean;
  vibrationSupported: boolean;
  vibrationEnabled: boolean;
  onPresetChange: (minutes: number) => void;
  onThemeModeChange: (mode: ThemeMode) => void;
  onToggleSound: () => void;
  onToggleVibration: () => void;
}

interface SettingSwitchProps {
  label: string;
  checked: boolean;
  icon: ReactNode;
  onToggle: () => void;
}

function SoundIcon() {
  return (
    <svg viewBox="0 0 18 18" aria-hidden="true">
      <path d="M3.4 7.1h2.5l3-2.5v8.8l-3-2.5H3.4z" />
      <path d="M11.4 6.5c.7.6 1.1 1.5 1.1 2.5s-.4 1.9-1.1 2.5" />
      <path d="M13.4 4.6A5.8 5.8 0 0 1 15 9a5.8 5.8 0 0 1-1.6 4.4" />
    </svg>
  );
}

function VibrationIcon() {
  return (
    <svg viewBox="0 0 18 18" aria-hidden="true">
      <rect x="6.2" y="3.3" width="5.6" height="11.4" rx="1.5" />
      <path d="M3.9 6.1c-.7.8-1 1.8-1 2.9s.3 2.1 1 2.9M14.1 6.1c.7.8 1 1.8 1 2.9s-.3 2.1-1 2.9" />
    </svg>
  );
}

function SettingSwitch({ label, checked, icon, onToggle }: SettingSwitchProps) {
  return (
    <button
      className="setting-row"
      type="button"
      role="switch"
      aria-label={label}
      aria-checked={checked}
      onClick={onToggle}
    >
      <span className="setting-row__identity">
        <span className="setting-row__icon">{icon}</span>
        <span>{label}</span>
      </span>
      <span className="toggle-track" aria-hidden="true">
        <span className="toggle-thumb" />
      </span>
    </button>
  );
}

export const AuxiliaryControls = memo(function AuxiliaryControls({
  selectedMinutes,
  presetsDisabled,
  themeMode,
  soundEnabled,
  vibrationSupported,
  vibrationEnabled,
  onPresetChange,
  onThemeModeChange,
  onToggleSound,
  onToggleVibration
}: AuxiliaryControlsProps) {
  return (
    <section className="control-surface" aria-label="快速設定與偏好">
      <div className="control-section control-section--presets">
        <h2 className="control-section__label">快速預設</h2>
        <div className="preset-group" aria-label="快速時間" role="group">
          {PRESET_MINUTES.map((minutes) => (
            <button
              className="preset-button"
              type="button"
              key={minutes}
              aria-label={`設定 ${minutes} 分鐘`}
              aria-pressed={selectedMinutes === minutes}
              disabled={presetsDisabled}
              onClick={() => onPresetChange(minutes)}
            >
              {minutes}
            </button>
          ))}
        </div>
      </div>

      <div className="control-section control-section--theme">
        <h2 className="control-section__label">主題模式</h2>
        <div className="theme-control" role="group" aria-label="主題模式">
          {THEME_OPTIONS.map(({ mode, label }) => (
            <button
              className="theme-control__button"
              type="button"
              key={mode}
              aria-label={label}
              aria-pressed={themeMode === mode}
              onClick={() => onThemeModeChange(mode)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="control-section control-section--settings">
        <h2 className="control-section__label">設定</h2>
        <div className="setting-list" role="group" aria-label="裝置偏好">
          <SettingSwitch
            label="提示音"
            checked={soundEnabled}
            icon={<SoundIcon />}
            onToggle={onToggleSound}
          />
          {vibrationSupported ? (
            <SettingSwitch
              label="震動回饋"
              checked={vibrationEnabled}
              icon={<VibrationIcon />}
              onToggle={onToggleVibration}
            />
          ) : null}
        </div>
      </div>
    </section>
  );
});
