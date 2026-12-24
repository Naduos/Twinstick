// Tausendfüßer: vergräbt sich, ist dann nicht zu treffen und kommt unter dem Sand näher. Vor dem Sprung bebt der Sand an
// der Stelle eine Sekunde lang. Danach kriecht er kurz oben herum, bevor er wieder verschwindet.
import { figur, maleFigur } from '../../../kern/pixel/bilder.js';
import { imWeg, kreiseTreffen } from '../../../kern/kollision.js';
import { UNVERWUNDBAR } from '../../../kern/bosse.js';
import { fahre, jage, wechsle } from '../../../kern/gegner/verhalten.js';
import { linieFrei, richtung, wegFrei } from '../../../kern/gegner/wegsuche.js';
import { lebende, verletze } from '../../../kern/schaden.js';
import { melde } from '../../../kern/systeme.js';
import { FLACH, RUND, kreis, linie } from '../../bilder/teile.js';
import { maleGegner, punkt } from '../bild.js';
import { lenke } from '../hilfen.js';
import { eigenerGegner } from '../werte.js';

const UNTEN = 330;                     // Tempo unter dem Sand
const SPRINGT_AB = 250;
const BEBEN = 60, SPRUNG = 40, OBEN = 150, GRABEN = 26, MINDESTENS = 70;
const WEIT = 330, HOCH = 60;
const FERN = -5000;                    // solange er unten ist, liegt er weit weg, damit ihn nichts trifft
const LAENGE = 12, BILDER = 6;

const teile = (n, streck) => {
  const pfad = Array.from({ length: LAENGE }, (_, i) => [(i - LAENGE / 2) * 5, streck ? -Math.sin((i / (LAENGE - 1)) * Math.PI) * 6 : Math.sin(i * 0.62 - (n / BILDER) * 6.283) * 7]), kopf = LAENGE - 1;
  const w = pfad.map((p, i) => { const a = pfad[Math.max(0, i - 1)], b = pfad[Math.min(kopf, i + 1)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); }), t = [];
  pfad.forEach(([x, y], i) => {
    if (i === kopf) return;
    for (const s of [-1, 1]) { const v = w[i] + s * (1.45 + Math.sin(i * 1.7 + n) * 0.35), g = 5 + 5 * Math.min(1, (i + 2) / 5); t.push(linie(x, y, x + Math.cos(v) * g, y + Math.sin(v) * g, 1.6, 'orange', 3)); }
  });
  pfad.forEach(([x, y], i) => t.push(kreis(x, y, i === kopf ? 5.4 : 2.6 + 2.4 * Math.min(1, (i + 1) / 5), i === kopf ? 'gegner' : i % 2 ? 'violett' : 'chitin', i === kopf ? 2 : i % 2 ? 1 : 4, RUND)));
  const [x, y] = pfad[kopf], q = (a, r) => [x + Math.cos(w[kopf] + a) * r, y + Math.sin(w[kopf] + a) * r];
  for (const s of [-1, 1]) t.push(linie(...q(s * 0.7, 5), ...q(s * 0.55, 10), 2.2, 'orange', 4), linie(...q(s * 0.55, 10), ...q(s * 0.16, 12), 1.8, 'orange', 4), kreis(...q(s * 0.6, 3.2), 1.2, 'gelb', 5, FLACH));
  return t;
};
const loch = () => [kreis(0, 0, 11, 'sand', 1, { rost: 0.7 }), kreis(0, 0, 9, 'sand', 3, { rost: 0.7 }), kreis(1, 1, 6.5, 'chitin', 1, FLACH), kreis(0, 0, 4, 'chitin', 0, FLACH)];

function tauche(z, g) {
  g.unten = { x: g.x, y: g.y, radius: 18, blick: g.blick, tempo: UNTEN };
  Object.assign(g, { x: FERN - g.id * 100, y: FERN, schonBis: UNVERWUNDBAR });
  wechsle(z, g, 'unten', MINDESTENS);
}
function kommHoch(z, g) {
  const { x, y } = g.unten;
  Object.assign(g, { x, y, altX: x, altY: y, schonBis: 0, unten: null, loch: { x, y } });
}

eigenerGegner({
  name: 'biom1-tausendfuesser', level: 2, leben: 230, schaden: 25, tempo: 130, radius: 27, zaehlt: 'zaeh',
  neu(z, g) { g.unten = null; g.loch = null; g.schonBis = UNVERWUNDBAR; wechsle(z, g, 'wartet'); },
  handle(z, g, lage) {
    if (g.zustand === 'wartet') { tauche(z, g); return; }
    if (g.unten) {
      const u = g.unten, da = lebende(lage.spieler), weit2 = (s) => (s.x - u.x) ** 2 + (s.y - u.y) ** 2, ziel = da.reduce((a, b) => (weit2(b) < weit2(a) ? b : a)), weit = Math.sqrt(weit2(ziel));
      if (g.zustand === 'unten') {
        const frei = wegFrei(z, u, ziel, u.radius);
        if (z.schritt >= g.bis && weit < SPRINGT_AB && linieFrei(z, u, ziel, 10) && !imWeg(z, u.x, u.y, g.radius)) {
          melde(z, 'geraeusch', { name: 'biom1-beben', x: u.x, y: u.y });
          wechsle(z, g, 'bebt', BEBEN);
        } else if (weit > 60 || !frei) jage(z, u, { ziel, frei });
      } else if (z.schritt >= g.bis) {
        kommHoch(z, g);
        g.blick = richtung(g, ziel);
        melde(z, 'geraeusch', { name: 'biom1-hervor', x: g.x, y: g.y });
        wechsle(z, g, 'springt', SPRUNG);
      }
      return;
    }
    const opfer = lage.spieler.find((s) => kreiseTreffen(g, s));
    if (opfer && g.zustand !== 'graebt') verletze(z, opfer, g.zustand === 'springt' ? g.schaden : g.schaden * 0.4, g.id);
    if (g.zustand === 'springt') {
      if (fahre(z, g, g.blick, (WEIT * 60) / SPRUNG) || z.schritt >= g.bis) wechsle(z, g, 'oben', OBEN);
    } else if (g.zustand === 'oben') {
      g.blick = lenke(g.blick, richtung(g, lage.ziel), 0.05);
      fahre(z, g, g.blick, g.tempo);
      if (z.schritt >= g.bis) wechsle(z, g, 'graebt', GRABEN);
    } else if (z.schritt >= g.bis) tauche(z, g);
  },
  warne(ctx, z, g) {
    if (g.loch && g.zustand === 'springt') maleFigur(ctx, figur('biom1/erdloch', 30, 30, loch), g.loch.x, g.loch.y);
    if (g.zustand !== 'bebt') return;
    const t = 1 - (g.bis - z.schritt) / BEBEN, { x, y } = g.unten;
    for (let i = 0; i < 70; i++) {                                 // der Sand hüpft, immer stärker
      const w = i * 2.4, r = Math.sqrt(i / 70) * (30 + 24 * t), huepf = Math.abs(Math.sin(z.schritt * 0.55 + i * 1.7)) * (4 + 13 * t);
      punkt(ctx, x + Math.cos(w) * r, y + Math.sin(w) * r * 0.85, 'biom1-sand', 0, 3, 2);
      punkt(ctx, x + Math.cos(w) * r, y + Math.sin(w) * r * 0.85 - huepf, 'biom1-sand', i % 3 ? 5 : 1, 3, 3);
    }
  },
  malePixel(ctx, z, g, x, y) {
    if (g.unten || g.zustand === 'wartet') return;
    const springt = g.zustand === 'springt', t = springt ? 1 - (g.bis - z.schritt) / SPRUNG : 0, h = 4 * t * (1 - t) * HOCH, n = springt ? 0 : Math.floor(z.schritt / 4) % BILDER;
    if (g.zustand === 'graebt') ctx.globalAlpha = Math.max(0.1, (g.bis - z.schritt) / GRABEN);
    maleGegner(ctx, g, x, y - h, `${n}/${springt}`, 92, () => teile(n, springt), { hoehe: springt ? 6 : 2, schein: null });
    ctx.globalAlpha = 1;
    if (g.zustand === 'graebt') for (let i = 0; i < 14; i++) punkt(ctx, x + ((i * 37) % 90) - 45, y + ((i * 53) % 50) - 25 - ((z.schritt * 2 + i * 5) % 20), 'biom1-sand', i % 2 ? 5 : 2, 2, 2);
  },
});
