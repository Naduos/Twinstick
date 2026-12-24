// Fleischige Haut, die von beiden Seiten zuwächst: die Türen im Bau und die Haut vor dem Boss.
import { PIXEL, figurAus, maleFigur, maleSchein } from '../../kern/pixel/bilder.js';
import { stufe } from '../../kern/pixel/farben.js';
import { REIHE } from '../farben.js';
import { rauschen } from '../rauschen.js';
import { zittern } from '../boden/stueck.js';

const STUFEN = 7;

// lang und dick in Bildpunkten, zu von 0 bis 1. Gibt eine Haut, die quer liegt.
function haut(lang, dick, zu, adern) {
  const farben = [];
  for (let n = 0; n < lang * dick; n++) {
    const x = n % lang, y = Math.floor(n / lang), v = Math.abs((x + 0.5) / lang - 0.5) * 2, w = (y + 0.5) / dick - 0.5;
    const rand = 1 - zu * 1.04 + (rauschen(y / 4, x < lang / 2 ? 3 : 8, 401) - 0.5) * 0.16 * (zu < 1 ? 1 : 0);
    const breit = 0.34 + 0.16 * v + (rauschen(x / 5, 1, 402) - 0.5) * 0.14;           // in der Mitte dünner, am Ansatz dick
    if (v < rand || Math.abs(w) > breit) { farben.push(null); continue; }
    const rund = w / breit, falte = Math.sin(x * 0.55 + rauschen(x / 6, y / 6, 403) * 5);
    let t = 3 - rund * 1.5 + falte * 0.5;
    if (Math.abs(rund) > 0.88 || v - rand < 0.03) t = 1;
    if (adern && Math.abs(rauschen(x / 11, y / 7, 404) - 0.5) < 0.05) { farben.push(REIHE.fleisch[5]); continue; }
    farben.push(REIHE.fleisch[stufe(t + zittern(x, y) * 0.7)]);
  }
  return { b: lang, h: dick, farben };
}
const gekippt = ({ b, h, farben }) => ({ b: h, h: b, farben: Array.from({ length: b * h }, (_, n) => farben[(n % h) * b + Math.floor(n / h)]) });

export function maleHaut(ctx, t, zu, dick, adern = false) {
  const n = Math.round(zu * STUFEN);
  if (!n) return;
  const quer = t.seite % 2, lang = Math.round((quer ? t.b : t.h) / PIXEL), x = t.x + t.b / 2, y = t.y + t.h / 2;
  const f = figurAus(`biom1/haut/${lang}/${dick}/${n}/${quer}/${adern}`, () => { const h = haut(lang, dick, n / STUFEN, adern); return quer ? h : gekippt(h); });
  maleFigur(ctx, f, x, y, 3);
}

export function maleTuer(ctx, t, zu, wieWeit) {
  maleHaut(ctx, t, wieWeit, 22);
  maleSchein(ctx, t.x + t.b / 2, t.y + t.h / 2, 30, zu ? 'violett' : 'biom1-tuerkis', 0.4 * wieWeit);
}
