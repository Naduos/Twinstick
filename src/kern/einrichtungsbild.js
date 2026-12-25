// Malt Einrichtung mit Rissen, Aufblitzen und Blinken, dazu Trümmer und Explosionen.
import { system } from './systeme.js';
import { maleBeben, maleSog } from './pixel/sog.js';
import { BLINKEN } from './einrichtung.js';
import { SICHT_B, SICHT_H } from './werte.js';
import { PIXEL, figurAus, maleFigur, maleSchein } from './pixel/bilder.js';
import { baue } from './pixel/figur.js';
import { REIHEN } from './pixel/farben.js';
import { alsTruemmer, gefaerbt, mitRissen } from './pixel/schaeden.js';
import { deckkraftVon, maleExplosion, maleWarnkreis } from './pixel/explosion.js';

const BLITZ = 5;                                     // Schritte, die ein Treffer aufblitzt
const UM = 200;                                      // so weit reichen Licht und Warnkreis über ein Ding hinaus
const bilder = new Map();

const imBild = (d, { links, oben }) => d.x > links - UM && d.x < links + SICHT_B + UM && d.y > oben - UM && d.y < oben + SICHT_H + UM;

// Meldet das Aussehen einer Art an. b und h in Bildpunkten, teile wie in pixel/figur.js,
// licht { farbe, radius } ist freiwillig.
export const einrichtungsbild = (art, bild) => bilder.set(art, bild);

// Fehlt das Bild, sieht man einen grauen Kasten.
const ersatz = (d) => ({
  b: Math.ceil((d.b ?? 2 * (d.radius ?? 20)) / PIXEL) + 2, h: Math.ceil((d.h ?? 2 * (d.radius ?? 20)) / PIXEL) + 2,
  teile() { return [{ form: 'kasten', b: this.b - 2, h: this.h - 2, farbe: 'metall', ton: 2 }]; },
});

const ZUSTAND = {
  heil: (f) => f,
  risse: mitRissen,
  blitz: (f) => gefaerbt(f, REIHEN.metall[5]),
  blinkt: (f) => gefaerbt(f, REIHEN.feuer[4]),
  truemmer: alsTruemmer,
};

function bildVon(d, zustand) {
  const e = bilder.get(d.art) ?? ersatz(d), viertel = d.viertel ?? 0, quer = viertel % 2;
  return figurAus(`ding/${d.art}/${viertel}/${zustand}/${bilder.has(d.art) ? '' : `${e.b}x${e.h}`}`, () =>
    ZUSTAND[zustand](baue(quer ? e.h : e.b, quer ? e.b : e.h, e.teile(), viertel * (Math.PI / 2))));
}

// Das Blinken wird zum Schluss schneller.
function blinktGerade(z, d) {
  const rest = d.knalltAb - z.schritt;
  return rest > BLINKEN / 2 ? rest % 10 < 5 : rest % 6 < 3;
}

function zustandVon(z, d) {
  if (d.knalltAb !== null) return blinktGerade(z, d) ? 'blinkt' : 'risse';
  if (d.getroffenAm !== null && z.schritt - d.getroffenAm < BLITZ) return 'blitz';
  return d.rest !== null && d.rest * 2 <= d.schuesse ? 'risse' : 'heil';
}

function maleEinrichtung(ctx, z, bild) {
  const nah = z.einrichtung.filter((d) => imBild(d, bild));      // eine Map hat hunderte Dinge
  for (const d of nah) if (d.knalltAb !== null) maleWarnkreis(ctx, d.x, d.y, d.explosiv.radius);
  for (const d of nah) {
    const licht = bilder.get(d.art)?.licht, zustand = zustandVon(z, d);
    if (licht) maleSchein(ctx, d.x, d.y, licht.radius, licht.farbe, 0.3);
    maleFigur(ctx, bildVon(d, zustand), d.x, d.y, d.hoch ? 4 : 2);
    if (zustand === 'blinkt') maleSchein(ctx, d.x, d.y, 20, 'feuer', 0.6);
  }
}

function maleKnalle(ctx, z, bild) {
  const deckkraft = deckkraftVon(z, bild);
  for (const k of z.knalle) maleExplosion(ctx, k.x, k.y, k.radius, z.schritt - k.ab, deckkraft);
}

system({
  name: 'einrichtungsbild',
  zeichnen: [
    { ebene: 8, male(ctx, z, bild) { for (const d of z.truemmer) if (imBild(d, bild)) maleFigur(ctx, bildVon(d, 'truemmer'), d.x, d.y); } },
    { ebene: 15, male: maleEinrichtung },
    { ebene: 42, male: maleKnalle },
    { ebene: 9, male(ctx, z) { for (const k of z.folgeknalle) maleBeben(ctx, k.x, k.y, k.radius, (z.schritt - k.seit) / (k.ab - k.seit)); } },
    { ebene: 43, male(ctx, z) { for (const k of z.knalle) if (k.sog) maleSog(ctx, k.x, k.y, k.radius, z.schritt - k.ab); } },
  ],
});
