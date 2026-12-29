import { DialProgressSector } from './DialProgressSector';
import { DialTicks } from './DialTicks';
import { CenterKnob } from './CenterKnob';
import { useDialInteraction } from './useDialInteraction';
import type { TimerSnapshot } from './timer.types';

const SECTOR_RADIUS = 107;

interface TimerDialProps {
  snapshot: TimerSnapshot;
  vibrationEnabled: boolean;
  onMinutesChange: (minutes: number) => void;
  onPrimaryAction: () => void;
}

export function TimerDial({
  snapshot,
  vibrationEnabled,
  onMinutesChange,
  onPrimaryAction
}: TimerDialProps) {
  const editingDisabled = snapshot.state === 'running' || snapshot.state === 'finished';
  const pausedMinutes = Math.max(1, Math.ceil(snapshot.remainingMilliseconds / 60_000));
  const dialMinutes = snapshot.state === 'paused' ? pausedMinutes : snapshot.selectedMinutes;
  const sectorAngle =
    snapshot.state === 'finished'
      ? 0
      : snapshot.state === 'idle'
        ? snapshot.selectedMinutes * 6
        : Math.min(360, snapshot.remainingMilliseconds / 10_000);
  const handlers = useDialInteraction({
    disabled: editingDisabled,
    minutes: dialMinutes,
    vibrationEnabled,
    onMinutesChange
  });

  return (
    <div className="timer-dial" data-state={snapshot.state}>
      <div className="timer-dial__halo" aria-hidden="true" />
      <div className="timer-dial__edge" aria-hidden="true" />
      <svg
        className="timer-dial__face"
        viewBox="0 0 320 320"
        role="slider"
        aria-label="設定倒數分鐘"
        aria-valuemin={1}
        aria-valuemax={60}
        aria-valuenow={dialMinutes}
        aria-valuetext={
          snapshot.state === 'idle'
            ? `${dialMinutes} 分鐘`
            : `剩餘約 ${Math.ceil(snapshot.remainingMilliseconds / 60_000)} 分鐘`
        }
        aria-disabled={editingDisabled}
        tabIndex={editingDisabled ? -1 : 0}
        {...handlers}
      >
        <defs>
          <radialGradient id="dial-face-gradient" cx="38%" cy="28%" r="78%">
            <stop offset="0%" stopColor="var(--dial-gradient-start)" />
            <stop offset="70%" stopColor="var(--dial-gradient-middle)" />
            <stop offset="100%" stopColor="var(--dial-gradient-end)" />
          </radialGradient>
          <linearGradient
            id="timer-sector-material-gradient"
            gradientUnits="userSpaceOnUse"
            x1="76"
            y1="62"
            x2="252"
            y2="270"
          >
            <stop offset="0%" stopColor="var(--sector-light)" />
            <stop offset="52%" stopColor="var(--sector-mid)" />
            <stop offset="100%" stopColor="var(--sector-deep)" />
          </linearGradient>
          <linearGradient
            id="timer-sector-occlusion-gradient"
            gradientUnits="userSpaceOnUse"
            x1="82"
            y1="70"
            x2="258"
            y2="266"
          >
            <stop offset="0%" stopColor="var(--sector-occlusion)" stopOpacity="0" />
            <stop offset="58%" stopColor="var(--sector-occlusion)" stopOpacity="0.08" />
            <stop offset="100%" stopColor="var(--sector-occlusion)" stopOpacity="0.42" />
          </linearGradient>
          <linearGradient
            id="timer-sector-wall-gradient"
            gradientUnits="userSpaceOnUse"
            x1="72"
            y1="58"
            x2="258"
            y2="272"
          >
            <stop offset="0%" stopColor="var(--sector-wall-shadow)" stopOpacity="0.28" />
            <stop offset="46%" stopColor="var(--sector-wall-shadow)" stopOpacity="0.5" />
            <stop offset="100%" stopColor="var(--sector-wall-shadow)" stopOpacity="0.96" />
          </linearGradient>
          <linearGradient
            id="timer-sector-edge-highlight-gradient"
            gradientUnits="userSpaceOnUse"
            x1="76"
            y1="60"
            x2="248"
            y2="260"
          >
            <stop offset="0%" stopColor="var(--sector-edge-highlight)" stopOpacity="0.92" />
            <stop offset="38%" stopColor="var(--sector-edge-highlight)" stopOpacity="0.26" />
            <stop offset="68%" stopColor="var(--sector-edge-highlight)" stopOpacity="0" />
            <stop offset="100%" stopColor="var(--sector-edge-highlight)" stopOpacity="0" />
          </linearGradient>
          <linearGradient
            id="timer-sector-contact-shadow-gradient"
            gradientUnits="userSpaceOnUse"
            x1="112"
            y1="108"
            x2="211"
            y2="215"
          >
            <stop offset="0%" stopColor="var(--sector-contact-shadow)" stopOpacity="0.05" />
            <stop offset="48%" stopColor="var(--sector-contact-shadow)" stopOpacity="0.24" />
            <stop offset="100%" stopColor="var(--sector-contact-shadow)" stopOpacity="0.92" />
          </linearGradient>
          <linearGradient
            id="timer-sector-contact-highlight-gradient"
            gradientUnits="userSpaceOnUse"
            x1="112"
            y1="108"
            x2="207"
            y2="211"
          >
            <stop offset="0%" stopColor="var(--sector-contact-highlight)" stopOpacity="0.72" />
            <stop offset="38%" stopColor="var(--sector-contact-highlight)" stopOpacity="0.16" />
            <stop offset="64%" stopColor="var(--sector-contact-highlight)" stopOpacity="0" />
            <stop offset="100%" stopColor="var(--sector-contact-highlight)" stopOpacity="0" />
          </linearGradient>
          <filter
            id="timer-sector-wall-soften"
            filterUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="320"
            height="320"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur stdDeviation="1.15" />
          </filter>
          <filter
            id="timer-sector-contact-soften"
            filterUnits="userSpaceOnUse"
            x="0"
            y="0"
            width="320"
            height="320"
            colorInterpolationFilters="sRGB"
          >
            <feGaussianBlur stdDeviation="2.25" />
          </filter>
        </defs>
        <circle className="dial-face-base" cx="160" cy="160" r="151" />
        <circle className="dial-face-inset" cx="160" cy="160" r="147" />
        <DialProgressSector angle={sectorAngle} radius={SECTOR_RADIUS} />
        <DialTicks activeMinutes={Math.floor(sectorAngle / 6)} />
        {snapshot.state === 'running' ? (
          <line
            className="dial-second-hand"
            x1="160"
            y1="96"
            x2="160"
            y2="16"
            // Unwrapped, so the hand never sweeps backwards when it passes twelve o'clock.
            style={{
              transform: `rotate(${-6 * Math.ceil(snapshot.remainingMilliseconds / 1_000)}deg)`
            }}
            aria-hidden="true"
          />
        ) : null}
        {snapshot.state === 'finished' ? null : (
          <rect
            className="dial-pointer"
            x="157.5"
            y="8"
            width="5"
            height="20"
            rx="2.5"
            transform={`rotate(${sectorAngle} 160 160)`}
            aria-hidden="true"
          />
        )}
      </svg>
      <div className="timer-dial__glass" aria-hidden="true" />
      <CenterKnob
        state={snapshot.state}
        selectedMinutes={snapshot.selectedMinutes}
        remainingMilliseconds={snapshot.remainingMilliseconds}
        onAction={onPrimaryAction}
      />
    </div>
  );
}
