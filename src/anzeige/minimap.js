// Malt die Minimap oben rechts: ein Ausschnitt um die Spieler, etwa zwei Räume in jede Richtung.
import { SICHT_B } from '../kern/werte.js';
import { lebende } from '../kern/schaden.js';
import { PIXEL, leinwand } from '../kern/pixel/bilder.js';
import { REIHEN, SPIELERREIHE, UMRISS } from '../kern/pixel/farben.js';
import { gegnerInSicht } from './erkundung.js';
import { MASS, kartenfarben, neueKarte } from './karte.js';

const PUNKT = PIXEL / 2;                             // so groß ist ein Kartenfeld auf dem Bildschirm
const B = 160, H = 144;                              // Größe in Kartenfeldern, B ist ein Sechstel des Bildschirms
const ABSTAND = 16;                                  // zum Bildschirmrand
const LINKS = SICHT_B - ABSTAND - B * PUNKT;

// Nur Zwischenspeicher, gehört nicht zum Spielstand
let welt = null, karte = null, stand = '', bild = null;

function hole(z) {
  if (welt !== z.welt) { welt = z.welt; karte = neueKarte(welt); stand = ''; }
  const neu = JSON.stringify(z.minimap);
  if (stand === neu) return bild;
  stand = neu;
  bild = leinwand(karte.b, karte.h);
  const ctx = bild.getContext('2d');
  kartenfarben(karte, z.minimap).forEach((f, n) => {
    if (!f) return;
    ctx.fillStyle = f;
    ctx.fillRect(n % karte.b, Math.floor(n / karte.b), 1, 1);
  });
  return bild;
}

export function maleMinimap(ctx, z, { pos }) {
  if (!z.welt.raeume || z.phase === 'start') return;               // Testräume haben keine Karte
  const bild = hole(z), mitte = pos(z.kamera);
  const x0 = Math.round(mitte.x / MASS - B / 2), y0 = Math.round(mitte.y / MASS - H / 2);

  ctx.translate(LINKS, ABSTAND);
  ctx.scale(PUNKT, PUNKT);                           // ab hier ist 1 = ein Kartenfeld
  ctx.imageSmoothingEnabled = false;
  ctx.beginPath(); ctx.rect(0, 0, B, H); ctx.clip();

  ctx.globalAlpha = 0.5;
  ctx.fillStyle = UMRISS;
  ctx.fillRect(0, 0, B, H);
  ctx.globalAlpha = 0.75;
  ctx.drawImage(bild, -x0, -y0);
  ctx.strokeStyle = REIHEN.metall[2];
  ctx.lineWidth = 2;                                 // die äußere Hälfte ist abgeschnitten
  ctx.strokeRect(0, 0, B, H);

  ctx.globalAlpha = 1;
  const punkt = (o, rand, farbe) => {                 // ein Quadrat mit dunklem Umriss, rand = Felder um die Mitte
    const p = pos(o), x = Math.floor(p.x / MASS) - x0, y = Math.floor(p.y / MASS) - y0;
    ctx.fillStyle = UMRISS;
    ctx.fillRect(x - rand - 1, y - rand - 1, 2 * rand + 3, 2 * rand + 3);
    ctx.fillStyle = farbe;
    ctx.fillRect(x - rand, y - rand, 2 * rand + 1, 2 * rand + 1);
  };
  for (const g of gegnerInSicht(z)) punkt(g, 1, REIHEN.rot[4]);
  for (const s of lebende(z.spieler)) punkt(s, 2, REIHEN[SPIELERREIHE[s.platz]][4]);
}
