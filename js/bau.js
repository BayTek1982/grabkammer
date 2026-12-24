// Baukasten: sammelt Flächen und Körper je Material und fügt sie zu einem Netz zusammen.
// Das Grab ist aus dem Fels geschlagen, darum bestehen Räume nur aus Innenflächen, die in den Raum zeigen.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const oben = new THREE.Vector3(0, 1, 0);
// Oberflächen-Koordinaten in Metern, damit spätere Texturen überall gleich groß sind
function weltUV(g) {
  const p = g.attributes.position, n = g.attributes.normal, t = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { const a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i)); if (b >= a && b >= c) { t[i * 2] = p.getX(i); t[i * 2 + 1] = -p.getZ(i); } else if (a > c) { t[i * 2] = -p.getZ(i); t[i * 2 + 1] = p.getY(i); } else { t[i * 2] = p.getX(i); t[i * 2 + 1] = p.getY(i); } }
  g.setAttribute('uv', new THREE.BufferAttribute(t, 2));
}
const schnitte = (a, b, werte) => [...new Set([a, b, ...werte.filter(v => v > a && v < b)])].sort((p, q) => p - q);

// Unebener Fels: ein fester Versatz je Ort im Raum. Weil er nur vom Ort abhängt, bleiben alle Kanten zwischen Flächen geschlossen.
const streu = (x, y, z, s) => { let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177) ^ Math.imul(s, 2246822519); h = Math.imul(h ^ (h >>> 13), 3266489917); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function rausch(x, y, z, s) {
  const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), w = t => t * t * (3 - 2 * t), u = w(x - i), v = w(y - j), q = w(z - k), m = (a, b, t) => a + (b - a) * t;
  return m(m(m(streu(i, j, k, s), streu(i + 1, j, k, s), u), m(streu(i, j + 1, k, s), streu(i + 1, j + 1, k, s), u), v), m(m(streu(i, j, k + 1, s), streu(i + 1, j, k + 1, s), u), m(streu(i, j + 1, k + 1, s), streu(i + 1, j + 1, k + 1, s), u), v), q) - 0.5;
}
export function versatz(x, y, z, staerke) {
  const a0 = staerke(x, y, z), a = a0.a ?? a0, kante = a0.k ?? 0, h = (s) => kante * (1.7 * rausch(x * 5.1 + 2.2, y * 5.1 + 4.4, z * 5.1 + 6.6, s + 30) + 0.6 * rausch(x * 11.7, y * 11.7, z * 11.7, s + 40)), f = (s) => rausch(x * 0.9 + 3.1, y * 0.9 + 7.7, z * 0.9 + 1.3, s) * 1.5 + rausch(x * 2.6, y * 2.6, z * 2.6, s + 10) * 0.6 + rausch(x * 0.33 + 5.2, y * 0.33 + 1.1, z * 0.33 + 8.4, s + 20) * 1.7 + rausch(x * 6.1, y * 6.1, z * 6.1, s + 50) * 0.35;
  return [a * f(1) + h(1), a * 0.5 * f(2) + h(2), a * f(3) + h(3)];
}
const RASTER = 0.075;
function teilung(a, b) {   // Stützstellen 0..1 entlang einer Kante; bei achsparallelen Kanten auf einem festen Raster, damit Nachbarflächen dieselben Punkte haben
  const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(...d), achsen = d.filter(v => Math.abs(v) > 1e-6).length, t = [0];
  if (achsen === 1) { const i = d.findIndex(v => Math.abs(v) > 1e-6), lo = Math.min(a[i], b[i]), hi = Math.max(a[i], b[i]); for (let k = Math.ceil((lo + 0.02) / RASTER); k * RASTER < hi - 0.02; k++) t.push((k * RASTER - a[i]) / d[i]); }
  else { const n = Math.max(1, Math.ceil(l / RASTER)); for (let k = 1; k < n; k++) t.push(k / n); }
  t.push(1); return t.sort((p, q) => p - q);
}

export class Bau {
  // staerke(x, y, z): wie uneben der Fels an diesem Ort ist (Meter); glatt: Materialien, deren Flächen eben bleiben
  constructor(staerke = null, glatt = [], senke = null) { this.teile = new Map(); this.staerke = staerke; this.senke = senke;   // senke(x, y, z): zusätzliche Absenkung waagrechter Flächen
    this.glatt = new Set(glatt); this.gruppe = 0; }
  neu() { return ++this.gruppe; }
  dazu(mat, geo, m, koerper = true) {
    if (m) geo.applyMatrix4(m);
    if (geo.index) geo = geo.toNonIndexed();
    for (const n of Object.keys(geo.attributes)) if (!['position', 'normal'].includes(n)) geo.deleteAttribute(n);
    weltUV(geo); geo.clearGroups(); geo.userData = { gruppe: this.gruppe, koerper };
    if (!this.teile.has(mat)) this.teile.set(mat, []);
    this.teile.get(mat).push(geo); return geo;
  }
  // Viereck aus vier Ecken; n = Richtung, in die es zeigen soll
  viereck(mat, p, n) {
    const a = new THREE.Vector3(...p[0]), k = new THREE.Vector3().subVectors(new THREE.Vector3(...p[1]), a).cross(new THREE.Vector3().subVectors(new THREE.Vector3(...p[3]), a)).normalize();
    if (k.dot(new THREE.Vector3(...n)) < 0) { p = [p[0], p[3], p[2], p[1]]; k.negate(); }
    const uneben = this.staerke && !this.glatt.has(mat), ts = uneben ? teilung(p[0], p[1]) : [0, 1], tt = uneben ? teilung(p[0], p[3]) : [0, 1];
    const pkt = (s, t) => p[0].map((_, i) => (p[0][i] * (1 - s) + p[1][i] * s) * (1 - t) + (p[3][i] * (1 - s) + p[2][i] * s) * t), ort = [];
    for (let i = 0; i < ts.length - 1; i++) for (let j = 0; j < tt.length - 1; j++) { const A = pkt(ts[i], tt[j]), B = pkt(ts[i + 1], tt[j]), C = pkt(ts[i + 1], tt[j + 1]), D = pkt(ts[i], tt[j + 1]); ort.push(A, B, C, A, C, D); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(ort.flat(), 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(ort.flatMap(() => [k.x, k.y, k.z]), 3));
    const fertig = this.dazu(mat, g, null, false);
    if (uneben) {   // erst nach den Oberflächen-Koordinaten verschieben; die Richtung der Fläche folgt dem Versatz
      const P = fertig.attributes.position, N = fertig.attributes.normal, e = 0.03, t1 = new THREE.Vector3(p[1][0] - p[0][0], p[1][1] - p[0][1], p[1][2] - p[0][2]).normalize(), t2 = new THREE.Vector3().crossVectors(k, t1), sen = this.senke && k.y > 0.9 ? this.senke : null, v = (x, y, z) => { const q = new THREE.Vector3(...versatz(x, y, z, this.staerke)); if (sen) q.y += sen(x, y, z); return q; };
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i), d = v(x, y, z);
        const d1 = v(x + t1.x * e, y + t1.y * e, z + t1.z * e).sub(d).divideScalar(e).add(t1), d2 = v(x + t2.x * e, y + t2.y * e, z + t2.z * e).sub(d).divideScalar(e).add(t2), nn = d1.cross(d2).normalize();
        P.setXYZ(i, x + d.x, y + d.y, z + d.z); N.setXYZ(i, nn.x, nn.y, nn.z);
      }
    }
    return fertig;
  }
  // Senkrechte Wand. achse 'x': Wand bei x = wert, sie läuft entlang z von a0 bis a1. achse 'z' entsprechend.
  // nach = +1 oder -1: Richtung, in die sie zeigt. loecher: [[a0, a1, y0, y1], ...]
  wand(mat, achse, wert, a0, a1, y0, y1, nach, loecher = []) {
    this.neu();
    const as = schnitte(a0, a1, loecher.flatMap(l => [l[0], l[1]])), ys = schnitte(y0, y1, loecher.flatMap(l => [l[2], l[3]]));
    const pkt = (a, y) => achse === 'x' ? [wert, y, a] : [a, y, wert], n = achse === 'x' ? [nach, 0, 0] : [0, 0, nach];
    for (let i = 0; i < as.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
      const ma = (as[i] + as[i + 1]) / 2, my = (ys[j] + ys[j + 1]) / 2;
      if (loecher.some(l => ma > l[0] && ma < l[1] && my > l[2] && my < l[3])) continue;
      this.viereck(mat, [pkt(as[i], ys[j]), pkt(as[i + 1], ys[j]), pkt(as[i + 1], ys[j + 1]), pkt(as[i], ys[j + 1])], n);
    }
  }
  // Waagrechte Fläche in Höhe y; nach = +1 (Boden) oder -1 (Decke). loecher: [[x0, x1, z0, z1], ...]
  platte(mat, y, x0, x1, z0, z1, nach, loecher = []) {
    this.neu();
    const xs = schnitte(x0, x1, loecher.flatMap(l => [l[0], l[1]])), zs = schnitte(z0, z1, loecher.flatMap(l => [l[2], l[3]]));
    for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) {
      const mx = (xs[i] + xs[i + 1]) / 2, mz = (zs[j] + zs[j + 1]) / 2;
      if (loecher.some(l => mx > l[0] && mx < l[1] && mz > l[2] && mz < l[3])) continue;
      this.viereck(mat, [[xs[i], y, zs[j]], [xs[i + 1], y, zs[j]], [xs[i + 1], y, zs[j + 1]], [xs[i], y, zs[j + 1]]], [0, nach, 0]);
    }
  }
  // Rechteckiger Raum von innen. b: { x0, x1, z0, z1, y, hoch }. loecher: { n: [[z0, z1, y0, y1]], s, o: [[x0, x1, y0, y1]], w }
  raum(b, stoffe, loecher = {}) {
    const y1 = b.y + b.hoch;
    this.platte(stoffe.boden, b.y, b.x0, b.x1, b.z0, b.z1, 1); this.platte(stoffe.decke, y1, b.x0, b.x1, b.z0, b.z1, -1);
    this.wand(stoffe.nord ?? stoffe.wand, 'x', b.x1, b.z0, b.z1, b.y, y1, -1, loecher.n); this.wand(stoffe.sued ?? stoffe.wand, 'x', b.x0, b.z0, b.z1, b.y, y1, 1, loecher.s);
    this.wand(stoffe.ost ?? stoffe.wand, 'z', b.z1, b.x0, b.x1, b.y, y1, -1, loecher.o); this.wand(stoffe.west ?? stoffe.wand, 'z', b.z0, b.x0, b.x1, b.y, y1, 1, loecher.w);
  }
  // Durchgang: Boden, Decke und zwei Laibungen. laengs = 'x' oder 'z' (Laufrichtung)
  tor(b, stoffe, laengs) {
    const y1 = b.y + b.hoch;
    this.platte(stoffe.boden, b.y, b.x0, b.x1, b.z0, b.z1, 1); this.platte(stoffe.decke, y1, b.x0, b.x1, b.z0, b.z1, -1);
    if (laengs === 'z') { this.wand(stoffe.wand, 'x', b.x1, b.z0, b.z1, b.y, y1, -1); this.wand(stoffe.wand, 'x', b.x0, b.z0, b.z1, b.y, y1, 1); }
    else { this.wand(stoffe.wand, 'z', b.z1, b.x0, b.x1, b.y, y1, -1); this.wand(stoffe.wand, 'z', b.z0, b.x0, b.x1, b.y, y1, 1); }
  }
  box(mat, x0, x1, y0, y1, z0, z1) {
    this.neu(); return this.dazu(mat, new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), new THREE.Matrix4().makeTranslation((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
  }
  rohr(mat, a, b, r0, r1 = r0, seiten = 14) {
    const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), l = new THREE.Vector3().subVectors(B, A), len = l.length();
    this.neu(); const m = new THREE.Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(oben, l.normalize()), new THREE.Vector3(1, 1, 1));
    return this.dazu(mat, new THREE.CylinderGeometry(r1, r0, len, seiten), m);
  }
  // Drehkörper um die senkrechte Achse: profil = [[radius, höhe], ...] von unten nach oben
  dreh(mat, x, y, z, profil, seiten = 16, m = null) {
    this.neu(); const g = new THREE.LatheGeometry(profil.map(([r, h]) => new THREE.Vector2(Math.max(r, 1e-4), h)), seiten); g.translate(x, y, z); return this.dazu(mat, g, m);
  }
  form(mat, geo, m) { this.neu(); return this.dazu(mat, geo, m); }
  // karten: diese Materialien bekommen die Lichtkarten-Koordinaten (uv1), in dieser Reihenfolge wie in werkzeug/licht-export.mjs
  netze(materialien, karten = [], uvs = null) {
    const gruppe = new THREE.Group(), ab = {}; let summe = 0;
    for (const n of karten) { ab[n] = summe; for (const g of this.teile.get(n) ?? []) summe += g.attributes.position.count; }
    if (uvs && uvs.length !== summe * 2) throw new Error('Das vorberechnete Licht passt nicht mehr zum Grab. Bitte neu rechnen (werkzeug/licht.bat).');
    for (const [name, liste] of this.teile) {
      if (!materialien[name]) throw new Error('Material fehlt: ' + name);
      const g = mergeGeometries(liste, false); if (!g) throw new Error('Zusammenfügen misslungen: ' + name);
      if (uvs && name in ab) g.setAttribute('uv1', new THREE.BufferAttribute(uvs.slice(ab[name] * 2, (ab[name] + g.attributes.position.count) * 2), 2));
      const n = new THREE.Mesh(g, materialien[name]); n.name = name; n.matrixAutoUpdate = false; gruppe.add(n);
    }
    return gruppe;
  }
}
