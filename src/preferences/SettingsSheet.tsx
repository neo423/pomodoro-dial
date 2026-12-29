import { useEffect, useRef } from 'react';
import type { MouseEvent, ReactNode } from 'react';
import type { ThemeMode } from './preferences';

const THEME_OPTIONS: ReadonlyArray<{ mode: ThemeMode; label: string }> = [
  { mode: 'light', label: '淺色' },
  { mode: 'dark', label: '深色' },
  { mode: 'auto', label: '自動' }
];

export interface SettingItem {
  id: string;
  label: string;
  description?: string;
  icon: ReactNode;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

interface SettingsSheetProps {
  open: boolean;
  themeMode: ThemeMode;
  settings: readonly SettingItem[];
  onThemeModeChange: (mode: ThemeMode) => void;
  onClose: () => void;
}

export function SettingsSheet({
  open,
  themeMode,
  settings,
  onThemeModeChange,
  onClose
}: SettingsSheetProps) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    if (!element || element.open === open) {
      return;
    }
    if (open) {
      element.showModal();
    } else {
      element.close();
    }
  }, [open]);

  const closeFromBackdrop = (event: MouseEvent<HTMLDialogElement>) => {
    if (event.target === event.currentTarget) {
      onClose();
    }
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
              aria-pressed={themeMode === mode}
              onClick={() => onThemeModeChange(mode)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="setting-list" role="group" aria-label="裝置偏好">
          {settings.map(({ id, label, description, icon, checked, onChange }) => (
            <button
              className="setting-row"
              type="button"
              role="switch"
              key={id}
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
          ))}
        </div>

        <p className="settings-sheet__shortcuts">
          <kbd>空白鍵</kbd> 開始或暫停<span aria-hidden="true">・</span>
          <kbd>R</kbd> 暫停時重設
        </p>
      </div>
    </dialog>
  );
}
