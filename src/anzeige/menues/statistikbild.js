// Malt die Seiten aus statistik.js.
import { beschreibung } from '../../kern/gegenstaende.js';
import { GRUND } from '../../kern/herkunft.js';
import { figur } from '../../kern/pixel/bilder.js';
import { REIHEN, SPIELERREIHE } from '../../kern/pixel/farben.js';
import { alleVerbesserungen, karte } from '../../kern/verbesserungen.js';
import { bildVon, versatz } from '../gegenstandsbild.js';
import { GELB, GEWAEHLT, MITTE, ZURUECK, hinweis, tafel } from './bausteine.js';
import { tafeln, teileVon, waffenVon } from './statistik.js';

const FARBE = { grund: REIHEN.metall[3], mehr: REIHEN.mint[3], eigen: REIHEN.feuer[3], minus: REIHEN.rot[3] };
const LEGENDE = [['Waffe', 'grund'], ['Verstärker', 'mehr'], ['Eigener Schaden', 'eigen'], ['Abzug', 'minus']];
const KARTE = 24, IN_EINER_SPALTE = 8, HOCH = 160;

const istKarte = (sorte) => alleVerbesserungen().includes(sorte);
const ding = (sorte) => ({ sorte, seltenheit: beschreibung({ sorte }).einzigartig ? 'einzigartig' : 'haeufig', erweiterungen: [] });
const nameVon = (sorte) => (sorte === GRUND ? 'Grundschaden' : istKarte(sorte) ? karte(sorte).name : beschreibung({ sorte }).name);

// 1234567 wird 1.234.567
export function zahltext(n) {
  const r = Math.round(n);
  return (r < 0 ? '-' : '') + String(Math.abs(r)).replace(/\B(?=(\d{3})+$)/g, '.');
}
const prozent = (n, alle) => `${Math.round((n / alle) * 100) || 0} %`;

function maleIcon(m, sorte, x, y) {
  if (istKarte(sorte)) m.bild(figur(`statistik/${sorte}`, KARTE, KARTE, karte(sorte).bild), x, y);
  else { const g = ding(sorte); m.bild(bildVon(g), x + versatz(g), y); }
}

function maleBalken(m, x, y, b, anteil, farbe) {
  m.kasten(x, y, b, 4, REIHEN.wand[2]);
  m.kasten(x, y, Math.max(1, Math.round(b * anteil)), 4, farbe);
}

export function maleStatistik(m, z, punkte, wahl) {
  m.text('Schaden', MITTE, 20, 'mint', 3);
  for (const { s, x, b } of tafeln(z)) {
    const reihe = SPIELERREIHE[s.platz], waffen = waffenVon(s), alle = waffen.reduce((a, w) => a + w.menge, 0);
    tafel(m, x, 36, b, 204, reihe);
    m.textAb(`Spieler ${s.platz + 1}`, x + 8, 48, reihe);
    m.textBis(zahltext(alle), x + b - 8, 48, reihe);
    m.kasten(x + 6, 56, b - 12, 1, REIHEN.wand[4]);
    if (!waffen.length) m.text('Noch kein Schaden', x + b / 2, 130, 'rauch');
    punkte.forEach((p, i) => {
      if (p.s !== s) return;
      const an = i === wahl, schrift = an ? 'gelb' : 'metall';
      if (an) { m.kasten(p.x, p.y, p.b, p.h, GEWAEHLT); m.rand(p.x, p.y, p.b, p.h, GELB[4]); }
      m.nurIn(p.x + 2, p.y + 1, 26, p.h - 2, () => maleIcon(m, p.waffe, p.x + 15, p.y + 10));
      m.textAb(nameVon(p.waffe), p.x + 32, p.y + 7, schrift);
      m.textBis(zahltext(p.menge), x + b - 42, p.y + 7, schrift);
      m.textBis(prozent(p.menge, alle), x + b - 8, p.y + 7, 'rauch');
      maleBalken(m, p.x + 32, p.y + 14, b - 46, p.menge / waffen[0].menge, REIHEN[reihe][3]);
    });
  }
  hinweis(m, 255, ...(punkte.length ? [[['A', 'Enter'], 'Aufschlüsseln']] : []), ZURUECK);
}

// Bis zu acht Teile stehen untereinander, mehr in zwei Spalten. Wird es eng, fallen Bilder und Balken weg.
export function maleAufschluesselung(m, z) {
  const { werSt, waffe } = z.menue, s = z.spieler.find((p) => p.platz === werSt);
  const teile = s ? teileVon(s, waffe) : [], alle = teile.reduce((a, t) => a + t.menge, 0), groesster = Math.max(1, ...teile.map((t) => Math.abs(t.menge)));
  const spalten = teile.length > IN_EINER_SPALTE ? 2 : 1, breit = spalten > 1 ? 464 : 340, x = MITTE - breit / 2, reihe = SPIELERREIHE[werSt];
  const jeSpalte = Math.ceil(teile.length / spalten), h = Math.min(20, Math.floor(HOCH / jeSpalte)), eng = h < 18, b = breit / spalten;
  tafel(m, x, 14, breit, 226, reihe);
  m.nurIn(x + 8, 20, 28, 24, () => maleIcon(m, waffe, x + 22, 31));
  m.textAb(nameVon(waffe), x + 42, 26);
  m.textAb(`Spieler ${werSt + 1}`, x + 42, 37, reihe);
  m.textBis(zahltext(alle), x + breit - 42, 31, 'gelb');
  m.textBis('100 %', x + breit - 8, 31, 'rauch');
  m.kasten(x + 6, 46, breit - 12, 1, REIHEN.wand[4]);
  teile.forEach(({ teil, menge, art }, i) => {
    const l = x + Math.floor(i / jeSpalte) * b, y = 50 + (i % jeSpalte) * h, mitte = y + (eng ? Math.floor(h / 2) : 6);
    if (eng) m.kasten(l + 14, mitte - 3, 6, 6, FARBE[art]);
    else {
      if (teil !== GRUND) maleIcon(m, teil, l + 17, y + 9);
      maleBalken(m, l + 32, y + 13, b - 42, Math.abs(menge) / groesster, FARBE[art]);
    }
    m.textAb(nameVon(teil), l + 32, mitte);
    m.textBis(zahltext(menge), l + b - 42, mitte, art === 'minus' ? 'rot' : 'metall');
    m.textBis(prozent(menge, alle), l + b - 8, mitte, 'rauch');
  });
  let lx = 96;
  for (const [text, art] of LEGENDE) {
    m.kasten(lx, 224, 6, 6, FARBE[art]);
    m.textAb(text, lx + 10, 227, 'rauch');
    lx += text.length * 6 + 26;
  }
  hinweis(m, 255, [['L1', 'R1'], 'Andere Waffe'], ZURUECK);
}
