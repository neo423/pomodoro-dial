# Pomodoro Dial Design

## Product goal

Build a mobile-first, installable Pomodoro PWA whose primary surface is one tactile, interactive mechanical dial. The app has no account, backend, analytics, task list, theme system, or secondary dashboard. The supplied concept at `docs/reference/pomodoro-dial-concept.png` is the approved visual reference; the written requirements remain authoritative where the two differ.

## Visual system

- Background: warm gray ivory (`#f3f1ec`) with a restrained paper-like tonal variation, never a visible image texture.
- Dial: matte warm ivory, a fine outer rim, soft ambient shadow, edge highlight, and no card-like container.
- Accent: muted industrial tomato red around `#c9362b`, with subtle darker shading for physical depth.
- Typography: a neutral system sans stack with tabular numerals. Hierarchy is carried by size, weight, and spacing rather than extra labels.
- Layout: the dial occupies about 86 viewport-width units and is capped near 430 px. It sits slightly above center, respects iOS safe areas, and remains fully usable at 375 x 667.
- Motion: direct and linear while dragging; only the completed state uses a restrained 720 ms pulse. Reduced-motion disables that pulse.

## Interaction model

The complete dial is an SVG coordinate system with 60 stable tick marks and twelve numeric labels. Twelve o'clock is 60, six degrees is minute 1, and minutes increase clockwise. A click or pointer drag in the dial interaction area converts client coordinates to a center-relative angle with `atan2`, snaps to one-minute increments, and maps the top boundary to 60 so zero is never exposed.

The red area is a filled sector, not a progress ring. It begins at twelve o'clock and expands clockwise from 1 to 60 minutes. During countdown it is derived continuously from `remainingMilliseconds / 3_600_000`, so only the sector and displayed remaining time change per animation frame; ticks and labels remain memoized.

## State and time model

`useTimer` is the only timer source and exposes `idle`, `running`, `paused`, and `finished`. Starting or resuming records `endAt = Date.now() + remainingMilliseconds`. Foreground rendering uses `requestAnimationFrame`, but every frame recomputes remaining time from `endAt - Date.now()`; it never decrements an interval counter.

- Idle: dial editing enabled; knob shows whole minutes and starts the timer.
- Running: dial editing disabled; knob shows `MM:SS` and pauses.
- Paused: dial editing enabled; the first edit replaces the remaining time with a whole-minute value; knob resumes; a quiet reset action restores the last chosen duration.
- Finished: sector is empty, a short pulse and gentle Web Audio cue occur, and activating the knob returns to idle with the last selected duration.

Only `lastDurationMinutes` is persisted. A running session is intentionally not persisted in V1. On visibility restoration within the same page lifetime, timestamp recomputation immediately catches up or finishes.

## Architecture

- `src/timer/angle.ts`: pure normalization, coordinate, and minute conversion helpers.
- `src/timer/time.ts`: clamping, duration, and display helpers.
- `src/timer/timerMachine.ts`: pure timestamp-based timer reducer/state transitions.
- `src/timer/useTimer.ts`: React animation lifecycle, persistence, actions, and visibility reconciliation.
- `src/timer/useDialInteraction.ts`: pointer capture, coordinate mapping, edit gating, minute haptics.
- Dial components: `DialProgressSector`, `DialTicks`, `CenterKnob`, and `TimerDial`, composed by `PomodoroTimerPage`.
- `src/timer/audio.ts`: lazy AudioContext initialization and a dependency-free 1-2 second completion chime.
- `src/styles`: design tokens and all responsive/material styling.

## PWA and accessibility

`vite-plugin-pwa` generates an auto-updating service worker and precaches the built app shell. The manifest uses `Pomodoro Dial`, `Pomodoro`, `standalone`, and `portrait-primary`, with purpose-specific 192, 512, maskable, and 180 px Apple icons. The dial alone uses `touch-action: none`. Central actions receive state-specific Traditional Chinese aria labels, keyboard focus is visible, live time announcements are throttled to meaningful text changes, and all core behavior remains functional without vibration, animation, or sound.

## Verification contract

Vitest covers angle boundaries, time formatting, timestamp-derived transitions, all required state transitions, and React interaction gates. Final verification includes TypeScript, the full test suite, production build, preview manifest/service-worker/offline checks, mouse pointer interaction, a one-minute accelerated/controlled finish path, and browser screenshots at 390 x 844, 393 x 852, 430 x 932, 375 x 667, landscape, and desktop. Visual QA compares the implementation and approved concept for dial scale, whitespace, palette, tick precision, sector geometry, knob depth, type hierarchy, and state relationships.
