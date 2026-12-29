import { memo } from 'react';

const CENTER = 160;
// Clears both the major ticks (inner radius 135) and the sector edge (radius 107).
const NUMBER_RADIUS = 121;

const ticks = Array.from({ length: 60 }, (_, index) => {
  const minute = index + 1;
  const major = minute % 5 === 0;
  return {
    minute,
    major,
    angle: minute * 6,
    innerY: major ? 25 : 20
  };
});

const numbers = Array.from({ length: 12 }, (_, index) => {
  const minute = (index + 1) * 5;
  const radians = (minute * 6 * Math.PI) / 180;
  return {
    minute,
    x: Number((CENTER + NUMBER_RADIUS * Math.sin(radians)).toFixed(3)),
    y: Number((CENTER - NUMBER_RADIUS * Math.cos(radians)).toFixed(3))
  };
});

interface DialTicksProps {
  /** Whole minutes on the dial; the marks up to here light up. */
  activeMinutes: number;
}

export const DialTicks = memo(function DialTicks({ activeMinutes }: DialTicksProps) {
  return (
    <g className="dial-scale" aria-hidden="true">
      <g className="dial-ticks">
        {ticks.map(({ minute, major, angle, innerY }) => (
          <line
            key={minute}
            className={`dial-tick ${major ? 'dial-tick--major' : 'dial-tick--minor'} ${
              minute === 60 ? 'dial-tick--origin' : ''
            }`}
            data-lit={minute <= activeMinutes}
            x1={CENTER}
            y1="12"
            x2={CENTER}
            y2={innerY}
            transform={`rotate(${angle} ${CENTER} ${CENTER})`}
          />
        ))}
      </g>
      <g className="dial-numbers">
        {numbers.map(({ minute, x, y }) => (
          <text key={minute} x={x} y={y} textAnchor="middle" dominantBaseline="central">
            {minute}
          </text>
        ))}
      </g>
    </g>
  );
});
