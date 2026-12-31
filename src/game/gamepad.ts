import { useEffect, useRef } from 'react';

export interface GamepadActionHandlers {
  onConfirm?: () => void;
  onCancel?: () => void;
  onSpecial?: () => void;
  onToggleAuto?: () => void;
  onToggleSpeed?: () => void;
  onPause?: () => void;
  onMoveAxis?: (dir: -1 | 1) => void;
}

const AXIS_DEADZONE = 0.45;
const AXIS_REPEAT_MS = 180;

/**
 * Zero-dependency Gamepad API poller (Xbox / PlayStation / Steam Deck).
 * Edge-triggered buttons + repeat-throttled horizontal stick/D-pad.
 * Mapping: A(0) confirm, B(1) cancel, X(2)/Y(3) special, LB(4) auto,
 * RB(5) speed, Start(9) pause, D-pad/Stick left/right move.
 */
export function useGamepadActions(
  handlers: GamepadActionHandlers,
  enabled = true
): void {
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || typeof navigator === 'undefined') {
      return;
    }
    if (typeof navigator.getGamepads !== 'function') {
      return;
    }

    let rafId = 0;
    const prevButtons = new Map<number, boolean[]>();
    let lastAxisAt = 0;
    let lastAxisDir: -1 | 0 | 1 = 0;

    const tick = (now: number) => {
      const pads = navigator.getGamepads();
      for (let i = 0; i < pads.length; i++) {
        const pad = pads[i];
        if (!pad || !pad.connected) continue;

        const prev = prevButtons.get(i) ?? [];
        const pressed = (idx: number): boolean => {
          const isDown = Boolean(pad.buttons[idx]?.pressed);
          return isDown && !prev[idx];
        };

        const h = handlersRef.current;
        if (pressed(0)) h.onConfirm?.();
        if (pressed(1)) h.onCancel?.();
        if (pressed(2) || pressed(3)) h.onSpecial?.();
        if (pressed(4)) h.onToggleAuto?.();
        if (pressed(5)) h.onToggleSpeed?.();
        if (pressed(9)) h.onPause?.();

        let dir: -1 | 0 | 1 = 0;
        const axisX = pad.axes[0] ?? 0;
        if (pad.buttons[14]?.pressed || axisX < -AXIS_DEADZONE) dir = -1;
        else if (pad.buttons[15]?.pressed || axisX > AXIS_DEADZONE) dir = 1;

        if (dir !== 0) {
          if (dir !== lastAxisDir || now - lastAxisAt >= AXIS_REPEAT_MS) {
            lastAxisDir = dir;
            lastAxisAt = now;
            h.onMoveAxis?.(dir);
          }
        } else {
          lastAxisDir = 0;
        }

        prevButtons.set(
          i,
          pad.buttons.map((b) => Boolean(b?.pressed))
        );
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [enabled]);
}
