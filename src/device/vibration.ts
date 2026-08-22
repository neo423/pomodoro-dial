export function isVibrationSupported(): boolean {
  return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
}

export function vibrateIfSupported(pattern: VibratePattern): void {
  if (!isVibrationSupported()) {
    return;
  }

  try {
    navigator.vibrate(pattern);
  } catch {
    // Vibration remains progressive enhancement when the device rejects a pattern.
  }
}

export function stopVibration(): void {
  vibrateIfSupported(0);
}
