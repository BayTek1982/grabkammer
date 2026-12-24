// Grabbeigaben, Sarkophag und Schutt: eigene, einfache Formen (nachempfunden, keine fremden Modelle).
import * as THREE from 'three';
import { M, boden, zufall } from './masse.js';

const m4 = (...teile) => teile.reduce((a, b) => a.multiply(b), new THREE.Matrix4());
const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z), RX = w => new THREE.Matrix4().makeRotationX(w), RY = w => new THREE.Matrix4().makeRotationY(w), RZ = w => new THREE.Matrix4().makeRotationZ(w), SK = (x, y, z) => new THREE.Matrix4().makeScale(x, y, z);
const PROFIL = {
  schlank: [[0.34, 0], [0.72, 0.1], [1, 0.42], [0.96, 0.6], [0.6, 0.78], [0.42, 0.88], [0.44, 0.95], [0.54, 1]],
  bauch: [[0.5, 0], [0.88, 0.14], [1, 0.4], [0.88, 0.64], [0.55, 0.8], [0.46, 0.9], [0.62, 1]],
  korb: [[0.72, 0], [0.98, 0.45], [1, 0.8], [0.96, 0.82], [0.7, 0.95], [0.3, 1], [0.02, 1.02]],
  kanope: [[0.6, 0], [0.9, 0.12], [1, 0.42], [0.86, 0.66], [0.62, 0.72], [0.66, 0.76], [0.7, 0.86], [0.58, 0.96], [0.3, 1], [0.02, 1.01]],
};
const profil = (n, r, h) => PROFIL[n].map(([a, b]) => [a * r, b * h]);

function truhe(bau, d, y) {
  const { x0, x1, z0, z1, hoch: h, farbe } = d, f = 0.05;
  for (const [x, z] of [[x0, z0], [x1 - f, z0], [x0, z1 - f], [x1 - f, z1 - f]]) bau.box('holz', x, x + f, y, y + h * 0.82, z, z + f);                 // Beine
  bau.box(farbe, x0 + 0.015, x1 - 0.015, y + 0.07, y + h * 0.8, z0 + 0.015, z1 - 0.015);                                                           // Kasten
  bau.box(farbe, x0 - 0.02, x1 + 0.02, y + h * 0.8, y + h * 0.88, z0 - 0.02, z1 + 0.02);                                                           // Deckel
  bau.box('gold', x0 + 0.01, x1 - 0.01, y + h * 0.66, y + h * 0.71, z0 + 0.01, z1 - 0.01); bau.box('gold', x0 + 0.01, x1 - 0.01, y + 0.1, y + 0.14, z0 + 0.01, z1 - 0.01);   // Zierbänder
  bau.dreh('gold', (x0 + x1) / 2, y + h * 0.88, (z0 + z1) / 2, [[0.012, 0], [0.012, 0.02], [0.03, 0.035], [0.03, 0.05], [0.002, 0.06]], 10);        // Knauf
  if (d.boot) {   // kleines Bootsmodell auf dem Deckel
    const lang = z1 - z0 > x1 - x0, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, yb = y + h * 0.88, dr = lang ? RY(Math.PI / 2) : RY(0);
    bau.form('holz', new THREE.SphereGeometry(1, 12, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), m4(T(mx, yb + 0.075, mz), dr, SK(0.36, 0.07, 0.08)));
    bau.form('holzrot', new THREE.BoxGeometry(0.16, 0.07, 0.1), m4(T(mx, yb + 0.11, mz), dr)); bau.rohr('holz', [mx, yb + 0.07, mz], [mx, yb + 0.34, mz], 0.008, 0.006, 6);
  }
}
function liege(bau, d, y) {
  const { x0, x1, z0, z1 } = d, h = 0.46, b = 0.05;
  for (const [x, z] of [[x0, z0], [x1 - b, z0], [x0, z1 - b], [x1 - b, z1 - b]]) bau.box('holz', x, x + b, y, y + h, z, z + b);
  bau.box('holz', x0, x1, y + h - 0.06, y + h, z0, z0 + b); bau.box('holz', x0, x1, y + h - 0.06, y + h, z1 - b, z1); bau.box('holz', x0, x0 + b, y + h - 0.06, y + h, z0, z1); bau.box('holz', x1 - b, x1, y + h - 0.06, y + h, z0, z1);
  bau.box('tuch', x0 + b, x1 - b, y + h - 0.035, y + h - 0.012, z0 + b, z1 - b);                                // Bespannung
  bau.box('holz', x1 - 0.03, x1, y + h, y + h + 0.3, z0, z1); bau.box('gold', x1 - 0.035, x1 + 0.005, y + h + 0.3, y + h + 0.33, z0, z1);   // Fußbrett
  bau.form('holz', new THREE.BoxGeometry(0.2, 0.09, 0.3), m4(T(x0 + 0.28, y + h + 0.03, (z0 + z1) / 2), RY(0.2)));   // Kopfstütze (Klotz)
}
function raeder(bau, d, y) {   // zwei Wagenräder, an die Westwand gelehnt
  const R = 0.46;
  for (const [i, cx] of [d.x0 + R + 0.02, d.x1 - R - 0.02].entries()) {
    const lehn = i ? 0.2 : 0.27, m = m4(T(cx, y + R * Math.cos(lehn) + 0.02, d.z0 + 0.05 + R * Math.sin(lehn) + i * 0.05), RX(lehn));
    bau.form('holz', new THREE.TorusGeometry(R, 0.028, 6, 28), m); bau.form('holz', new THREE.CylinderGeometry(0.05, 0.05, 0.1, 10), m4(m.clone(), RX(Math.PI / 2)));
    for (let k = 0; k < 6; k++) bau.form('holz', new THREE.CylinderGeometry(0.014, 0.017, R - 0.03, 6), m4(m.clone(), RZ(k * Math.PI / 3 + i * 0.3), T(0, R / 2, 0)));
  }
}
function schrein(bau, d, y) {
  const { x0, x1, z0, z1, hoch: h } = d;
  bau.box('schwarz', x0 - 0.03, x1 + 0.03, y, y + 0.1, z0 - 0.03, z1 + 0.03); bau.box('gold', x0, x1, y + 0.1, y + h - 0.16, z0, z1);
  bau.box('gold', x0 - 0.03, x1 + 0.03, y + h - 0.16, y + h - 0.12, z0 - 0.03, z1 + 0.03); bau.box('gold', x0 - 0.06, x1 + 0.06, y + h - 0.12, y + h - 0.04, z0 - 0.06, z1 + 0.06);
  bau.box('gold', x0 - 0.02, x1 + 0.02, y + h - 0.04, y + h, z0 - 0.02, z1 + 0.02);
  for (const z of [z0 + 0.12, z1 - 0.12]) bau.box('schwarz', x1 - 0.005, x1 + 0.006, y + 0.2, y + h - 0.26, Math.min(z, (z0 + z1) / 2 + (z < (z0 + z1) / 2 ? -0.02 : 0.02)), Math.max(z, (z0 + z1) / 2 + (z < (z0 + z1) / 2 ? -0.02 : 0.02)));   // zwei dunkle Türfelder
}
function gefaess(bau, d, y) {
  const stoff = d.stoff ?? (d.art === 'korb' ? 'korb' : d.art === 'kanope' ? 'alabaster' : 'ton'), form = d.art === 'krug' ? (d.form ?? 'schlank') : d.art, seiten = d.art === 'korb' ? 14 : 18;
  if (d.liegt) { bau.dreh(stoff, 0, 0, 0, profil(form, d.r, d.hoch), seiten, m4(T(d.x, y + d.r * 0.96, d.z), RY(d.liegt), RZ(Math.PI / 2), T(0, -d.hoch / 2, 0))); return; }
  bau.dreh(stoff, d.x, y, d.z, profil(form, d.r, d.hoch), seiten);
  if (d.art === 'krug') bau.dreh('schwarz', d.x, y + d.hoch * 0.93, d.z, [[0.01, 0], [d.r * PROFIL[form].at(-2)[0] * 0.95, 0]], seiten);   // dunkle Öffnung
  if (d.art === 'korb') for (const t of [0.3, 0.62]) bau.dreh('holz', d.x, y + d.hoch * t, d.z, [[d.r * (0.72 + 0.28 * Math.min(1, t / 0.45)) + 0.004, 0], [d.r * (0.72 + 0.28 * Math.min(1, (t + 0.03) / 0.45)) + 0.004, d.hoch * 0.03]], seiten);
}
export function dingeBauen(bau) {
  for (const d of M.dinge) { const y = boden(d.x ?? (d.x0 + d.x1) / 2, d.z ?? (d.z0 + d.z1) / 2).y; ({ truhe, liege, raeder, schrein })[d.art]?.(bau, d, y); if (d.r) gefaess(bau, d, y); }
}

// Sarkophag: Sockel, Wanne mit Bildfeld an den Längsseiten, gewölbter Deckel
export function sarkophagBauen(bau) {
  const k = M.sarkophag, y0 = M.grab.y, kb = y0 + k.hoch - k.deckel - 0.1, s = 0.05;
  bau.wand('quarzit', 'x', k.x0 - s, k.z0 - s, k.z1 + s, y0 - 0.3, y0 + 0.14, -1); bau.wand('quarzit', 'x', k.x1 + s, k.z0 - s, k.z1 + s, y0 - 0.3, y0 + 0.14, 1); bau.wand('quarzit', 'z', k.z0 - s, k.x0 - s, k.x1 + s, y0 - 0.3, y0 + 0.14, -1); bau.wand('quarzit', 'z', k.z1 + s, k.x0 - s, k.x1 + s, y0 - 0.3, y0 + 0.14, 1);
  bau.platte('quarzit', y0 + 0.14, k.x0 - s, k.x1 + s, k.z0 - s, k.z1 + s, 1, [[k.x0, k.x1, k.z0, k.z1]]);
  bau.wand('relief', 'x', k.x0, k.z0, k.z1, y0 + 0.14, kb, -1); bau.wand('relief', 'x', k.x1, k.z0, k.z1, y0 + 0.14, kb, 1); bau.wand('quarzit', 'z', k.z0, k.x0, k.x1, y0 + 0.14, kb, -1); bau.wand('quarzit', 'z', k.z1, k.x0, k.x1, y0 + 0.14, kb, 1);
  // Deckel: steht 6 cm über, oben flach gewölbt
  const u = 0.06, x0 = k.x0 - u, x1 = k.x1 + u, z0 = k.z0 - u, z1 = k.z1 + u, rand = kb + 0.12, n = 8, hoehe = x => rand + (k.deckel - 0.02) * Math.sin(Math.PI * (x - x0) / (x1 - x0)) ** 0.7;
  bau.platte('deckel', kb, x0, x1, z0, z1, -1, [[k.x0, k.x1, k.z0, k.z1]]);
  bau.wand('deckel', 'x', x0, z0, z1, kb, rand, -1); bau.wand('deckel', 'x', x1, z0, z1, kb, rand, 1); bau.wand('deckel', 'z', z0, x0, x1, kb, rand, -1); bau.wand('deckel', 'z', z1, x0, x1, kb, rand, 1);
  bau.neu();
  for (let i = 0; i < n; i++) {
    const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n, ha = hoehe(a), hb = hoehe(b);
    bau.viereck('deckel', [[a, ha, z0], [b, hb, z0], [b, hb, z1], [a, ha, z1]], [0, 1, 0]);
  }
  for (const [z, r] of [[z0, -1], [z1, 1]]) { bau.neu(); for (let i = 0; i < n; i++) { const a = x0 + (x1 - x0) * i / n, b = x0 + (x1 - x0) * (i + 1) / n; bau.viereck('deckel', [[a, rand, z], [b, rand, z], [b, Math.max(rand + 1e-3, hoehe(b)), z], [a, Math.max(rand + 1e-3, hoehe(a)), z]], [0, 0, r]); } }
}

// Schutt: abgeplatzte Steinbrocken am Boden, vor allem in der Grabkammer um den Sarkophag und entlang der Wände
export function schuttBauen(bau) {
  const rz = zufall(4711), k = M.sarkophag, frei = (x, z) => { const b = boden(x, z); return b && !['Stufe', 'Treppe', 'Podest'].includes(b.name) && !(x > k.x0 - 0.08 && x < k.x1 + 0.08 && z > k.z0 - 0.08 && z < k.z1 + 0.08) && !M.dinge.some(d => d.r ? Math.hypot(x - d.x, z - d.z) < d.r + 0.05 : x > d.x0 - 0.05 && x < d.x1 + 0.05 && z > d.z0 - 0.05 && z < d.z1 + 0.05) ? b : null; };
  const stein = (x, z, r, flach = 1) => { const b = frei(x, z); if (!b || !frei(x + r, z) || !frei(x - r, z) || !frei(x, z + r) || !frei(x, z - r)) return; const g = new THREE.IcosahedronGeometry(1, r > 0.09 ? 4 : r > 0.045 ? 2 : 1), p = g.attributes.position;
    // Bruchstein: eine Kugel, von zufälligen Ebenen beschnitten; dadurch ebene Bruchflächen mit scharfen Kanten
    const ebenen = Array.from({ length: 11 }, () => { const w = rz() * 6.283, h = rz() * 2 - 1, q = Math.sqrt(1 - h * h); return [Math.cos(w) * q, h, Math.sin(w) * q, 0.55 + rz() * 0.4]; });
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let l = 1.05; for (const [a, b, c, d] of ebenen) { const q = x * a + y * b + z * c; if (q > 0.05) l = Math.min(l, d / q); } l += 0.02 * Math.sin(x * 9 + r * 700) * Math.sin(y * 8 + 2) * Math.sin(z * 10); p.setXYZ(i, x * l, y * l, z * l); } g.computeVertexNormals(); bau.form('schutt', g, m4(T(x, b.y + r * 0.22, z), RY(rz() * 6.28), RX(rz() * 0.5), SK(r, r * (0.35 + rz() * 0.3) * flach, r * (0.6 + rz() * 0.5)))); };
  const haufen = (x, z, zahl, weit, gross) => { for (let i = 0; i < zahl; i++) { const w = rz() * 6.283, d = weit * Math.sqrt(rz()); stein(x + Math.cos(w) * d, z + Math.sin(w) * d, gross * (0.3 + rz() ** 2)); } };
  haufen(5.4, 1.5, 34, 0.7, 0.11); haufen(5.3, -1.0, 18, 0.5, 0.09); haufen(7.5, 0.0, 22, 0.6, 0.1); haufen(6.4, 1.6, 20, 0.6, 0.1); haufen(6.3, -2.4, 16, 0.6, 0.1); haufen(4.8, 0.4, 26, 0.9, 0.12);
  haufen(1.2, -3.0, 14, 0.5, 0.09); haufen(-4.2, -0.4, 10, 0.4, 0.08); haufen(0.5, 3.0, 12, 0.5, 0.07); haufen(-0.4, 6.5, 10, 0.4, 0.07); haufen(-2.6, -5.2, 14, 0.6, 0.1); haufen(6.6, 4.6, 14, 0.7, 0.09); haufen(3.0, -0.4, 8, 0.3, 0.08);
  const g = M.grab; for (let i = 0; i < 60; i++) { const t = rz(), seite = Math.floor(rz() * 4), e = 0.1 + rz() * 0.25; stein(seite === 0 ? g.x0 + e : seite === 1 ? g.x1 - e : g.x0 + t * (g.x1 - g.x0), seite === 2 ? g.z0 + e : seite === 3 ? g.z1 - e : g.z0 + t * (g.z1 - g.z0), 0.03 + rz() * 0.06); }
  // Größere Brocken und flache Platten: rings um den Sarkophag und an den Wänden aller Kammern (dort, wo niemand geht)
  for (let i = 0; i < 70; i++) { const r = 0.05 + rz() ** 2 * 0.13, a = r + 0.1 + rz() * 0.22, t = rz(), seite = Math.floor(rz() * 4); stein(seite === 0 ? k.x0 - a : seite === 1 ? k.x1 + a : k.x0 + t * (k.x1 - k.x0), seite === 2 ? k.z0 - a : seite === 3 ? k.z1 + a : k.z0 + t * (k.z1 - k.z0), r, rz() < 0.35 ? 0.4 : 1); }
  for (const [raum, zahl] of [[g, 70], [M.vor, 45], [M.schatz, 40], [M.annex, 40]]) for (let i = 0; i < zahl; i++) { const r = 0.05 + rz() ** 2 * 0.15, e = r + 0.03 + rz() * 0.2, t = rz(), seite = Math.floor(rz() * 4); stein(seite === 0 ? raum.x0 + e : seite === 1 ? raum.x1 - e : raum.x0 + t * (raum.x1 - raum.x0), seite === 2 ? raum.z0 + e : seite === 3 ? raum.z1 - e : raum.z0 + t * (raum.z1 - raum.z0), r, rz() < 0.3 ? 0.4 : 1); }
}
