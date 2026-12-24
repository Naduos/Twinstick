import { stick } from './format.js';
import { rechterStick } from './belegung.js';

// Standardbelegung für XInput: 0 = A, 4 = L1, 5 = R1
let gesperrt = false;
export const controllerGesperrt = () => gesperrt;

export function alleController() {
  if (gesperrt) return [];
  try {
    return [...(navigator.getGamepads?.() ?? [])].filter((p) => p?.connected);
  } catch {                           // z. B. in der Vorschau einer App verboten
    gesperrt = true;
    return [];
  }
}

export function leseController(pad) {
  const achse = rechterStick(pad);
  const zielen = stick(pad.axes[achse.x] ?? 0, pad.axes[achse.y] ?? 0);
  return {
    bewegen: stick(pad.axes[0] ?? 0, pad.axes[1] ?? 0),
    zielen,
    feuern: zielen.x !== 0 || zielen.y !== 0,
    schulterL: !!pad.buttons[4]?.pressed,
    schulterR: !!pad.buttons[5]?.pressed,
  };
}

// Ohne Standardbelegung liegt die untere Taste (A oder X) manchmal auf 1 statt 0.
export const mitspielenGedrueckt = (pad) =>
  !!pad.buttons[0]?.pressed || (pad.mapping !== 'standard' && !!pad.buttons[1]?.pressed);
