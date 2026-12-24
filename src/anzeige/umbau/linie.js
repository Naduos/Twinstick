// Gelbe Linie vom ausgewählten Fenster zum Slot am großen Roboter, der Slot ist gelb umrandet.
import { REIHEN, UMRISS } from '../../kern/pixel/farben.js';
import { ROBOTER_Y } from './masse.js';

// Wo die Slots am großen Roboter sind, von seiner Mitte aus: x, y, b, h
const ORTE = { standardwaffe: [-7, -49, 17, 34], schulterL: [-37, -31, 24, 52], schulterR: [13, -31, 24, 52], ruecken: [-20, 17, 41, 22] };
const UNTEN = 43;                      // so weit unter der Mitte geht die Linie um den Roboter herum
const GELB = REIHEN.gelb[4];

// (wx, wy): Rand des Fensters. seite: 1 = das Fenster steht rechts vom Roboter, -1 = links
export function maleSlotlinie(stift, slot, rx, wx, wy, seite) {
  const [ox, oy, b, h] = ORTE[slot], x = rx + ox, y = ROBOTER_Y + oy, knick = wx - seite * 5;
  const punkte = [[wx, wy], [knick, wy]];
  if (slot === (seite > 0 ? 'schulterL' : 'schulterR')) {              // auf der anderen Seite des Roboters
    const unten = ROBOTER_Y + UNTEN, mitte = x + (b >> 1);
    punkte.push([knick, unten], [mitte, unten], [mitte, y + h]);
  } else punkte.push([knick, y + (h >> 1)], [seite > 0 ? x + b : x - 1, y + (h >> 1)]);
  for (const [dick, farbe] of [[3, UMRISS], [1, GELB]]) {
    const d = (dick - 1) / 2;
    for (let i = 1; i < punkte.length; i++) {
      const [ax, ay] = punkte[i - 1], [zx, zy] = punkte[i];
      stift.kasten(Math.min(ax, zx) - d, Math.min(ay, zy) - d, Math.abs(zx - ax) + dick, Math.abs(zy - ay) + dick, farbe);
    }
  }
  stift.rand(x - 1, y - 1, b + 2, h + 2, UMRISS);
  stift.rand(x, y, b, h, GELB);
}
