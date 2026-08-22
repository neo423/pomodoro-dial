import {
  angleToMinute,
  describeSector,
  minuteToAngle,
  normalizeAngle,
  pointToDialAngle
} from './angle';

describe('dial angle conversion', () => {
  it.each([
    [0, 60],
    [360, 60],
    [-360, 60],
    [6, 1],
    [30, 5],
    [90, 15],
    [180, 30],
    [270, 45],
    [354, 59],
    [359.9, 60]
  ])('maps %s degrees to minute %s without exposing zero', (angle, expected) => {
    expect(angleToMinute(angle)).toBe(expected);
  });

  it('keeps the twelve o’clock snap zone stable on either side of zero', () => {
    expect(angleToMinute(-2.9)).toBe(60);
    expect(angleToMinute(2.9)).toBe(60);
    expect(angleToMinute(3.1)).toBe(1);
  });

  it.each([
    [60, 360],
    [1, 6],
    [15, 90],
    [30, 180],
    [45, 270]
  ])('maps minute %s to %s degrees', (minute, expected) => {
    expect(minuteToAngle(minute)).toBe(expected);
  });

  it('normalizes negative and overflowing angles clockwise', () => {
    expect(normalizeAngle(-90)).toBe(270);
    expect(normalizeAngle(450)).toBe(90);
  });

  it.each([
    [{ clientX: 100, clientY: 0 }, 0],
    [{ clientX: 200, clientY: 100 }, 90],
    [{ clientX: 100, clientY: 200 }, 180],
    [{ clientX: 0, clientY: 100 }, 270]
  ])('converts pointer position $expected° from dial center', (point, expected) => {
    const rect = { left: 0, top: 0, width: 200, height: 200 };
    expect(pointToDialAngle(point, rect)).toBe(expected);
  });
});

describe('sector geometry', () => {
  it('returns explicit empty and full geometries at the boundaries', () => {
    expect(describeSector(0, 100, 80)).toEqual({ kind: 'empty' });
    expect(describeSector(360, 100, 80)).toEqual({ kind: 'full' });
  });

  it('returns a clockwise quarter-sector endpoint at three o’clock', () => {
    expect(describeSector(90, 100, 80)).toEqual({
      kind: 'sector',
      center: 100,
      radius: 80,
      endX: 180,
      endY: 100,
      largeArc: 0
    });
  });

  it('uses the large arc after 180 degrees', () => {
    const geometry = describeSector(270, 100, 80);
    expect(geometry).toMatchObject({ kind: 'sector', largeArc: 1 });
  });
});
