// Farbe für ein Panzerteil. Violett leuchtet stärker als das Rostrot, deshalb eine Stufe dunkler.
export const panzerfarbe = (reihe, ton) => ({ farbe: reihe, ton: reihe === 'violett' ? Math.max(1, ton - 1) : ton });
