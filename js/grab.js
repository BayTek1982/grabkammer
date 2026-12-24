// Das Grab: Treppe, Gang, Vorkammer, Grabkammer, Schatzkammer, Seitenkammer, Sarkophag, Beigaben, Fackeln.
import { M, gangBoden, mulde } from './masse.js';
import { dingeBauen, sarkophagBauen, schuttBauen } from './dinge.js';

// Ausgebrochene Türkanten: nah an Laibung und Sturz jedes Durchgangs ist der Fels zusätzlich fein zerklüftet
const TORE = [['torI', 'z'], ['torB', 'z'], ['torJa', 'z'], ['torIa', 'z'], ['torJ', 'x']];
function kante(x, y, z) {
  let k = 0;
  for (const [n, laengs] of TORE) {
    const t = M[n], l = laengs === 'z' ? z : x, q = laengs === 'z' ? x : z, l0 = laengs === 'z' ? t.z0 : t.x0, l1 = laengs === 'z' ? t.z1 : t.x1, q0 = laengs === 'z' ? t.x0 : t.z0, q1 = laengs === 'z' ? t.x1 : t.z1, oben = t.y + t.hoch;
    if (l < l0 - 0.35 || l > l1 + 0.35 || y < t.y + 0.25) continue;                                        // am Boden bleibt die Kante ruhig
    const seite = Math.hypot(Math.min(Math.abs(q - q0), Math.abs(q - q1)), Math.max(0, y - oben)), sturz = Math.hypot(y - oben, Math.max(q0 - q, 0, q - q1));
    const d = Math.hypot(Math.min(seite, sturz), Math.max(l0 - l, 0, l - l1)), w = Math.min(1, Math.max(0, (0.4 - d) / 0.35));
    k = Math.max(k, 0.055 * w * w * (3 - 2 * w));
  }
  return k;
}
// Sarkophag: Kanten bestoßen und verschliffen
function stoss(x, y, z) {
  const k = M.sarkophag, y0 = M.grab.y; if (y < y0 - 0.4 || y > y0 + k.hoch + 0.2 || x < k.x0 - 0.1 || x > k.x1 + 0.1 || z < k.z0 - 0.1 || z > k.z1 + 0.1) return 0;
  const a = [Math.min(Math.abs(x - k.x0), Math.abs(x - k.x1)), Math.min(Math.abs(z - k.z0), Math.abs(z - k.z1)), Math.min(Math.abs(y - y0 - k.hoch + k.deckel), Math.abs(y - y0 - 0.14))].sort((p, q) => p - q);
  return 0.028 * Math.max(0, 1 - a[1] / 0.16);
}
// Wie uneben der Fels ist (Meter): grob behauen, in der verputzten Grabkammer fast eben
export const uneben = (x, y, z) => { const g = M.grab; return { a: x > g.x0 - 0.01 && x < g.x1 + 0.01 && z > g.z0 - 0.01 && z < g.z1 + 0.01 ? 0.012 : 0.034, k: Math.max(kante(x, y, z), stoss(x, y, z)) }; };
// Die Grube um den Sarkophag senkt nur den Boden der Grabkammer
export const senke = (x, y, z) => Math.abs(y - M.grab.y) < 0.01 ? -mulde(x, z) : 0;
export const GLATT = ['sand'];

const FELS = { boden: 'boden', decke: 'fels', wand: 'fels' }, BEMALT = { boden: 'boden', decke: 'fels', wand: 'putz' };
const loch = (t, laengs) => laengs === 'z' ? [t.x0, t.x1, t.y, t.y + t.hoch] : [t.z0, t.z1, t.y, t.y + t.hoch];

export function grabBauen(bau) {
  const { vor, torI, gang, torB, treppe: T, torJ, grab, torJa, schatz, torIa, annex } = M;
  // Vorkammer mit drei Öffnungen: Osten zum Gang, Westen zur Seitenkammer, Norden zur Grabkammer
  bau.raum(vor, FELS, { o: [loch(torI, 'z')], w: [loch(torIa, 'z')], n: [loch(torJ, 'x')] });
  bau.tor(torI, FELS, 'z'); bau.tor(torIa, FELS, 'z'); bau.tor(torJ, FELS, 'x');

  // Gang: steigt nach Osten an. Am unteren Ende ein schmaler Rahmen zum Tor I, am oberen zum höheren, schmaleren Tor B.
  const g0 = gang.z0, g1 = gang.z1, yb = gangBoden, h = gang.hoch;
  bau.neu(); bau.viereck('boden', [[gang.x0, yb(g0), g0], [gang.x1, yb(g0), g0], [gang.x1, yb(g1), g1], [gang.x0, yb(g1), g1]], [0, 1, 0]);
  bau.neu(); bau.viereck('fels', [[gang.x0, yb(g0) + h, g0], [gang.x1, yb(g0) + h, g0], [gang.x1, yb(g1) + h, g1], [gang.x0, yb(g1) + h, g1]], [0, -1, 0]);
  for (const [x, n] of [[gang.x0, 1], [gang.x1, -1]]) bau.neu(), bau.viereck('fels', [[x, yb(g0), g0], [x, yb(g1), g1], [x, yb(g1) + h, g1], [x, yb(g0) + h, g0]], [n, 0, 0]);
  bau.wand('fels', 'z', g0, gang.x0, gang.x1, 0, h, 1, [loch(torI, 'z')]);
  bau.wand('fels', 'z', g1, gang.x0, torB.x0, yb(g1), yb(g1) + h, -1); bau.wand('fels', 'z', g1, torB.x1, gang.x1, yb(g1), yb(g1) + h, -1);
  bau.wand('fels', 'z', g1, torB.x0, torB.x1, yb(g1) + h, torB.y + torB.hoch, 1);
  bau.tor(torB, FELS, 'z');

  // Treppengrube: unter freiem Himmel, Wände bis zum Gelände
  const zE = M.podest.z1, yG = M.gelaende;
  bau.wand('fels', 'z', T.z0, T.x0, T.x1, T.y, yG, 1, [loch(torB, 'z')]); bau.wand('fels', 'z', zE, T.x0, T.x1, M.oben, yG, -1);
  bau.wand('fels', 'x', T.x0, T.z0, zE, T.y, yG, 1); bau.wand('fels', 'x', T.x1, T.z0, zE, T.y, yG, -1);
  // Stufen: nur die sichtbaren Flächen (Tritt und Stirn)
  for (let k = 0; k <= T.stufen; k++) { const y = T.y + k * T.steig, z = T.z0 + k * T.lauf; bau.platte('stufe', y, T.x0, T.x1, z, k < T.stufen ? z + T.lauf : zE, 1); if (k) bau.wand('stufe', 'z', z, T.x0, T.x1, y - T.steig, y, -1); }
  bau.platte('sand', yG, -40, 40, -40, 50, 1, [[T.x0 + 0.05, T.x1 - 0.05, T.z0 + 0.05, zE - 0.05]]);

  // Grabkammer: Wände verputzt (später bemalt), Boden 1 m tiefer, Stufen hinab (nachempfunden)
  bau.raum(grab, { ...BEMALT, nord: 'wandN', sued: 'wandS', west: 'wandW', ost: 'wandO' }, { s: [loch(torJ, 'x')], o: [loch(torJa, 'z')] });
  const s = M.grabStufen;
  for (let i = 0; i < s.zahl; i++) { const xa = grab.x0 + i * s.tief, xb = xa + s.tief, y = -(i + 1) * s.steig, tiefer = i + 1 < s.zahl ? y - s.steig : grab.y; bau.platte('stufe', y, xa, xb, s.z0, s.z1, 1); bau.wand('stufe', 'x', xb, s.z0, s.z1, tiefer, y, 1); bau.wand('stufe', 'z', s.z0, xa, xb, grab.y, y, -1); bau.wand('stufe', 'z', s.z1, xa, xb, grab.y, y, 1); }
  bau.tor(torJa, FELS, 'z'); bau.raum(schatz, FELS, { w: [loch(torJa, 'z')] });

  // Seitenkammer: Boden 0,9 m tiefer, zwei grobe Stufen (nachempfunden)
  bau.raum(annex, FELS, { o: [loch(torIa, 'z')] });
  const u = M.annexStufen;
  for (let i = 0; i < u.zahl; i++) { const zb = annex.z1 - i * u.tief, za = zb - u.tief, y = -(i + 1) * u.steig, tiefer = i + 1 < u.zahl ? y - u.steig : annex.y; bau.platte('stufe', y, u.x0, u.x1, za, zb, 1); bau.wand('stufe', 'z', za, u.x0, u.x1, tiefer, y, -1); bau.wand('stufe', 'x', u.x0, za, zb, annex.y, y, -1); bau.wand('stufe', 'x', u.x1, za, zb, annex.y, y, 1); }

  sarkophagBauen(bau); dingeBauen(bau); schuttBauen(bau);
}

// Fackeln: Ständer mit Schale oder Wandhalter. Liefert die Orte der Flammen.
export function fackelnBauen(bau, bodenBei) {
  const orte = [];
  for (const f of M.fackeln) {
    const y = bodenBei(f.x, f.z), fy = y + M.fackelHoehe;
    if (f.wand) { bau.box('bronze', f.x - 0.11, f.x, fy - 0.42, fy - 0.38, f.z - 0.02, f.z + 0.02); bau.rohr('holz', [f.x + 0.02, fy - 0.5, f.z], [f.x + 0.1, fy - 0.08, f.z], 0.02, 0.028, 8); bau.rohr('kohle', [f.x + 0.1, fy - 0.08, f.z], [f.x + 0.115, fy, f.z], 0.035, 0.045, 8); orte.push({ ...f, x: f.x + 0.12, y: fy + 0.04 }); }
    else { bau.rohr('bronze', [f.x, y, f.z], [f.x, y + 0.06, f.z], 0.13, 0.1); bau.rohr('holz', [f.x, y + 0.06, f.z], [f.x, fy - 0.16, f.z], 0.03, 0.03, 10); bau.dreh('bronze', f.x, fy - 0.2, f.z, [[0.03, 0], [0.04, 0.05], [0.07, 0.13], [0.085, 0.17], [0.08, 0.175], [0.06, 0.13]], 14); bau.rohr('kohle', [f.x, fy - 0.07, f.z], [f.x, fy - 0.035, f.z], 0.06, 0.07); bau.dreh('bronze', f.x, y + 0.06, f.z, [[0.1, 0], [0.05, 0.03], [0.035, 0.1]], 12); orte.push({ ...f, y: fy + 0.06 }); }
  }
  return orte;
}
