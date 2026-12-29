import { useEffect, useRef } from 'react';

interface KeyboardShortcuts {
  onToggle: () => void;
  onReset: () => void;
}

/** Page-wide shortcuts that stay out of the way of focused buttons and open dialogs. */
export function useKeyboardShortcuts(shortcuts: KeyboardShortcuts): void {
  const latest = useRef(shortcuts);
  useEffect(() => {
    latest.current = shortcuts;
  });

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target instanceof Element ? event.target : null;
      if (
        event.repeat ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        target?.closest('button, input, select, textarea, a') ||
        document.querySelector('dialog[open]')
      ) {
        return;
      }

      if (event.key === ' ') {
        event.preventDefault();
        latest.current.onToggle();
      } else if (event.key === 'r' || event.key === 'R') {
        latest.current.onReset();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);
}
