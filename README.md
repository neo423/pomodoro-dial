# 番茄轉一刻 Pomodoro Dial

A tactile, mechanical-inspired Pomodoro timer PWA with a premium dial interface.

## Features

- 1–60 minute rotary time setting
- Tap-to-set minute marks
- Pointer and touch dragging
- Focus, short break, and long break phases, with a long break after four focus rounds
- Timestamp-based countdown that stays accurate in background tabs and survives reloads
- Start, pause, resume, and reset controls
- Quick presets and a remembered duration for each phase
- Keyboard shortcuts: Space to start or pause, R to reset while paused
- Light, true black, and automatic themes, with four dial colorways
- Focus summary with today's total, a seven-day chart, and a streak, stored on the device only
- Recessed physical-style red timer sector
- Five alarm sounds with volume control and preview, plus optional system notifications
- Full-screen flash when a countdown ends, for devices on silent
- Optional screen wake lock while the timer runs and for the first five minutes of the alarm, with an on-screen warning when the browser refuses it
- Installable PWA with an offline app shell
- Responsive, mobile-first interface

## Technology

- React
- TypeScript
- Vite
- SVG
- CSS
- Vitest
- React Testing Library
- vite-plugin-pwa

## Development

```bash
npm install
npm run dev
```

Create a production build with:

```bash
npm run build
```

Create a Cloudflare Pages build with:

```bash
npm run build:cloudflare
```

## Browser limitations

- iOS Safari and iOS PWAs do not currently expose the Web Vibration API, so the vibration setting is hidden on unsupported devices.
- iOS background execution limits mean a web PWA cannot guarantee continuous alarm playback while the device is locked or the app is fully backgrounded. Keep the wake lock setting on so the screen stays awake until the alarm. Home Screen apps need iOS 18.4 or later for this.
- iPhones on silent mute web audio. In Safari versions with the Audio Session API, the "ring in silent mode" setting asks the system to play the alarm anyway.

## License

Copyright © 2026 Gary Lab Studio. All rights reserved. See [LICENSE](LICENSE).
Third-party components retain their original licenses; see
[Third-Party Notices](public/THIRD_PARTY_NOTICES.txt).
