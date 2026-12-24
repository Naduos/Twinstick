// Wer hängt an wem? Rechnet Stufen, Sackgassen und den Weg vom Anfang zum Ende.
export function stufenVon(anzahl, kanten, start) {
  const stufe = new Array(anzahl).fill(-1), vorher = new Array(anzahl).fill(-1), schlange = [start];
  stufe[start] = 0;
  for (const n of schlange) {
    for (const [a, b] of kanten) {
      const m = a === n ? b : b === n ? a : -1;
      if (m < 0 || stufe[m] >= 0) continue;
      stufe[m] = stufe[n] + 1; vorher[m] = n;
      schlange.push(m);
    }
  }
  const wegZu = (n) => { const w = []; for (; n >= 0; n = vorher[n]) w.unshift(n); return w; };
  return { stufe, wegZu };
}
export const nachbarnVon = (kanten, n) => kanten.flatMap(([a, b]) => (a === n ? [b] : b === n ? [a] : []));
