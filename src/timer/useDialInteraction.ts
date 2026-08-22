import { useCallback, useEffect, useRef } from 'react';
import type { KeyboardEventHandler, PointerEventHandler } from 'react';
import { vibrateIfSupported } from '../device/vibration';
import { angleToMinute, pointToDialAngle } from './angle';
import { clampMinutes } from './time';

interface DialInteractionOptions {
  disabled: boolean;
  minutes: number;
  vibrationEnabled: boolean;
  onMinutesChange: (minutes: number) => void;
}

interface DialInteractionHandlers {
  onPointerDown: PointerEventHandler<SVGSVGElement>;
  onPointerMove: PointerEventHandler<SVGSVGElement>;
  onPointerUp: PointerEventHandler<SVGSVGElement>;
  onPointerCancel: PointerEventHandler<SVGSVGElement>;
  onKeyDown: KeyboardEventHandler<SVGSVGElement>;
}

export function useDialInteraction({
  disabled,
  minutes,
  vibrationEnabled,
  onMinutesChange
}: DialInteractionOptions): DialInteractionHandlers {
  const dragging = useRef(false);
  const lastMinute = useRef(minutes);

  useEffect(() => {
    lastMinute.current = minutes;
  }, [minutes]);

  const applyPointer = useCallback(
    (event: React.PointerEvent<SVGSVGElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      const angle = pointToDialAngle(event, rect);
      const nextMinute = angleToMinute(angle);

      if (nextMinute === lastMinute.current) {
        return;
      }

      lastMinute.current = nextMinute;
      onMinutesChange(nextMinute);
      if (vibrationEnabled) {
        vibrateIfSupported(4);
      }
    },
    [onMinutesChange, vibrationEnabled]
  );

  const onPointerDown = useCallback<PointerEventHandler<SVGSVGElement>>(
    (event) => {
      if (disabled) {
        return;
      }

      dragging.current = true;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      applyPointer(event);
    },
    [applyPointer, disabled]
  );

  const onPointerMove = useCallback<PointerEventHandler<SVGSVGElement>>(
    (event) => {
      if (!disabled && dragging.current) {
        applyPointer(event);
      }
    },
    [applyPointer, disabled]
  );

  const finishPointer = useCallback<PointerEventHandler<SVGSVGElement>>((event) => {
    dragging.current = false;
    if (event.currentTarget.hasPointerCapture?.(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }, []);

  const onKeyDown = useCallback<KeyboardEventHandler<SVGSVGElement>>(
    (event) => {
      if (disabled) {
        return;
      }

      let nextMinute: number | null = null;
      if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
        nextMinute = clampMinutes(minutes + 1);
      } else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
        nextMinute = clampMinutes(minutes - 1);
      } else if (event.key === 'Home') {
        nextMinute = 1;
      } else if (event.key === 'End') {
        nextMinute = 60;
      }

      if (nextMinute !== null) {
        event.preventDefault();
        lastMinute.current = nextMinute;
        onMinutesChange(nextMinute);
      }
    },
    [disabled, minutes, onMinutesChange]
  );

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: finishPointer,
    onPointerCancel: finishPointer,
    onKeyDown
  };
}
