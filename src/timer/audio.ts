type WebkitAudioWindow = Window &
  typeof globalThis & {
    webkitAudioContext?: typeof AudioContext;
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
  if (context?.state === 'suspended') {
    try {
      void context.resume().catch(() => undefined);
    } catch {
      // Audio is progressive enhancement and must never block timer actions.
    }
  }
}

export function prepareCompletionAudio(): void {
  audioConstructionBlocked = false;
  const context = getAudioContext();
  if (context) {
    resumeContext(context);
  }
}

export function playCompletionChime(): () => void {
  const context = getAudioContext();
  if (!context) {
    return noop;
  }

  resumeContext(context);

  const oscillators: OscillatorNode[] = [];
  const gains: GainNode[] = [];
  let stopped = false;
  const stopChime = () => {
    if (stopped) {
      return;
    }
    stopped = true;

    for (const oscillator of oscillators) {
      try {
        oscillator.stop();
      } catch {
        // An oscillator that already ended needs no additional cleanup.
      }
      try {
        oscillator.disconnect();
      } catch {
        // A disconnected node is already clean.
      }
    }
    for (const gain of gains) {
      try {
        gain.disconnect();
      } catch {
        // A disconnected node is already clean.
      }
    }
  };

  try {
    const startAt = context.currentTime + 0.02;
    const master = context.createGain();
    gains.push(master);
    master.gain.setValueAtTime(0.0001, startAt);
    master.gain.exponentialRampToValueAtTime(0.16, startAt + 0.045);
    master.gain.exponentialRampToValueAtTime(0.0001, startAt + 1.45);
    master.connect(context.destination);

    const tones = [
      { frequency: 523.25, offset: 0, duration: 1.05, gain: 0.7 },
      { frequency: 659.25, offset: 0.18, duration: 1.18, gain: 0.38 }
    ];

    for (const tone of tones) {
      const oscillator = context.createOscillator();
      const toneGain = context.createGain();
      oscillators.push(oscillator);
      gains.push(toneGain);
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(tone.frequency, startAt + tone.offset);
      toneGain.gain.setValueAtTime(tone.gain, startAt + tone.offset);
      toneGain.gain.exponentialRampToValueAtTime(0.0001, startAt + tone.offset + tone.duration);
      oscillator.connect(toneGain);
      toneGain.connect(master);
      oscillator.start(startAt + tone.offset);
      oscillator.stop(startAt + tone.offset + tone.duration);
    }
    return stopChime;
  } catch {
    stopChime();
    // A blocked or missing audio device degrades to a silent completion state.
    return noop;
  }
}
