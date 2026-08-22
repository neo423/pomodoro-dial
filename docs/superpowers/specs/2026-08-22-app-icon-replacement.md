# Pomodoro Dial App Icon Replacement Specification

## Source of truth

- Use only the user-provided 1254 x 1254 PNG as visual artwork.
- Preserve the timer, metal material, red sector, ticks, labels, tomato, and palette.
- Save the original bytes at `assets/icon-source/pomodoro-dial-icon-source.png` so the archival source is not published by Vite.

## Asset preparation

- Remove only the white exterior connected to the source canvas edge.
- Replace that exterior with a matte charcoal background extending to all four edges.
- Save the lossless full-resolution result as `assets/icon-source/pomodoro-dial-icon-master.png`.
- Generate opaque PNG assets at 192, 512, 180, 48, and 32 pixels using Lanczos3 resizing.
- Generate distinct maskable 192 and 512 assets with the complete circular timer inside the central 80% safe zone.

## Metadata and deployment

- Manifest must include 192 and 512 `any` icons plus 192 and 512 `maskable` icons.
- Apple Touch Icon and favicon paths must respect Vite's existing GitHub Pages and Cloudflare Pages bases.
- Preserve Workbox `skipWaiting`, `clientsClaim`, cache cleanup, and the offline app shell.
- Do not change application UI, styles, timer behavior, or preferences.
- Verify TypeScript, Vitest, both production builds, icon geometry, and both public deployments.
