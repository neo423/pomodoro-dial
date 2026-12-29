import { DEFAULT_TONE, scheduleSound } from './sounds';
import type { AlarmTone } from './sounds';

type WebkitAudioWindow = Window &
  typeof globalThis & {
    webkitAudioContext?: typeof AudioContext;
  };

/** Audio Session API, available in Safari only. */
type AudioSessionNavigator = Navigator & {
  audioSession?: { type: 'auto' | 'playback' };
};

let audioContext: AudioContext | null = null;
let audioConstructionBlocked = false;
const noop = () => undefined;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') {
    return null;
  }

  const Context = window.AudioContext ?? (window as WebkitAudioWindow).webkitAudioContext;
  if (!Context || audioConstructionBlocked) {
    return null;
  }

  try {
    audioContext ??= new Context();
  } catch {
    audioConstructionBlocked = true;
    return null;
  }
  return audioContext;
}

function resumeContext(context: AudioContext): void {
  // Safari also reports "interrupted" after a call or a trip to the background.
  if (context.state !== 'running') {
    try {
      void context.resume().catch(() => undefined);
    } catch {
      // Audio is progressive enhancement and must never block timer actions.
    }
  }
}

export function isSilentModeOverrideSupported(): boolean {
  return typeof navigator !== 'undefined' && 'audioSession' in navigator;
}

/** "playback" ignores the ring/silent switch but pauses other apps, so hold it only briefly. */
function setAudioSession(type: 'auto' | 'playback'): void {
  try {
    const session = (navigator as AudioSessionNavigator).audioSession;
    if (session && session.type !== type) {
      session.type = type;
    }
  } catch {
    // The alarm still follows the device's normal audio behavior.
  }
}

export function releaseAudioSession(): void {
  setAudioSession('auto');
}

export function prepareCompletionAudio(): void {
  audioConstructionBlocked = false;
  const context = getAudioContext();
  if (context) {
    resumeContext(context);
  }
}

export function playCompletionChime(tone: AlarmTone = DEFAULT_TONE): () => void {
  const context = getAudioContext();
  if (!context) {
    return noop;
  }

  setAudioSession(tone.ignoreSilentMode ? 'playback' : 'auto');
  resumeContext(context);

  const nodes: AudioNode[] = [];
  let stopped = false;
  const stopChime = () => {
    if (stopped) {
      return;
    }
    stopped = true;

    for (const node of nodes) {
      try {
        (node as Partial<OscillatorNode>).stop?.();
      } catch {
        // An oscillator that already ended needs no additional cleanup.
      }
      try {
        node.disconnect();
      } catch {
        // A disconnected node is already clean.
      }
    }
  };

  try {
    scheduleSound(context, tone, (node) => nodes.push(node));
    return stopChime;
  } catch {
    stopChime();
    // A blocked or missing audio device degrades to a silent completion state.
    return noop;
  }
}

let stopPreview: () => void = noop;
let previewTimer: number | undefined;

/** Plays a sound once so it can be judged from the settings. Call from a user gesture. */
export function previewSound(tone: AlarmTone): void {
  stopSoundPreview();
  prepareCompletionAudio();
  stopPreview = playCompletionChime(tone);
  previewTimer = window.setTimeout(stopSoundPreview, 2_200);
}

export function stopSoundPreview(): void {
  if (previewTimer === undefined) {
    return;
  }
  window.clearTimeout(previewTimer);
  previewTimer = undefined;
  stopPreview();
  releaseAudioSession();
}
