# Pomodoro Dial Implementation Plan

> **For agentic workers:** Follow the tasks in order and use test-driven development for behavior. This workspace is not a Git repository; do not run commit or push commands.

**Goal:** Deliver a polished mobile-first mechanical Pomodoro dial PWA with accurate timestamp countdown, pointer interaction, offline installation, and verified responsive behavior.

**Architecture:** Pure utilities and a pure timer state machine define behavior, React hooks own browser lifecycles, and focused SVG components render a memoized dial with a continuously changing sector. CSS supplies the industrial material system while `vite-plugin-pwa` supplies the installable offline shell.

**Tech Stack:** React, Vite, TypeScript, SVG, CSS, Pointer Events, Web Audio API, localStorage, vite-plugin-pwa, Vitest, React Testing Library.

**Spec:** `docs/superpowers/specs/2026-08-21-pomodoro-dial-design.md`

## Global constraints

- Preserve `docs/reference/pomodoro-dial-concept.png` unchanged.
- No UI framework, knob/slider package, backend, account, database, or out-of-scope product feature.
- No Git commits, pushes, configuration changes, or destructive filesystem actions.
- Written functional requirements override the concept image.
- Validate behavior before claiming completion and document browser/PWA platform limits.

## Task 1: Toolchain and app shell

Create the Vite/React/TypeScript package and test configuration, semantic HTML metadata, basic app entry points, PWA registration, manifest, and icon pipeline. Install dependencies, then run a baseline TypeScript check and a configuration smoke test.

## Task 2: Pure dial and time contracts

Write failing tests for angle normalization, center-relative pointer conversion, 0/360 mapping, 12/3/6/9 o'clock minute values, 1-60 clamping, sector path edge cases, and `MM:SS` formatting. Implement only the pure helpers needed to make those tests pass.

## Task 3: Timestamp timer state machine

Write failing tests for idle to running, running to paused, paused to running, running to finished, paused edits, and paused reset. Mock `Date.now()` to prove the remaining time is derived from `endAt`, then implement the pure machine and the React `useTimer` lifecycle.

## Task 4: Interactive SVG dial

Write component tests for idle editing, running lock, paused editing, state-specific knob labels, and finished rendering. Implement static memoized ticks/numbers, filled sector geometry, the center knob, pointer capture, minute haptics, and accessible central actions.

## Task 5: Industrial visual system and app behaviors

Apply the approved warm-white/red tokens, dial depth, knob material, safe areas, responsive sizes, focus states, reduced motion, completed pulse, gentle Web Audio chime, and `lastDurationMinutes` persistence. Keep reset low-emphasis and visible only where relevant.

## Task 6: PWA assets and offline behavior

Generate matching 192, 512, maskable, and Apple touch icons from a single vector design. Build and preview the app, inspect the manifest, confirm service-worker registration and precache behavior, and verify the app shell reloads offline after one online visit.

## Task 7: Verification and fidelity pass

Run the full TypeScript, test, and production build commands. Exercise mouse and pointer workflows, use controlled time for the one-minute finish path, and capture all requested mobile sizes plus desktop/landscape. Compare the latest 390 x 844 render directly with the approved concept, record at least five concrete fidelity checks, fix any material mismatch, and rerun the complete verification suite.
