export type AlarmSoundId = 'chime' | 'bell' | 'digital' | 'marimba' | 'bowl';

export interface AlarmTone {
  sound: AlarmSoundId;
  /** 0 to 100. */
  volume: number;
  /** Plays through the iPhone ring/silent switch where the browser allows it. */
  ignoreSilentMode: boolean;
}

interface Note {
  at: number;
  frequency: number;
  decay: number;
  gain: number;
  type?: OscillatorType;
  /** Overtones as [frequency ratio, gain ratio]; the fundamental is always included. */
  overtones?: ReadonlyArray<readonly [number, number]>;
}

export const ALARM_SOUNDS: ReadonlyArray<{ id: AlarmSoundId; label: string }> = [
  { id: 'chime', label: '清亮鐘聲' },
  { id: 'bell', label: '機械鈴' },
  { id: 'digital', label: '電子嗶聲' },
  { id: 'marimba', label: '木琴' },
  { id: 'bowl', label: '頌缽' }
];

export const DEFAULT_TONE: AlarmTone = { sound: 'chime', volume: 80, ignoreSilentMode: false };

export function isAlarmSoundId(value: unknown): value is AlarmSoundId {
  return ALARM_SOUNDS.some(({ id }) => id === value);
}

/*
 * Every sound has faded by the time the 2.2 s alarm cycle repeats. Energy sits around 1-4 kHz on purpose: phone
 * speakers barely reproduce low sine tones, however high the volume is set.
 */
const NOTES: Record<AlarmSoundId, readonly Note[]> = {
  chime: [1046.5, 1318.5, 1568, 2093].map((frequency, index) => ({
    at: index * 0.16,
    frequency,
    decay: 1.6,
    gain: 0.5,
    overtones: [
      [2, 0.35],
      [3.01, 0.16]
    ]
  })),
  bell: Array.from({ length: 20 }, (_, index) => ({
    at: index * 0.068,
    frequency: index % 2 === 0 ? 2150 : 2290,
    decay: index === 19 ? 0.6 : 0.16,
    gain: 0.5,
    overtones: [
      [1.58, 0.55],
      [2.41, 0.3]
    ]
  })),
  digital: [0, 0.14, 0.28, 0.42, 1, 1.14, 1.28, 1.42].map((at) => ({
    at,
    frequency: 2048,
    decay: 0.09,
    gain: 0.7,
    type: 'square' as const
  })),
  marimba: [784, 1046.5, 1318.5, 1046.5, 1568].map((frequency, index) => ({
    at: index * 0.19,
    frequency,
    decay: 0.42,
    gain: 0.75,
    overtones: [[3.93, 0.3]] as const
  })),
  bowl: [
    {
      at: 0,
      frequency: 528,
      decay: 3.6,
      gain: 0.55,
      overtones: [
        [2.71, 0.6],
        [2.74, 0.5],
        [5.15, 0.22]
      ]
    }
  ]
};

/** Perceived loudness is roughly quadratic in gain, so the slider feels even across its range. */
export function volumeToGain(volume: number): number {
  const level = Math.min(100, Math.max(0, volume)) / 100;
  return level * level;
}

/** Builds and schedules a sound, handing every created node to `track` for later cleanup. */
export function scheduleSound(
  context: BaseAudioContext,
  { sound, volume }: Pick<AlarmTone, 'sound' | 'volume'>,
  track: (node: AudioNode) => void
): void {
  const level = volumeToGain(volume);
  if (level === 0) {
    return;
  }

  const startAt = context.currentTime + 0.02;
  // The compressor evens out overlapping notes, so they can be loud without clipping.
  const compressor = context.createDynamicsCompressor();
  track(compressor);
  const master = context.createGain();
  track(master);
  master.gain.setValueAtTime(level, startAt);
  compressor.connect(master);
  master.connect(context.destination);

  for (const note of NOTES[sound]) {
    const at = startAt + note.at;
    for (const [ratio, gainRatio] of [[1, 1] as const, ...(note.overtones ?? [])]) {
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      track(oscillator);
      track(envelope);
      // Higher overtones fade sooner, as they do on a struck object.
      const decay = note.decay / Math.sqrt(ratio);
      oscillator.type = note.type ?? 'sine';
      oscillator.frequency.setValueAtTime(note.frequency * ratio, at);
      envelope.gain.setValueAtTime(0.0001, at);
      envelope.gain.exponentialRampToValueAtTime(note.gain * gainRatio, at + 0.005);
      envelope.gain.exponentialRampToValueAtTime(0.0001, at + decay);
      oscillator.connect(envelope);
      envelope.connect(compressor);
      oscillator.start(at);
      oscillator.stop(at + decay);
    }
  }
}
