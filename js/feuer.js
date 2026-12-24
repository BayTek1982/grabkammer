// Flammen, ihr Schein, Funken und Staub in der Luft: kleine Vierecke, die sich zur Kamera drehen.
// Alle Bewegung rechnet die Grafikkarte aus der Zeit.
import * as THREE from 'three';
import { attribute, vec3, float, fract, floor, sin, cos, time, smoothstep, length, mix, hash, cameraWorldMatrix, mx_noise_float, abs, pow, exp, max } from 'three/tsl';
import { zufall } from './masse.js';

function vierecke(liste) {   // liste: [[x, y, z, a, b, c, d], …]
  const pos = [], ecke = [], kenn = [], ind = []; let n = 0;
  for (const q of liste) { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { pos.push(q[0], q[1], q[2]); ecke.push(a, b); kenn.push(q[3] ?? 0, q[4] ?? 0, q[5] ?? 0, q[6] ?? 0); } ind.push(n, n + 1, n + 2, n, n + 2, n + 3); n += 4; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(pos.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  g.setAttribute('ecke', new THREE.Float32BufferAttribute(ecke, 2)); g.setAttribute('kenn', new THREE.Float32BufferAttribute(kenn, 4)); g.setIndex(ind); g.computeBoundingSphere(); g.boundingSphere.radius += 2; return g;
}
const e = attribute('ecke', 'vec2'), k = attribute('kenn', 'vec4'), ort = attribute('position', 'vec3');
const rechts = cameraWorldMatrix.element(0).xyz, hoch = cameraWorldMatrix.element(1).xyz;
const stoff = () => new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, toneMapped: true });

// fackeln: [{ x, y, z, staerke (Regler), saat }]
export function feuerBauen(fackeln, { staub = 90 } = {}) {
  const gruppe = new THREE.Group(), rz = zufall(99);
  for (const f of fackeln) {
    // Flamme: drei hintereinander stehende Schleier aus Zungen, jeder mit eigener Bewegung; dreht sich nur um die Hochachse
    const t = time;
    for (const [nr, b, h, tief, kraft] of [[0, 0.165, 0.225, 0, 1], [1, 0.13, 0.17, 0.02, 0.8], [2, 0.12, 0.275, -0.02, 0.55]]) {
      const fl = stoff(), x = e.x, y = e.y.mul(0.5).add(0.5), s = float(f.saat + nr * 13.7), hin = vec3(rechts.x, 0, rechts.z).normalize();
      const n1 = mx_noise_float(vec3(x.mul(1.3), y.mul(1.7).sub(t.mul(2.1)), s)), n2 = mx_noise_float(vec3(x.mul(3.1), y.mul(3.4).sub(t.mul(4.0)), s.add(7))), n3 = mx_noise_float(vec3(x.mul(7), y.mul(5.5).sub(t.mul(6.5)), s.add(19)));
      const xx = x.add(n1.mul(0.7).add(n2.mul(0.36)).mul(y.mul(1.1).add(0.03))), rand = abs(xx).div(pow(y.oneMinus().max(0), 0.8).mul(pow(y.add(0.03), 0.42).mul(1.2)).mul(0.85).add(0.015));
      const dichte = smoothstep(1.0, 0.25, rand.add(n3.mul(0.35).mul(y.add(0.2)))).mul(smoothstep(0.0, 0.16, y)).mul(smoothstep(1.0, 0.55, y.add(n2.mul(0.35)))), faser = smoothstep(-0.55, 0.45, n2.add(n3.mul(0.6))).mul(0.6).add(0.4), glut = dichte.mul(smoothstep(0.85, 0.15, y).mul(0.75).add(0.25)).mul(faser);
      const farbe = mix(mix(vec3(0.75, 0.10, 0.012), vec3(1.0, 0.36, 0.055), smoothstep(0.05, 0.4, glut)), vec3(1.0, 0.64, 0.20), smoothstep(0.4, 0.95, glut));
      fl.positionNode = ort.add(hin.mul(e.x.mul(b))).add(vec3(0, 1, 0).mul(e.y.mul(h).add(h))).add(vec3(cameraWorldMatrix.element(2).x, 0, cameraWorldMatrix.element(2).z).mul(tief));
      fl.colorNode = farbe.mul(dichte).mul(faser).mul(f.staerke.mul(0.7).add(0.3)).mul(1.35 * kraft).add(vec3(0.05, 0.10, 0.35).mul(smoothstep(0.16, 0.02, y)).mul(dichte).mul(0.7));
      gruppe.add(new THREE.Mesh(vierecke([[f.x, f.y - 0.115, f.z]]), fl));
    }
    // Schein um die Flamme
    const sch = stoff(); sch.positionNode = ort.add(rechts.mul(e.x.mul(0.42))).add(hoch.mul(e.y.mul(0.42)));
    sch.colorNode = vec3(1.0, 0.5, 0.17).mul(exp(dot2(e).mul(-4.5))).mul(0.2).mul(f.staerke);
    gruppe.add(new THREE.Mesh(vierecke([[f.x, f.y + 0.12, f.z]]), sch));
    // Funken: steigen auf, taumeln, verglühen
    const fu = stoff(), dauer = k.y.mul(0.8).add(0.7), lauf = t.div(dauer).add(k.x.mul(31)), u = fract(lauf), nr = floor(lauf), zuf = q => hash(nr.mul(13).add(k.z.mul(700)).add(q));
    const da = smoothstep(0.55, 0.8, zuf(4)), flug = vec3(sin(u.mul(9).add(k.x.mul(40))).mul(0.05).add(zuf(1).sub(0.5).mul(0.12)).mul(u), u.mul(zuf(3).mul(0.5).add(0.35)), cos(u.mul(8).add(k.y.mul(40))).mul(0.05).add(zuf(2).sub(0.5).mul(0.12)).mul(u));
    fu.positionNode = ort.add(flug).add(rechts.mul(e.x.mul(0.004))).add(hoch.mul(e.y.mul(0.006)));
    fu.colorNode = vec3(1.0, 0.5, 0.12).mul(smoothstep(1, 0.2, length(e))).mul(u.oneMinus()).mul(da).mul(6);
    gruppe.add(new THREE.Mesh(vierecke(Array.from({ length: 14 }, () => [f.x, f.y + 0.1, f.z, rz(), rz(), rz()])), fu));
    // Staub in der Luft: nur im Schein der Fackel sichtbar
    if (staub) {
      const st = stoff(), p0 = ort.add(vec3(sin(t.mul(0.11).add(k.x.mul(50))).mul(0.2), fract(t.mul(0.006).mul(k.y.add(0.5)).add(k.z)).sub(0.5).mul(1.8), cos(t.mul(0.09).add(k.y.mul(50))).mul(0.2)));
      const weg = length(p0.sub(vec3(f.x, f.y + 0.15, f.z))), gr = k.w.mul(0.004).add(0.0035);
      st.positionNode = p0.add(rechts.mul(e.x.mul(gr))).add(hoch.mul(e.y.mul(gr)));
      st.colorNode = vec3(1.0, 0.7, 0.42).mul(smoothstep(1, 0.3, length(e))).mul(float(0.35).div(weg.mul(weg).mul(3).add(0.4))).mul(smoothstep(0.1, 0.3, weg)).mul(f.staerke).mul(sin(t.mul(k.w.add(0.4)).add(k.x.mul(90))).mul(0.35).add(0.65));
      const l = []; while (l.length < staub) { const a = rz() * 6.283, r = 0.25 + 1.5 * Math.sqrt(rz()), hh = (rz() - 0.5) * 1.6; l.push([f.x + Math.cos(a) * r, f.y + 0.1 + hh, f.z + Math.sin(a) * r, rz(), rz(), rz(), rz()]); }
      const m = new THREE.Mesh(vierecke(l), st); m.userData.staub = true; gruppe.add(m);
    }
  }
  gruppe.traverse(n => { n.frustumCulled = n.isMesh ? true : n.frustumCulled; n.renderOrder = 5; });
  return gruppe;
}
function dot2(v) { return v.x.mul(v.x).add(v.y.mul(v.y)); }
