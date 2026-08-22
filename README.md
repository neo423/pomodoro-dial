# Pomodoro Dial

A tactile, mechanical-inspired Pomodoro timer PWA with a premium dial interface.

## Features

- 1–60 minute rotary time setting
- Tap-to-set minute marks
- Pointer and touch dragging
- Timestamp-based countdown
- Start, pause, resume, and reset controls
- Quick presets
- Light, dark, and automatic themes
- Recessed physical-style red timer sector
- Repeating completion alarm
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

To test from another device on the same local network:

```bash
npm run dev -- --host 0.0.0.0
```

Create a production build with:

```bash
npm run build
```

## Browser limitations

- iOS Safari and iOS PWAs do not currently expose the Web Vibration API, so the vibration setting is hidden on unsupported devices.
- iOS background execution limits mean a web PWA cannot guarantee continuous alarm playback while the device is locked or the app is fully backgrounded.

## License

Copyright © 2026 Gary Lab Studio. All rights reserved. See [LICENSE](LICENSE).
Third-party components retain their original licenses; see
[Third-Party Notices](public/THIRD_PARTY_NOTICES.txt).
