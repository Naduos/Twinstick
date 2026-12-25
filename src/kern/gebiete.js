// Gebiete einer Map: alles aus welt.raeume und welt.gaenge. Ein Gebiet ist ein Rechteck { x, y, b, h } oder besteht aus
// mehreren, dann stehen sie in stuecke: [{ x, y, b, h }, ...]. So kann es jede Form haben, zum Beispiel krumm.
// Ohne Math.hypot, das rundet je nach Browser anders.
function abstand(r, p) {
  const x = Math.max(r.x - p.x, 0, p.x - r.x - r.b), y = Math.max(r.y - p.y, 0, p.y - r.y - r.h);
  return Math.sqrt(x * x + y * y);
}

export const stueckeVon = (g) => g.stuecke ?? [g];
export const alleGebiete = (welt) => [...(welt.raeume ?? []), ...(welt.gaenge ?? [])];

// Wie weit p von einem Gebiet weg ist, 0 = darin
export const abstandZu = (g, p) => Math.min(...stueckeVon(g).map((r) => abstand(r, p)));

// rand > 0: so weit muss p vom Rand weg sein, rand < 0: so weit darf p daneben sein
export function imGebiet(g, p, rand = 0) {
  if (rand <= 0) return abstandZu(g, p) <= -rand;
  return [[rand, 0], [-rand, 0], [0, rand], [0, -rand]].every(([x, y]) => abstandZu(g, { x: p.x + x, y: p.y + y }) === 0);
}

// Das Rechteck um alle Stücke
export function umriss(stuecke) {
  const x = Math.min(...stuecke.map((r) => r.x)), y = Math.min(...stuecke.map((r) => r.y));
  return { x, y, b: Math.max(...stuecke.map((r) => r.x + r.b)) - x, h: Math.max(...stuecke.map((r) => r.y + r.h)) - y };
}

// Alle Gebiete, in denen p liegt. Liegt es knapp daneben, etwa in einer runden Kurve oder einer Tür, zählt das nächste,
// höchstens weit entfernt.
export function gebieteBei(welt, p, weit = Infinity) {
  const alle = alleGebiete(welt), darin = alle.filter((g) => imGebiet(g, p));
  if (darin.length || !alle.length) return darin;
  const weiten = alle.map((g) => abstandZu(g, p)), n = weiten.indexOf(Math.min(...weiten));
  return weiten[n] <= weit ? [alle[n]] : [];
}
