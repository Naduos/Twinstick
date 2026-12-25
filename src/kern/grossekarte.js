// Ist an diesem Bildschirm gerade die große Karte offen? Nur fürs Malen, online hat jeder seine eigene.
// Auf und zu geht sie in lauf.js, der Stand steht in z.karte. In Menüs und nach dem Ende ist sie nicht zu sehen.
import { onlineStand } from './netz/sitzung.js';
import { hatKarte } from './lauf.js';

export function karteOffen(z) {
  if (!hatKarte(z) || z.pause || z.countdown > 0) return false;
  const online = onlineStand();
  return online ? z.karte[online.platz] : z.karte.some(Boolean);
}
