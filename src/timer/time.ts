export const DEFAULT_DURATION_MINUTES = 25;
export const LAST_DURATION_STORAGE_KEY = 'lastDurationMinutes';
export const MAX_DURATION_MINUTES = 60;

export function clampMinutes(minutes: number): number {
  if (!Number.isFinite(minutes)) {
    return DEFAULT_DURATION_MINUTES;
  }

  return Math.min(MAX_DURATION_MINUTES, Math.max(1, Math.round(minutes)));
}

export function minutesToMilliseconds(minutes: number): number {
  return clampMinutes(minutes) * 60_000;
}

export function formatRemainingTime(milliseconds: number): string {
  const totalSeconds = Math.ceil(Math.max(0, milliseconds) / 1_000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function readStoredMinutes(value: string | null): number | null {
  if (value === null || value.trim() === '') {
    return null;
  }

  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > MAX_DURATION_MINUTES) {
    return null;
  }

  return parsed;
}
