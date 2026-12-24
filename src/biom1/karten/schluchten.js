// Level 2, der Plan: längliche, teils krumme Schluchten, mal schmal, mal breit. Jede ist ein Weg mit wechselnder Breite.
import { ellipse } from '../../kern/formen.js';
import { waehle, zufall, zufallGanz } from '../../kern/zufall.js';
import { nachbarnVon, stufenVon } from './graph.js';
import { NACH, nische } from './nischen.js';

const RICHTUNG = ellipse(0, 0, 1, 1, 8);              // 32 Richtungen im Kreis, ohne sin und cos
const PUNKTE = 10, WAND = 130;                        // so dick ist der Fels zwischen zwei Schluchten mindestens
const zwischen = (q, a, b) => a + zufall(q) * (b - a);
const rund40 = (v) => Math.round(v / 40) * 40;
const mod = (n) => ((n % 32) + 32) % 32;

function neueSchlucht(q, id, von, richtung) {
  const lang = zwischen(q, 1250, 1900), r = RICHTUNG[mod(richtung)], bogen = zwischen(q, -0.34, 0.34) * lang;
  const breit = zufall(q) < 0.62 ? zwischen(q, 270, 400) : zwischen(q, 120, 190), hals = [zwischen(q, 125, 190), zwischen(q, 125, 190)];
  const p1 = { x: von.x + (r.x * lang) / 2 - r.y * bogen, y: von.y + (r.y * lang) / 2 + r.x * bogen }, p2 = { x: von.x + r.x * lang, y: von.y + r.y * lang };
  const punkte = Array.from({ length: PUNKTE + 1 }, (_, i) => {
    const t = i / PUNKTE, a = (1 - t) * (1 - t), b = 2 * t * (1 - t), c = t * t, bauch = Math.min(1, 4 * t * (1 - t) * 1.25);
    return [a * von.x + b * p1.x + c * p2.x, a * von.y + b * p1.y + c * p2.y, (hals[0] * (1 - t) + hals[1] * t) * (1 - bauch) + breit * bauch];
  });
  return { id, richtung, breit, punkte };
}

// Passt die neue Schlucht hinein? Mit der, an der sie hängt, darf sie am Anfang zusammenstoßen.
const passt = (neu, alle, eltern) => alle.every((s) => neu.punkte.every(([x, y, r], i) => {
  if (s === eltern && i <= PUNKTE * 0.5) return true;
  return s.punkte.every(([a, b, c]) => (a - x) ** 2 + (b - y) ** 2 > (r + c + WAND) ** 2);
}));

// Eine freie Seite am Ende einer Schlucht für Ankunft oder Ausgang
function nischeAm(q, schluchten, s, i, werte) {
  const [x, y, r] = s.punkte[i], seiten = [0, 1, 2, 3].map((seite) => {
    const [dx, dy] = NACH[seite], weit = Math.min(...schluchten.flatMap((t) => t.punkte.filter((_, n) => t !== s || Math.abs(n - i) > 3).map(([a, b, c]) => {
      const u = x + dx * (r + 200) - a, v = y + dy * (r + 200) - b;
      return Math.sqrt(u * u + v * v) - c;
    })));
    return { seite, weit };
  }).filter((k) => k.weit > 330).sort((a, b) => b.weit - a.weit);
  if (!seiten.length) return null;
  const { seite } = seiten[0], quer = seite % 2, vor = seite < 2 ? 1 : -1;
  return nische({ ...werte, raum: s.id, seite, kante: rund40((quer ? y : x) + vor * (r + 20)), mitte: rund40(quer ? x : y), hinein: rund40(r) });
}

export function planeSchluchten(q) {
  const anzahl = zufallGanz(q, 12, 14), haupt = zufallGanz(q, 7, 8), kanten = [], gaenge = [];
  const alle = [neueSchlucht(q, 0, { x: 0, y: 0 }, zufallGanz(q, 0, 31))];
  for (let id = 1; id < anzahl; id++) {
    let ok = false;
    for (let v = 0; v < 40 && !ok; v++) {
      const kette = id < haupt, eltern = kette ? alle[id - 1] : waehle(q, alle.slice(1));
      const i = kette ? PUNKTE : zufallGanz(q, 3, 7), [x, y] = eltern.punkte[i];
      const neu = neueSchlucht(q, id, { x, y }, eltern.richtung + (kette ? zufallGanz(q, -6, 6) : waehle(q, [-1, 1]) * zufallGanz(q, 6, 10)));
      if (!passt(neu, alle, eltern)) continue;
      alle.push(neu); kanten.push([eltern.id, id]); ok = true;
    }
    if (!ok) return null;
  }
  const { stufe } = stufenVon(anzahl, kanten, 0), ziel = haupt - 1;
  if (nachbarnVon(kanten, ziel).length !== 1) return null;
  const weg = Array.from({ length: haupt }, (_, i) => i);
  const enden = alle.filter((s) => s.id >= haupt && nachbarnVon(kanten, s.id).length === 1), breite = enden.filter((s) => s.breit > 260);
  if (!breite.length) return null;
  const schatz = waehle(q, breite).id;                                // dort stehen viele Gegner, also braucht es Platz

  // Rundwege: von Sackgassen durch den Fels zu einer nahen Schlucht
  for (const s of enden) {
    if (s.id === schatz || gaenge.length >= 3) continue;
    const [x, y, r] = s.punkte[PUNKTE];
    let best = null;
    for (const t of alle) {
      if (t === s || t.id === schatz || t.id === ziel || nachbarnVon(kanten, s.id).includes(t.id)) continue;
      for (const [a, b, c] of t.punkte) { const d = Math.sqrt((a - x) ** 2 + (b - y) ** 2) - r - c; if (d < 750 && (!best || d < best.d)) best = { d, t, a, b, c }; }
    }
    if (!best) continue;
    const { a, b, t } = best, probe = [0.35, 0.5, 0.65].map((k) => [x + (a - x) * k, y + (b - y) * k]);
    if (alle.some((o) => o !== s && o !== t && probe.some(([u, v]) => o.punkte.some(([m, n, c]) => (m - u) ** 2 + (n - v) ** 2 < (c + 230) ** 2)))) continue;
    const mx = (x + a) / 2 + (b - y) * zwischen(q, -0.12, 0.12), my = (y + b) / 2 - (a - x) * zwischen(q, -0.12, 0.12);
    gaenge.push({ art: 'weg', punkte: [[x, y, 110], [mx, my, 100], [a, b, 110]], gebiet: s.id, rau: 25 });
    kanten.push([s.id, t.id]);
  }
  const ankunft = nischeAm(q, alle, alle[0], 0, { zweck: 'start', breit: 160 }), ausgang = nischeAm(q, alle, alle[ziel], PUNKTE, { zweck: 'ausgang', breit: 240 });
  if (!gaenge.length || !ankunft || !ausgang) return null;

  // In sehr breiten Schluchten steht manchmal ein Felsen in der Mitte
  const inseln = alle.filter((s) => s.breit > 330 && s.id && s.id !== schatz && zufall(q) < 0.6).map((s) => {
    const [x, y] = s.punkte[PUNKTE / 2];
    return { art: 'oval', x, y, rx: zufallGanz(q, 80, 140), ry: zufallGanz(q, 70, 110), rau: 30 };
  });
  return {
    plan: {
      level: 2, weich: 120, inseln,
      formen: [...alle.map((s) => ({ art: 'weg', punkte: s.punkte, gebiet: s.id, rau: 45 })), ...gaenge, ...ankunft.formen, ...ausgang.formen],
    },
    raeume: alle.map((s) => ({ id: s.id, hauptweg: weg.includes(s.id), stufe: Math.min(1, stufe[s.id] / stufe[ziel]), schatz: s.id === schatz })),
    mitten: alle.map((s) => ({ x: s.punkte[PUNKTE / 2][0], y: s.punkte[PUNKTE / 2][1] })), aufzuege: [ankunft.aufzug, ausgang.aufzug],
    frei: [ankunft, ausgang].map((n) => ({ x: n.vor.x + n.vor.b / 2, y: n.vor.y + n.vor.h / 2, radius: 210 })),
  };
}
