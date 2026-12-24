// Der Hangar: ein offener Raum von genau einem Bildschirm. Über ihm liegt in der Welt noch Platz für das Loch,
// das der Boss am Ende in die obere Wand sprengt, und den dunklen Gang dahinter.
import { SICHT_B, SICHT_H } from '../kern/werte.js';

export const WAND = 40;
export const OBEN = 200;                      // hier beginnt der Hangar, darüber ist nur Wand
export const LINKS = WAND, RECHTS = SICHT_B - WAND, DECKE = OBEN + WAND, UNTEN = OBEN + SICHT_H - WAND;
export const MITTE = { x: SICHT_B / 2, y: OBEN + SICHT_H / 2 };
export const TORE = [{ x: WAND / 2, y: MITTE.y }, { x: SICHT_B - WAND / 2, y: MITTE.y }];      // Rolltore für neue Drohnen

const LOCH_B = 160;
export const LOCH = {
  x: MITTE.x - LOCH_B / 2, y: WAND, b: LOCH_B, h: OBEN - WAND, seite: 3,
  tuer: { x: MITTE.x - LOCH_B / 2, y: OBEN, b: LOCH_B, h: WAND },
};

const HOEHE = OBEN + SICHT_H;
// Was die Kamera zeigt: beim Ankommen auch den Aufzug, im Kampf nur den Hangar, danach auch den Gang
export const BILD = {
  ankunft: { x: 0, y: OBEN, b: SICHT_B, h: SICHT_H + 240 },
  kampf: { x: 0, y: OBEN, b: SICHT_B, h: SICHT_H },
  danach: { x: 0, y: 0, b: SICHT_B, h: HOEHE },
};

export const arena = () => ({
  breite: SICHT_B, hoehe: HOEHE,
  start: { x: MITTE.x, y: UNTEN - 80 },       // mit Aufzug gilt dessen Kabine
  waende: [
    { x: 0, y: 0, b: SICHT_B, h: DECKE }, { x: 0, y: UNTEN, b: SICHT_B, h: WAND },
    { x: 0, y: DECKE, b: WAND, h: UNTEN - DECKE }, { x: RECHTS, y: DECKE, b: WAND, h: UNTEN - DECKE },
  ],
  loch: LOCH,
  bildrand: BILD.ankunft,
});

// Schiebt eine Stelle so weit in den Raum, dass rundherum rand frei bleibt.
export const imHangar = (p, rand) => ({
  x: Math.max(LINKS + rand, Math.min(RECHTS - rand, p.x)), y: Math.max(DECKE + rand, Math.min(UNTEN - rand, p.y)),
});
