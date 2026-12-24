// Was am Boden liegt: z.funde = [{ id, x, y, radius, gegenstand }]. gegenstand ist derselbe wie in den Slots.
import { neueId } from '../kern/schaden.js';
import { abstand, freierPlatz } from './platz.js';

export { abstand };
export const RADIUS = 16;
const ABSTAND = 60;                    // so weit liegen zwei Funde mindestens auseinander

// Hier liegt noch kein anderer Fund
export const nebenFunden = (z, ausser) => (p) => z.funde.every((f) => f === ausser || abstand(f, p) >= ABSTAND);

export function legeHin(z, { gegenstand, x, y }) {
  const p = freierPlatz(z, x, y, nebenFunden(z));
  z.funde.push({ id: neueId(z), x: p.x, y: p.y, altX: p.x, altY: p.y, radius: RADIUS, gegenstand });
}
