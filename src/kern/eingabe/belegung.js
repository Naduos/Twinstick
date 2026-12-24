// Manche Controller meldet der Browser ohne Standardbelegung. Dann liegen L2 und R2
// mitten zwischen den Achsen, und der rechte Stick hat je nach Modell andere Nummern.
const STANDARD = { x: 2, y: 3 };
const PLAYSTATION = { x: 2, y: 5 };    // L2/R2 auf 3 und 4
const XBOX = { x: 3, y: 4 };           // L2/R2 auf 2 und 5

const erkannt = new Map();             // Controller -> sicher erkannte Belegung

// Losgelassene Schultertasten stehen auf -1, ein losgelassener Stick auf 0.
const losgelassen = (v) => v < -0.9;
const mittig = (v) => Math.abs(v) < 0.5;

export function rechterStick(pad) {
  if (pad.mapping === 'standard' || pad.axes.length < 6) return STANDARD;
  const name = `${pad.index} ${pad.id}`;
  if (!erkannt.has(name)) {
    const [, , a2, a3, a4, a5] = pad.axes;
    if (losgelassen(a3) && losgelassen(a4) && mittig(a2) && mittig(a5)) erkannt.set(name, PLAYSTATION);
    else if (losgelassen(a2) && losgelassen(a5) && mittig(a3) && mittig(a4)) erkannt.set(name, XBOX);
  }
  // Noch nicht sicher (manche melden zuerst überall 0): nach dem Namen gehen.
  return erkannt.get(name) ?? (/xbox|x-box|xinput|045e/i.test(pad.id) ? XBOX : PLAYSTATION);
}

// 8BitDo über Bluetooth: L1 und R1 liegen auf 6 und 7 (laut SDL_GameControllerDB).
// A liegt dort auf 0 und B auf 1.
export const bitdo = (pad) => pad.mapping !== 'standard' && /8bitdo|2dc8/i.test(pad.id) && pad.buttons.length > 11;

export function schultertasten(pad) {
  return bitdo(pad) ? { links: 6, rechts: 7 } : { links: 4, rechts: 5 };
}

export const startTaste = (pad) => (bitdo(pad) ? 11 : 9);
