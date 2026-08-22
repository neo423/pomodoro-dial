import {
  clampMinutes,
  formatRemainingTime,
  minutesToMilliseconds,
  readStoredMinutes
} from './time';

describe('timer time helpers', () => {
  it.each([
    [-1, 1],
    [0, 1],
    [1, 1],
    [25.4, 25],
    [60, 60],
    [90, 60]
  ])('clamps and rounds %s to %s minutes', (input, expected) => {
    expect(clampMinutes(input)).toBe(expected);
  });

  it('converts whole minutes to milliseconds', () => {
    expect(minutesToMilliseconds(25)).toBe(1_500_000);
  });

  it.each([
    [0, '00:00'],
    [1, '00:01'],
    [999, '00:01'],
    [1_000, '00:01'],
    [60_001, '01:01'],
    [1_472_001, '24:33'],
    [3_600_000, '60:00']
  ])('formats %s ms without showing a second early', (milliseconds, expected) => {
    expect(formatRemainingTime(milliseconds)).toBe(expected);
  });

  it('accepts only persisted values in the 1 to 60 minute range', () => {
    expect(readStoredMinutes('25')).toBe(25);
    expect(readStoredMinutes('60')).toBe(60);
    expect(readStoredMinutes('0')).toBeNull();
    expect(readStoredMinutes('not-a-number')).toBeNull();
  });
});
