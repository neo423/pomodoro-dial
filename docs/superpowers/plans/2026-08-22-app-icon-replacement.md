# Pomodoro Dial App Icon Replacement Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace all install and browser icons with deterministic derivatives of the approved final artwork while preserving both deployment base paths.

**Architecture:** `scripts/generate-icons.mjs` will read the committed original PNG, replace only edge-connected white exterior pixels, and generate a full-bleed master plus standard and safe-zone maskable derivatives with Sharp. Tests will inspect real PNG pixels, dimensions, opacity, safe-zone geometry, metadata, and the two Vite base modes.

**Tech Stack:** Node.js, Sharp, TypeScript, Vitest, Vite, vite-plugin-pwa

**Spec:** `docs/superpowers/specs/2026-08-22-app-icon-replacement.md`

## Global Constraints

- Do not regenerate, redraw, or recolor the supplied artwork.
- Do not modify React UI, timer logic, CSS, layout, controls, audio, or preferences.
- Standard icons and Apple Touch Icon must be full-bleed and opaque.
- Maskable core artwork must stay inside the central 80% safe zone.
- GitHub Pages uses `/pomodoro-dial/`; Cloudflare Pages uses `/`.
- Preserve the existing PWA update and offline strategies.

---

### Task 1: Lock asset and metadata requirements with failing tests

**Files:**
- Modify: `scripts/generate-icons.test.ts`
- Modify: `scripts/deployment-base.test.ts`

**Interfaces:**
- Consumes: committed source and generated PNG files
- Produces: assertions for exact source hash, output dimensions, opacity, full-bleed corners, maskable safe zone, manifest purposes, and HTML icon references

- [ ] **Step 1: Add tests for the approved source hash and every required output dimension.**
- [ ] **Step 2: Add pixel tests requiring opaque dark corners and constant maskable background outside the 80% circle.**
- [ ] **Step 3: Add configuration tests requiring four manifest icons and base-safe Apple/favicon references.**
- [ ] **Step 4: Run `npm.cmd exec -- vitest run scripts/generate-icons.test.ts scripts/deployment-base.test.ts --reporter=verbose` and confirm failure because the new source, assets, and metadata do not yet exist.**

### Task 2: Build deterministic full-bleed and maskable assets

**Files:**
- Create: `assets/icon-source/pomodoro-dial-icon-source.png`
- Create: `assets/icon-source/pomodoro-dial-icon-master.png`
- Modify: `scripts/generate-icons.mjs`
- Create: `public/icons/icon-maskable-192.png`
- Create: `public/icons/favicon-32.png`
- Create: `public/icons/favicon-48.png`
- Create: `public/apple-touch-icon.png`
- Modify: required existing PNG outputs under `public/icons/`

**Interfaces:**
- Consumes: `assets/icon-source/pomodoro-dial-icon-source.png`
- Produces: opaque standard icons, maskable icons, Apple Touch Icon, favicons, and the full-resolution master

- [ ] **Step 1: Copy the approved attachment bytes to the source path without transcoding.**
- [ ] **Step 2: Implement edge-connected exterior replacement using a bounded flood fill and `#171717` background.**
- [ ] **Step 3: Generate standard outputs with Sharp Lanczos3 resizing.**
- [ ] **Step 4: Generate circular maskable artwork at 78% of the canvas over the same charcoal background.**
- [ ] **Step 5: Run `npm.cmd run icons` and then the focused tests until they pass.**

### Task 3: Update PWA and browser metadata

**Files:**
- Modify: `vite.config.ts`
- Modify: `index.html`

**Interfaces:**
- Consumes: generated icon filenames and `resolvePublicBase`
- Produces: any/maskable manifest entries, Apple Touch Icon, favicons, and Workbox precache inputs for both deployment targets

- [ ] **Step 1: Add explicit `purpose: 'any'` to standard icons and add both maskable sizes.**
- [ ] **Step 2: Point Apple and favicon links through `%BASE_URL%` to the new full-bleed files.**
- [ ] **Step 3: Exclude full-resolution source/master files from Workbox precache while retaining generated icons.**
- [ ] **Step 4: Run focused tests and confirm all assertions pass.**

### Task 4: Visual and production verification

**Files:**
- No production file changes expected

**Interfaces:**
- Consumes: generated icons and both production builds
- Produces: inspection evidence and passing validation commands

- [ ] **Step 1: Render 192, Apple 180, maskable circle, and maskable squircle previews and inspect them.**
- [ ] **Step 2: Run `npm.cmd run typecheck` and `npm.cmd test -- --run`.**
- [ ] **Step 3: Run `npm.cmd run build` and verify `/pomodoro-dial/` asset paths and manifest scope.**
- [ ] **Step 4: Run `npm.cmd run build:cloudflare` and verify root asset paths and manifest scope.**

### Task 5: Release and public QA

**Files:**
- Stage only files from Tasks 1-3 plus this spec and plan

**Interfaces:**
- Consumes: verified working tree
- Produces: commit on `main`, GitHub Pages deployment, Cloudflare Pages deployment, and public endpoint evidence

- [ ] **Step 1: Review `git diff`, generated dimensions, and staged paths.**
- [ ] **Step 2: Commit with `feat: update Pomodoro Dial app icon` and push `main`.**
- [ ] **Step 3: Wait for GitHub Pages and Cloudflare production deployments to reference the new commit.**
- [ ] **Step 4: Verify both public manifests, icons, favicons, service workers, and installed-page rendering return HTTP 200.**
