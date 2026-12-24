// Gemeinsames Bild aller Erweiterungen: eine kleine Platine mit einem Zeichen darauf, 16 x 16 Bildpunkte.
export function platine(zeichen) {
  const teile = [];
  for (const y of [-3.5, 0, 3.5]) teile.push({ form: 'kasten', x: 0, y, b: 15, h: 1.2, farbe: 'gelb', ton: 3, flach: true });
  teile.push({ form: 'kasten', b: 12, h: 12, ecke: 1, farbe: 'metall', ton: 1 });
  return () => [...teile, ...zeichen.map((t) => ({ flach: true, ...t }))];
}
