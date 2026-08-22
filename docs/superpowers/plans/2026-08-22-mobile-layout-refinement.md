# Pomodoro Dial Mobile Layout Refinement Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Preserve the existing dial appearance while moving it into the upper half of the mobile viewport and replacing the cramped bottom toolbar with a calm vertical control surface.

**Architecture:** Keep timer state and preferences unchanged. Recompose `PomodoroTimerPage` so the dial, helper, contextual reset action, and auxiliary controls are separate flow items; refactor only the auxiliary-control markup and the page/control CSS. The SVG dial and sector rendering remain untouched.

**Tech Stack:** React 19, TypeScript, CSS, Vitest, React Testing Library, Vite

**Spec:** User-approved layout proposal in the 2026-08-22 task using `C:\Users\user\AppData\Local\Temp\codex-clipboard-58c2e3ed-9f5d-4cc2-ab8c-c4ffc15f7633.png` as the sole current proportion reference.

## Global Constraints

- Use `390 × 844` as the primary mobile benchmark.
- Keep the timer close to `width: min(88vw, 360px)` and do not materially enlarge it.
- Keep all dial, knob, tick, and sector SVG rendering unchanged.
- Place `點擊刻度或拖曳外圈設定時間` about 16–24px below the dial.
- Keep presets in one row and use tomato red for the selected preset.
- Separate Quick Presets, Theme, and Settings vertically without creating a dashboard card wall.
- Keep Light, Dark, and Auto functional.
- Keep sound and vibration functional as full-width setting rows with accessible switches.
- Allow natural vertical scrolling; do not compress the dial or touch targets to fit one viewport.
- Preserve safe-area padding, reduced motion, landscape usability, timer state behavior, and localStorage behavior.

---

### Task 1: Lock the approved semantic hierarchy with tests

**Files:**
- Modify: `src/timer/PomodoroTimerPage.test.tsx`

**Interfaces:**
- Consumes: rendered `PomodoroTimerPage`
- Produces: regression coverage for helper placement, vertical section order, setting-row switch names, and empty reset-container removal

- [ ] **Step 1: Write a failing hierarchy test**

  Replace the old compact-area assertion with assertions for visible `快速預設`, `主題模式`, and `設定` headings; assert their document order and the switches named `提示音` and `震動回饋`.

- [ ] **Step 2: Write a failing idle-reset test**

  Assert that an idle render does not contain `.timer-controls` while paused state still exposes `重設計時器`.

- [ ] **Step 3: Run the focused test and verify RED**

  Run `npm.cmd test -- src/timer/PomodoroTimerPage.test.tsx` and confirm failure because the new headings, switch name, and empty-container behavior do not exist.

### Task 2: Implement the approved flow and control hierarchy

**Files:**
- Modify: `src/timer/PomodoroTimerPage.tsx`
- Modify: `src/timer/AuxiliaryControls.tsx`
- Modify: `src/timer/TimerControls.tsx`

**Interfaces:**
- Consumes: existing timer snapshot, `usePreferences`, preset callbacks, theme callback, sound callback, vibration callback
- Produces: `dial-helper`, three semantic auxiliary sections, and contextual reset markup

- [ ] **Step 1: Recompose the page flow**

  Render `TimerDial` alone in `.timer-stage`, then the approved helper paragraph, then contextual `TimerControls`, followed by `AuxiliaryControls`.

- [ ] **Step 2: Remove the idle reset shell**

  Return `null` from `TimerControls` when `showReset` is false; keep the existing paused reset button unchanged.

- [ ] **Step 3: Rebuild the auxiliary markup**

  Render one `.control-surface` containing sections labelled `快速預設`, `主題模式`, and `設定`. Keep presets and theme buttons wired to existing callbacks. Render two setting rows with the existing custom SVG icons and track/thumb switch visuals; keep `role="switch"`, `aria-checked`, and callback behavior.

- [ ] **Step 4: Run the focused test and verify GREEN**

  Run `npm.cmd test -- src/timer/PomodoroTimerPage.test.tsx` and require all focused tests to pass without warnings.

### Task 3: Implement responsive visual rhythm

**Files:**
- Modify: `src/styles/globals.css`

**Interfaces:**
- Consumes: the classes produced by Task 2 and existing theme tokens from `src/styles/variables.css`
- Produces: upper-half dial placement, 16–24px helper gap, vertical sections, touch-sized controls, and natural scrolling

- [ ] **Step 1: Correct the page and dial geometry**

  Replace the `18svh` stage offset with safe-area-aware page padding and a small flow margin. Set `.timer-stage` to `width: min(88vw, 360px)` and remove height-based portrait dial shrinking.

- [ ] **Step 2: Style helper and surface rhythm**

  Give `.dial-helper` an approximately 20px dial gap. Style one restrained surface with 14–16px internal spacing, compact section labels, and subtle dividers rather than nested cards.

- [ ] **Step 3: Style control families**

  Keep presets in five equal columns with at least a 42px visual height, make Theme a full-width three-part segmented control, and make setting rows at least 54px tall with right-aligned tomato-red toggle tracks.

- [ ] **Step 4: Preserve theme and responsive behavior**

  Use existing CSS variables for light/dark surfaces, retain focus styles and reduced motion, allow portrait page scrolling, and adapt landscape to a two-column flow without horizontal overflow.

- [ ] **Step 5: Run focused and full automated checks**

  Run `npm.cmd test -- src/timer/PomodoroTimerPage.test.tsx`, `npm.cmd run typecheck`, and `npm.cmd test`.

### Task 4: Browser fidelity and production verification

**Files:**
- Modify only the Task 2–3 files if browser evidence reveals a concrete mismatch.

**Interfaces:**
- Consumes: Vite dev server and built app
- Produces: native viewport screenshots and interaction evidence

- [ ] **Step 1: Start the Vite dev server**

  Run `npm.cmd run dev -- --host 0.0.0.0` and open it in the in-app Browser.

- [ ] **Step 2: Verify the primary benchmark**

  At `390 × 844`, confirm the timer is complete and near the upper half, the helper gap is 16–24px, presets and theme are visible in the first viewport, and Settings continues naturally below if needed.

- [ ] **Step 3: Verify responsive and theme states**

  Check `375 × 667`, `393 × 852`, `430 × 932`, landscape, and desktop for horizontal overflow, clipping, touch-target collapse, Light/Dark/Auto, preset selection, sound, vibration, and paused reset.

- [ ] **Step 4: Compare accepted reference and render**

  Capture the latest `390 × 844` render and inspect it with `view_image` beside the accepted reference. Record at least five comparison points and fix material drift.

- [ ] **Step 5: Verify production output**

  Run `npm.cmd run build` and require a successful TypeScript and Vite production build.

