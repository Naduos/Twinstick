import { stick } from './format.js';

// Standardbelegung für XInput: 0 = A, 4 = L1, 5 = R1
export const alleController = () => [...(navigator.getGamepads?.() ?? [])].filter((p) => p?.connected);

export function leseController(pad) {
  const zielen = stick(pad.axes[2] ?? 0, pad.axes[3] ?? 0);
  return {
    bewegen: stick(pad.axes[0] ?? 0, pad.axes[1] ?? 0),
    zielen,
    feuern: zielen.x !== 0 || zielen.y !== 0,
    schulterL: !!pad.buttons[4]?.pressed,
    schulterR: !!pad.buttons[5]?.pressed,
  };
}
export const mitspielenGedrueckt = (pad) => !!pad.buttons[0]?.pressed;
