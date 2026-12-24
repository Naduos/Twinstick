// Level 1, der Plan: eckige und runde Höfe, die direkt aneinandergrenzen, getrennt nur durch eine Wand mit einem breiten Durchgang.
// Nah an der Ankunft sind die Wände meistens Teile der Station, weiter weg meistens Fels.
import { waehle, zufall, zufallGanz } from '../../kern/zufall.js';
import { nachbarnVon, stufenVon } from './graph.js';
import { NACH, nische } from './nischen.js';

const WAND = 80, GEGENUEBER = [2, 3, 0, 1];
const rund40 = (v) => Math.round(v / 40) * 40;

function neuerHof(q, id) {
  const oval = zufall(q) < 0.4;
  return oval
    ? { id, oval, b: 80 * zufallGanz(q, 13, 18), h: 80 * zufallGanz(q, 11, 14), seiten: [] }
    : { id, oval, b: 80 * zufallGanz(q, 11, 18), h: 80 * zufallGanz(q, 9, 13), seiten: [] };
}
const beruehrt = (a, b) => a.x < b.x + b.b + WAND && b.x < a.x + a.b + WAND && a.y < b.y + b.h + WAND && b.y < a.y + a.h + WAND;

// Stelle, an der ein Durchgang beide Höfe trifft: quer zur Richtung d, und wie breit er wird. null, wenn sie sich zu wenig gegenüberliegen
function durchgang(q, a, b, d) {
  const quer = d % 2, band = (r) => {
    const von = quer ? r.x : r.y, lang = quer ? r.b : r.h, weg = r.oval ? lang * 0.32 : 200;
    return [von + weg, von + lang - weg];
  };
  const [a0, a1] = band(a), [b0, b1] = band(b), von = Math.max(a0, b0), bis = Math.min(a1, b1);
  if (bis < von) return null;
  const breit = 80 * zufallGanz(q, 3, 5), mitte = rund40(von + zufall(q) * (bis - von));
  // bis in die Mitte runder Höfe hinein, denn ihr Rand ist dort schon weiter weg
  const tief = (r) => (r.oval ? rund40((quer ? r.h : r.b) / 2) : 120);
  const [vorn, hinten] = d < 2 ? [a, b] : [b, a];
  const von2 = (quer ? vorn.y + vorn.h : vorn.x + vorn.b) - tief(vorn), bis2 = (quer ? hinten.y : hinten.x) + tief(hinten);
  const kante = (quer ? vorn.y + vorn.h + hinten.y : vorn.x + vorn.b + hinten.x) / 2;
  return {
    form: quer ? { art: 'kasten', x: mitte - breit / 2, y: von2, b: breit, h: bis2 - von2 } : { art: 'kasten', x: von2, y: mitte - breit / 2, b: bis2 - von2, h: breit },
    frei: { ...(quer ? { x: mitte, y: kante } : { x: kante, y: mitte }), radius: breit / 2 + 110 },
  };
}

function setzeDaneben(q, hoefe, a, neu, d) {
  const versatz = () => rund40((zufall(q) - 0.5) * 0.9 * (d % 2 ? a.b : a.h));
  if (d % 2) { neu.x = rund40(a.x + (a.b - neu.b) / 2) + versatz(); neu.y = d === 1 ? a.y + a.h + WAND : a.y - WAND - neu.h; } else {
    neu.y = rund40(a.y + (a.h - neu.h) / 2) + versatz(); neu.x = d === 0 ? a.x + a.b + WAND : a.x - WAND - neu.b;
  }
  return !hoefe.some((h) => beruehrt(h, neu));
}

// Eine freie Außenseite für Ankunft oder Ausgang
function freieSeite(q, hoefe, r, nischen, breit) {
  const seiten = [0, 1, 2, 3].filter((s) => {
    const [dx, dy] = NACH[s], k = { x: dx > 0 ? r.x + r.b : dx < 0 ? r.x - 320 : r.x, y: dy > 0 ? r.y + r.h : dy < 0 ? r.y - 320 : r.y, b: dx ? 320 : r.b, h: dy ? 320 : r.h };
    return ![...hoefe.filter((o) => o !== r), ...nischen].some((o) => k.x < o.x + o.b && o.x < k.x + k.b && k.y < o.y + o.h && o.y < k.y + k.h);
  });
  if (!seiten.length) return null;
  const seite = waehle(q, seiten), quer = seite % 2;
  const kante = [r.x + r.b, r.y + r.h, r.x, r.y][seite], mitte = rund40(quer ? r.x + r.b / 2 : r.y + r.h / 2);
  return { seite, kante, mitte, breit, hinein: r.oval ? 200 : 120 };
}

export function planeHoefe(q) {
  const anzahl = zufallGanz(q, 12, 14), haupt = zufallGanz(q, 7, 8);
  const hoefe = [{ ...neuerHof(q, 0), x: 0, y: 0 }], kanten = [], formen = [], frei = [];
  const verbinde = (a, b, d) => {
    const g = durchgang(q, a, b, d);
    if (!g) return false;
    formen.push({ ...g.form, gebiet: zufall(q) < 0.5 ? a.id : b.id }); frei.push(g.frei); kanten.push([a.id, b.id]);
    return true;
  };
  let d = zufallGanz(q, 0, 3);
  for (let id = 1; id < anzahl; id++) {
    let ok = false;
    for (let v = 0; v < 40 && !ok; v++) {
      const a = id < haupt ? hoefe[id - 1] : waehle(q, hoefe.slice(1)), neu = neuerHof(q, id);
      if (id >= haupt || zufall(q) < 0.55) d = zufallGanz(q, 0, 3);
      if (!setzeDaneben(q, hoefe, a, neu, d) || !verbinde(a, neu, d)) continue;
      hoefe.push(neu); ok = true;
    }
    if (!ok) return null;
  }
  // Rundwege: Nachbarn, die schon Wand an Wand liegen, aber noch keinen Durchgang haben
  let rund = zufallGanz(q, 1, 3);
  const vorher = kanten.length;
  for (const a of hoefe) for (const b of hoefe) {
    if (!rund || a.id >= b.id || nachbarnVon(kanten, a.id).includes(b.id)) continue;
    const wo = [[a.x + a.b, b.x, 0], [a.y + a.h, b.y, 1], [b.x + b.b, a.x, 2], [b.y + b.h, a.y, 3]].find(([l, r]) => r - l >= WAND && r - l <= 240);
    if (wo && verbinde(a, b, wo[2])) rund--;
  }
  const { stufe, wegZu } = stufenVon(hoefe.length, kanten, 0), ziel = stufe.indexOf(Math.max(...stufe)), weg = wegZu(ziel);
  if (weg.length < 5) return null;
  // Beute liegt in einer Sackgasse abseits vom Hauptweg
  const sackgassen = hoefe.filter((h) => !weg.includes(h.id) && nachbarnVon(kanten, h.id).length === 1);
  if (!sackgassen.length || kanten.length === vorher) return null;
  const schatz = waehle(q, sackgassen).id;

  const an = freieSeite(q, hoefe, hoefe[0], [], 240);
  if (!an) return null;
  const ankunft = nische({ zweck: 'start', raum: 0, ...an }), aus = freieSeite(q, hoefe, hoefe[ziel], [ankunft.aufzug], 160);
  if (!aus) return null;
  const ausgang = nische({ zweck: 'ausgang', raum: ziel, ...aus });

  for (const h of hoefe) {
    const t = stufe[h.id] / stufe[ziel];
    h.seiten = [0, 1, 2, 3].map(() => zufall(q) < 0.95 - t * 0.95);
  }
  for (const [a, b] of kanten) {                                      // eine Wand zwischen zwei Höfen ist auf beiden Seiten dasselbe
    const A = hoefe[a], B = hoefe[b], s = B.x >= A.x + A.b ? 0 : B.y >= A.y + A.h ? 1 : B.x + B.b <= A.x ? 2 : 3;
    B.seiten[GEGENUEBER[s]] = A.seiten[s];
  }
  hoefe[0].seiten[an.seite] = true;
  hoefe[ziel].seiten[aus.seite] = false;
  const raumform = (h) => ({ ...(h.oval ? { art: 'oval', x: h.x + h.b / 2, y: h.y + h.h / 2, rx: h.b / 2, ry: h.h / 2 } : { art: 'kasten', x: h.x, y: h.y, b: h.b, h: h.h }), gebiet: h.id, raum: true, rau: 45 });
  // Felsinseln in großen Höfen weit weg von der Station
  const inseln = hoefe.filter((h) => h.id && h.id !== schatz && h.b * h.h > 1.1e6 && stufe[h.id] / stufe[ziel] > 0.4 && zufall(q) < 0.6).map((h) => ({
    art: 'oval', x: h.x + h.b / 2 + (zufall(q) - 0.5) * h.b * 0.25, y: h.y + h.h / 2 + (zufall(q) - 0.5) * h.h * 0.2, rx: zufallGanz(q, 70, 130), ry: zufallGanz(q, 60, 100), rau: 25,
  }));
  return {
    plan: {
      level: 1, weich: 0, inseln, seiten: Object.fromEntries(hoefe.map((h) => [h.id, h.seiten])),
      formen: [...hoefe.map(raumform), ...formen, ...ausgang.formen, ...ankunft.formen],
    },
    raeume: hoefe.map((h) => ({ id: h.id, hauptweg: weg.includes(h.id), stufe: stufe[h.id] / stufe[ziel], schatz: h.id === schatz })),
    mitten: hoefe.map((h) => ({ x: h.x + h.b / 2, y: h.y + h.h / 2 })), aufzuege: [ankunft.aufzug, ausgang.aufzug],
    frei: [...frei, ...[ankunft, ausgang].map((n) => ({ x: n.vor.x + n.vor.b / 2, y: n.vor.y + n.vor.h / 2, radius: 190 }))],
  };
}
