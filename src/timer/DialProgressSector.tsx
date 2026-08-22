import { memo, useId } from 'react';
import { describeSector } from './angle';

interface DialProgressSectorProps {
  angle: number;
  center?: number;
  radius?: number;
}

interface SectorShapeProps {
  center: number;
  radius: number;
  path: string | null;
  className?: string;
  layer?: string;
  isClipShape?: boolean;
}

function SectorShape({
  center,
  radius,
  path,
  className,
  layer,
  isClipShape = false
}: SectorShapeProps) {
  const sharedProps = {
    className,
    'data-sector-layer': layer,
    'data-sector-clip-shape': isClipShape ? '' : undefined
  };

  if (path === null) {
    return <circle {...sharedProps} cx={center} cy={center} r={radius} />;
  }

  return <path {...sharedProps} d={path} />;
}

export const DialProgressSector = memo(function DialProgressSector({
  angle,
  center = 160,
  radius = 119
}: DialProgressSectorProps) {
  const geometry = describeSector(angle, center, radius);
  const clipId = useId();

  if (geometry.kind === 'empty') {
    return null;
  }

  const path =
    geometry.kind === 'full'
      ? null
      : [
          `M ${center} ${center}`,
          `L ${center} ${center - radius}`,
          `A ${radius} ${radius} 0 ${geometry.largeArc} 1 ${geometry.endX} ${geometry.endY}`,
          'Z'
        ].join(' ');
  const shapeProps = { center, radius, path };
  const contactRadius = radius * 0.626;

  return (
    <g className="dial-sector-stack" data-sector-stack aria-hidden="true">
      <defs>
        <clipPath id={clipId}>
          <SectorShape {...shapeProps} isClipShape />
        </clipPath>
      </defs>
      <SectorShape
        {...shapeProps}
        className="dial-sector dial-sector__recess-bed"
        layer="recess-bed"
      />
      <SectorShape
        {...shapeProps}
        className="dial-sector dial-sector__material"
        layer="material"
      />
      <SectorShape
        {...shapeProps}
        className="dial-sector dial-sector__ambient-occlusion"
        layer="ambient-occlusion"
      />
      <g clipPath={`url(#${clipId})`}>
        <SectorShape
          {...shapeProps}
          className="dial-sector dial-sector__inner-shadow"
          layer="inner-shadow"
        />
        <SectorShape
          {...shapeProps}
          className="dial-sector dial-sector__inner-bevel"
          layer="inner-bevel"
        />
        <SectorShape
          {...shapeProps}
          className="dial-sector dial-sector__edge-highlight"
          layer="edge-highlight"
        />
        <circle
          className="dial-sector__contact-shadow"
          data-sector-contact="shadow"
          cx={center}
          cy={center}
          r={contactRadius}
        />
        <circle
          className="dial-sector__contact-highlight"
          data-sector-contact="highlight"
          cx={center}
          cy={center}
          r={contactRadius}
        />
      </g>
    </g>
  );
});
