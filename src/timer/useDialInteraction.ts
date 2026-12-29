import { useCallback, useEffect, useRef } from 'react';
import type { KeyboardEventHandler, PointerEvent, PointerEventHandler } from 'react';
import { vibrateIfSupported } from '../device/vibration';
import { angleToMinute, minuteDelta, pointToDialAngle } from './angle';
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

interface DialDrag {
  pointerId: number;
  /** Minute mark currently under the pointer. */
  position: number;
  /** Unwrapped minutes, so the dial stops at 1 and 60 instead of jumping between them. */
  travel: number;
  moved: boolean;
}

function pointerMinute(event: PointerEvent<SVGSVGElement>): number {
  return angleToMinute(pointToDialAngle(event, event.currentTarget.getBoundingClientRect()));
}

export function useDialInteraction({
  disabled,
  minutes,
  vibrationEnabled,
  onMinutesChange
}: DialInteractionOptions): DialInteractionHandlers {
  const drag = useRef<DialDrag | null>(null);
  const lastMinute = useRef(minutes);

  useEffect(() => {
    lastMinute.current = minutes;
  }, [minutes]);

  const applyMinute = useCallback(
    (nextMinute: number) => {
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
      if (disabled || drag.current || event.button > 0) {
        return;
      }

      const position = pointerMinute(event);
      drag.current = { pointerId: event.pointerId, position, travel: position, moved: false };
      event.currentTarget.setPointerCapture?.(event.pointerId);
      applyMinute(position);
    },
    [applyMinute, disabled]
  );

  const onPointerMove = useCallback<PointerEventHandler<SVGSVGElement>>(
    (event) => {
      const current = drag.current;
      if (disabled || !current || current.pointerId !== event.pointerId) {
        return;
      }

      const position = pointerMinute(event);
      const delta = minuteDelta(current.position, position);
      if (delta === 0) {
        return;
      }

      // Winding clockwise from twelve o'clock starts at zero, like a physical timer.
      const windsFromTop = !current.moved && current.position === 60 && delta > 0;
      current.travel = (windsFromTop ? 0 : current.travel) + delta;
      current.position = position;
      current.moved = true;
      applyMinute(clampMinutes(current.travel));
    },
    [applyMinute, disabled]
  );

  const finishPointer = useCallback<PointerEventHandler<SVGSVGElement>>((event) => {
    if (drag.current?.pointerId !== event.pointerId) {
      return;
    }
    drag.current = null;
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
      } else if (event.key === 'PageUp') {
        nextMinute = clampMinutes(minutes + 5);
      } else if (event.key === 'PageDown') {
        nextMinute = clampMinutes(minutes - 5);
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
