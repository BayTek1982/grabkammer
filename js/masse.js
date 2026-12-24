// Alle Maße des Grabes in Metern. Bild, Laufen und Prüfskript rechnen mit denselben Zahlen.
// x: Norden, y: hoch (0 = Boden der Vorkammer), z: Osten. Man kommt von Osten und geht nach Westen (-z) hinab.
// "TMP" = Theban Mapping Project (KV 62), "Wiki" = Wikipedia de, "n" = nachempfunden (nicht belegt).
const STEIG = 0.22;                                   // n: Stufenhöhe
const LAUF = 5.61 / 16;                               // Wiki: 16 Stufen auf 5,61 m
const GANG_FALL = 2.3;                                // n: Höhenunterschied des Gangs (rund 17 Grad)
export const M = {
  vor: { x0: -4.6, x1: 3.26, z0: -3.55, z1: 0, y: 0, hoch: 2.75 },                 // TMP: 7,86 x 3,55 x 2,75; Lage zum Gang n
  torI: { x0: -0.765, x1: 0.765, z0: 0, z1: 0.91, y: 0, hoch: 1.97 },             // TMP: 1,53 breit, 0,91 lang, 1,97 hoch
  gang: { x0: -0.83, x1: 0.83, z0: 0.91, z1: 8.58, fall: GANG_FALL, hoch: 1.98 }, // TMP: 1,66 breit, 7,67 lang, 1,98 hoch
  torB: { x0: -0.785, x1: 0.785, z0: 8.58, z1: 9.57, y: GANG_FALL, hoch: 2.18 },  // TMP: 1,57 breit, 0,99 lang, 2,18 hoch
  treppe: { x0: -0.83, x1: 0.83, z0: 9.57, stufen: 16, lauf: LAUF, steig: STEIG, y: GANG_FALL },   // Wiki: 16 Stufen, 5,61 lang, 1,66 breit
  podest: { z1: 17.2, grube: 1.0 },                   // n: Absatz oben, Gelände 1 m höher
  torJ: { x0: 3.26, x1: 4.16, z0: -2.4, z1: -0.8, y: 0, hoch: 1.85 },             // n: Durchgang in der Trennwand (Wand rund 1 m dick laut Wiki)
  grab: { x0: 4.16, x1: 8.30, z0: -3.55, z1: 2.85, y: -1, hoch: 3.68 },           // TMP: 6,4 x 4,14 x 3,68, Boden 1 m tiefer
  grabStufen: { z0: -2.5, z1: -0.7, tief: 0.3, steig: 0.25, zahl: 3 },            // n: im echten Grab gibt es hier keine Stufen
  torJa: { x0: 6.635, x1: 7.765, z0: 2.85, z1: 3.37, y: -1, hoch: 1.67 },         // TMP: 1,13 breit, 0,52 lang, 1,67 hoch; Lage n
  schatz: { x0: 4.0, x1: 8.75, z0: 3.37, z1: 7.20, y: -1.2, hoch: 2.35 },         // TMP: 4,75 x 3,83 x 2,35; Stufe hinab (Höhe n)
  torIa: { x0: -4.2, x1: -3.2, z0: -4.25, z1: -3.55, y: 0, hoch: 1.44 },          // TMP: 1,0 breit, 0,7 lang, 1,44 hoch
  annex: { x0: -5.0, x1: -0.7, z0: -6.85, z1: -4.25, y: -0.9, hoch: 2.63 },       // TMP: 4,3 x 2,6 x 2,63, Boden 0,9 m tiefer
  annexStufen: { x0: -4.3, x1: -3.1, tief: 0.3, steig: 0.3, zahl: 2 },            // n
  sarkophag: { x0: 5.77, x1: 7.10, z0: -1.72, z1: 1.03, hoch: 1.49, deckel: 0.2 },   // TMP: 2,75 x 1,33 x 1,49, Quarzit, Längsachse Ost-West
  // Fackeln: [x, z, Bodenhöhe, Art]; "wand" hängt an der Gangwand
  fackeln: [
    { name: 'Gang', x: -0.72, z: 4.6, wand: true }, { name: 'Vorkammer Süd', x: -3.9, z: -0.7 }, { name: 'Vorkammer Nord', x: 2.55, z: -2.95 },
    { name: 'Grabkammer West', x: 5.25, z: -3.1 }, { name: 'Grabkammer Ost', x: 5.25, z: 2.4 }, { name: 'Schatzkammer', x: 8.05, z: 6.5 },
  ],
  // Grabbeigaben (alle nachempfunden, eigene Formen). truhe/liege/schrein/raeder: Kasten x0..x1, z0..z1; krug/korb/kanope: Kreis um x, z
  dinge: [
    // Vorkammer
    { art: 'liege', x0: -2.9, x1: -1.0, z0: -3.45, z1: -2.85 }, { art: 'truhe', x0: -2.7, x1: -1.8, z0: -0.62, z1: -0.12, hoch: 0.5, farbe: 'holzrot' },
    { art: 'krug', x: 1.5, z: -0.36, r: 0.17, hoch: 0.62 }, { art: 'krug', x: 1.95, z: -0.3, r: 0.15, hoch: 0.5, form: 'bauch' }, { art: 'krug', x: 2.42, z: -0.4, r: 0.18, hoch: 0.7 }, { art: 'krug', x: 2.05, z: -0.78, r: 0.13, hoch: 0.42, form: 'bauch', stoff: 'alabaster' },
    { art: 'raeder', x0: 0.85, x1: 1.95, z0: -3.55, z1: -3.2 }, { art: 'korb', x: -1.25, z: -0.36, r: 0.2, hoch: 0.3 }, { art: 'korb', x: -0.98, z: -0.8, r: 0.15, hoch: 0.22 },
    // Seitenkammer
    { art: 'truhe', x0: -1.55, x1: -0.8, z0: -6.75, z1: -6.05, hoch: 0.45, farbe: 'holz' }, { art: 'krug', x: -1.0, z: -4.7, r: 0.17, hoch: 0.66 }, { art: 'krug', x: -1.47, z: -4.58, r: 0.15, hoch: 0.52, form: 'bauch' }, { art: 'krug', x: -1.1, z: -5.2, r: 0.14, hoch: 0.45, liegt: 1.9 },
    { art: 'korb', x: -4.6, z: -6.4, r: 0.22, hoch: 0.34 }, { art: 'korb', x: -4.1, z: -6.5, r: 0.17, hoch: 0.25 }, { art: 'krug', x: -4.62, z: -5.6, r: 0.19, hoch: 0.74 }, { art: 'truhe', x0: -3.2, x1: -2.5, z0: -6.78, z1: -6.3, hoch: 0.38, farbe: 'holzrot' },
    // Grabkammer
    { art: 'krug', x: 7.95, z: -3.2, r: 0.15, hoch: 0.5, form: 'bauch', stoff: 'alabaster' }, { art: 'krug', x: 8.0, z: -2.82, r: 0.12, hoch: 0.4, stoff: 'alabaster' },
    // Schatzkammer
    { art: 'schrein', x0: 4.3, x1: 5.3, z0: 5.9, z1: 6.9, hoch: 1.3 }, { art: 'truhe', x0: 8.1, x1: 8.6, z0: 4.2, z1: 5.2, hoch: 0.55, farbe: 'holzrot' }, { art: 'truhe', x0: 4.12, x1: 4.62, z0: 3.6, z1: 4.5, hoch: 0.48, farbe: 'holz', boot: true },
    { art: 'kanope', x: 5.75, z: 6.9, r: 0.11, hoch: 0.4 }, { art: 'kanope', x: 6.05, z: 6.92, r: 0.11, hoch: 0.4 }, { art: 'kanope', x: 6.35, z: 6.9, r: 0.11, hoch: 0.4 }, { art: 'kanope', x: 6.65, z: 6.93, r: 0.11, hoch: 0.4 },
    { art: 'krug', x: 8.4, z: 3.75, r: 0.16, hoch: 0.6 }, { art: 'korb', x: 5.0, z: 5.35, r: 0.18, hoch: 0.26 },
  ],
  fackelHoehe: 1.55, start: { x: 0, z: 16.4, gier: 0, nick: -0.25 },
  auge: 1.62, augeGeduckt: 1.0, koerper: 1.75, koerperGeduckt: 1.15, radius: 0.28, stufe: 0.45,
};
const T = M.treppe;
T.z1 = T.z0 + T.stufen * T.lauf; M.oben = T.y + T.stufen * T.steig; M.gelaende = M.oben + M.podest.grube;
// Grube um den Sarkophag: flache, unregelmäßige Mulde im Boden der Grabkammer (n). Liefert die Tiefe in Metern.
export function mulde(x, z) {
  const k = M.sarkophag, g = M.grab; if (x < g.x0 || x > g.x1 || z < g.z0 || z > g.z1) return 0;
  const d = Math.hypot(Math.max(k.x0 - x, 0, x - k.x1), Math.max(k.z0 - z, 0, z - k.z1)), weit = 0.58 + 0.09 * Math.sin(x * 3.1 + 1) + 0.07 * Math.sin(z * 4.3) + 0.035 * Math.sin(x * 11 + z * 7) + 0.03 * Math.sin(z * 17 - x * 5), t = Math.min(1, Math.max(0, (d - weit + 0.2) / 0.2));   // steile Abbruchkante, 20 cm breit
  return 0.24 * (1 - t * t * (3 - 2 * t));
}
export const gangBoden = z => M.gang.fall * (z - M.gang.z0) / (M.gang.z1 - M.gang.z0);
export const stufeNr = z => Math.max(0, Math.min(T.stufen - 1, Math.floor((z - T.z0) / T.lauf)));

// Begehbare Flächen: Boden und Decke je Bereich (Zahl oder Funktion von z). Was in keinem Bereich liegt, ist Fels.
export function bereiche() {
  const l = [], dazu = (name, b, y = b.y, decke = y + b.hoch) => l.push({ name, x0: b.x0, x1: b.x1, z0: b.z0, z1: b.z1, y, decke });
  dazu('Podest', { ...T, z0: T.z1, z1: M.podest.z1 }, M.oben, 99);
  dazu('Treppe', T, z => T.y + stufeNr(z) * T.steig, 99);
  dazu('Tor B', M.torB); dazu('Gang', M.gang, gangBoden, z => gangBoden(z) + M.gang.hoch); dazu('Tor I', M.torI);
  dazu('Vorkammer', M.vor); dazu('Tor J', M.torJ); dazu('Grabkammer', M.grab, (z, x) => M.grab.y - mulde(x, z), M.grab.y + M.grab.hoch); dazu('Tor Ja', M.torJa); dazu('Schatzkammer', M.schatz);
  dazu('Tor Ia', M.torIa); dazu('Seitenkammer', M.annex);
  const g = M.grab, s = M.grabStufen, a = M.annex, u = M.annexStufen;
  for (let i = 0; i < s.zahl; i++) dazu('Stufe', { x0: g.x0 + i * s.tief, x1: g.x0 + (i + 1) * s.tief, z0: s.z0, z1: s.z1 }, -(i + 1) * s.steig, g.y + g.hoch);
  for (let i = 0; i < u.zahl; i++) dazu('Stufe', { x0: u.x0, x1: u.x1, z0: a.z1 - (i + 1) * u.tief, z1: a.z1 - i * u.tief }, -(i + 1) * u.steig, a.y + a.hoch);
  return l;
}
const wert = (v, z, x) => typeof v === 'function' ? v(z, x) : v;
const BEREICHE = bereiche();
// Liefert { y, decke, name } oder null (Fels)
export function boden(x, z) {
  let b = null;
  for (const r of BEREICHE) if (x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1) { const y = wert(r.y, z, x), d = wert(r.decke, z, x); if (!b) b = { y, decke: d, name: r.name }; else { if (y > b.y) { b.y = y; b.name = r.name; } b.decke = Math.min(b.decke, d); } }
  return b;
}
export function hindernisse() {
  const s = M.sarkophag, l = [{ name: 'Sarkophag', typ: 'kasten', x0: s.x0, x1: s.x1, z0: s.z0, z1: s.z1 }];
  for (const f of M.fackeln) if (!f.wand) l.push({ name: 'Fackel', typ: 'kreis', x: f.x, z: f.z, r: 0.14 });
  for (const d of M.dinge) l.push(d.r ? { name: d.art, typ: 'kreis', x: d.x, z: d.z, r: d.liegt ? d.hoch * 0.6 : d.r } : { name: d.art, typ: 'kasten', x0: d.x0, x1: d.x1, z0: d.z0, z1: d.z1 });
  return l;
}
export function zufall(saat) {
  let a = saat >>> 0;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
