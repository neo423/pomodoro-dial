export interface DialPoint {
  clientX: number;
  clientY: number;
}

export interface DialRect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export type SectorGeometry =
  | { kind: 'empty' }
  | { kind: 'full' }
  | {
      kind: 'sector';
      center: number;
      radius: number;
      endX: number;
      endY: number;
      largeArc: 0 | 1;
    };

export function normalizeAngle(angle: number): number {
  return ((angle % 360) + 360) % 360;
}

export function angleToMinute(angle: number): number {
  const snappedStep = Math.round(normalizeAngle(angle) / 6);
  return snappedStep === 0 || snappedStep === 60 ? 60 : snappedStep;
}

/** Shortest signed distance in minutes between two dial positions, up to half a turn. */
export function minuteDelta(from: number, to: number): number {
  const delta = (((to - from) % 60) + 60) % 60;
  return delta > 30 ? delta - 60 : delta;
}

export function minuteToAngle(minutes: number): number {
  return Math.min(60, Math.max(1, Math.round(minutes))) * 6;
}

export function pointToDialAngle(point: DialPoint, rect: DialRect): number {
  const centerX = rect.left + rect.width / 2;
  const centerY = rect.top + rect.height / 2;
  const degrees = (Math.atan2(point.clientX - centerX, centerY - point.clientY) * 180) / Math.PI;
  return normalizeAngle(degrees);
}

function roundedCoordinate(value: number): number {
  return Number(value.toFixed(4));
}

export function describeSector(angle: number, center: number, radius: number): SectorGeometry {
  if (angle <= 0) {
    return { kind: 'empty' };
  }

  if (angle >= 360) {
    return { kind: 'full' };
  }

  const radians = ((angle - 90) * Math.PI) / 180;
  return {
    kind: 'sector',
    center,
    radius,
    endX: roundedCoordinate(center + radius * Math.cos(radians)),
    endY: roundedCoordinate(center + radius * Math.sin(radians)),
    largeArc: angle > 180 ? 1 : 0
  };
}
