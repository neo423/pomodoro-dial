import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { DialProgressSector } from './DialProgressSector';
import { TimerDial } from './TimerDial';
import type { TimerSnapshot } from './timer.types';

const visualLayerNames = [
  'recess-bed',
  'material',
  'ambient-occlusion',
  'inner-shadow',
  'inner-bevel',
  'edge-highlight'
];

describe('DialProgressSector', () => {
  it.each([
    { angle: 150, label: '25 分鐘' },
    { angle: 90, label: '15 分鐘' },
    { angle: 30, label: '5 分鐘' },
    { angle: 6, label: '接近 0 分鐘' }
  ])('讓 $label 的所有材質層共用同一份動態幾何', ({ angle }) => {
    const { container } = render(
      <svg>
        <DialProgressSector angle={angle} />
      </svg>
    );

    const layers = visualLayerNames.map((name) =>
      container.querySelector(`[data-sector-layer="${name}"]`)
    );
    const clipShape = container.querySelector('[data-sector-clip-shape]');

    expect(layers.every(Boolean)).toBe(true);
    expect(clipShape).toBeInTheDocument();
    expect(new Set([...layers, clipShape].map((layer) => layer?.getAttribute('d'))).size).toBe(1);
    expect(container.querySelectorAll('[data-sector-contact]')).toHaveLength(2);
  });

  it('完整 60 分鐘時讓每一層保持完整圓形', () => {
    const { container } = render(
      <svg>
        <DialProgressSector angle={360} />
      </svg>
    );

    const layers = visualLayerNames.map((name) =>
      container.querySelector(`[data-sector-layer="${name}"]`)
    );
    const clipShape = container.querySelector('[data-sector-clip-shape]');

    expect(layers.every((layer) => layer?.tagName.toLowerCase() === 'circle')).toBe(true);
    expect(clipShape?.tagName.toLowerCase()).toBe('circle');
    expect(new Set([...layers, clipShape].map((layer) => layer?.getAttribute('r')))).toEqual(
      new Set(['119'])
    );
  });

  it('0 分鐘時完全移除 Sector 與其陰影，避免殘影', () => {
    const { container } = render(
      <svg>
        <DialProgressSector angle={0} />
      </svg>
    );

    expect(container.querySelector('[data-sector-stack]')).not.toBeInTheDocument();
    expect(container.querySelector('[data-sector-contact]')).not.toBeInTheDocument();
  });
});

describe('TimerDial sector definitions', () => {
  it('只宣告一次穩定的材質、凹槽與接觸陰影資源', () => {
    const snapshot: TimerSnapshot = {
      state: 'idle',
      selectedMinutes: 25,
      remainingMilliseconds: 25 * 60_000,
      endAt: null
    };
    const { container } = render(
      <TimerDial
        snapshot={snapshot}
        vibrationEnabled={false}
        onMinutesChange={() => undefined}
        onPrimaryAction={() => undefined}
      />
    );

    [
      'timer-sector-material-gradient',
      'timer-sector-occlusion-gradient',
      'timer-sector-wall-gradient',
      'timer-sector-edge-highlight-gradient',
      'timer-sector-contact-shadow-gradient',
      'timer-sector-contact-highlight-gradient',
      'timer-sector-wall-soften',
      'timer-sector-contact-soften'
    ].forEach((id) => {
      expect(container.querySelectorAll(`#${id}`)).toHaveLength(1);
    });

    ['timer-sector-wall-soften', 'timer-sector-contact-soften'].forEach((id) => {
      const filter = container.querySelector(`#${id}`);

      expect(filter).toHaveAttribute('filterUnits', 'userSpaceOnUse');
      expect(filter).toHaveAttribute('x', '0');
      expect(filter).toHaveAttribute('y', '0');
      expect(filter).toHaveAttribute('width', '320');
      expect(filter).toHaveAttribute('height', '320');
    });
  });
});
