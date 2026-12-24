// Vorberechnetes Licht: je Lichtquelle (sechs Fackeln, Mond) eine Lage der Lichtkarte. Das Spiel zählt die Lagen zusammen,
// jede mit ihrer Farbe und ihrer eigenen, flackernden Stärke. Schatten und zurückgeworfenes Licht stecken schon darin.
// Die feine Oberfläche (Meißelspuren, Körner) kennt die Lichtkarte nicht: Darum wird jede Lage danach gewichtet,
// wie die feine Oberfläche zur jeweiligen Fackel steht. So streift das Licht sichtbar über den rauen Stein.
import * as THREE from 'three';
import { Fn, vec3, int, uniform, texture, uv, positionWorld, normalWorldGeometry, dot, normalize, clamp, max, mix, smoothstep, pow, cameraPosition, normalWorld } from 'three/tsl';
import { LICHT, LICHTKARTE } from './stoffe.js';

// Fürs Internet gepackt (werkzeug/webkopie.py): gzip, Bytes nach Stellen getrennt
async function auspacken(antwort) {
  const b = new Uint8Array(await new Response(antwort.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()), n = b.length / 4, w = new Uint32Array(n);
  for (let i = 0; i < n; i++) w[i] = b[i] | b[i + n] << 8 | b[i + 2 * n] << 16 | b[i + 3 * n] << 24;
  return w;
}

export async function lichtLaden(ordner = 'licht') {
  const hol = async n => { const a = await fetch(ordner + '/' + n); if (!a.ok) throw new Error('Licht fehlt: ' + n + ' (werkzeug/licht.bat laufen lassen)'); return a; };
  const [info, uvs, karte] = await Promise.all([hol('licht.json').then(a => a.json()), hol('uv.pak').then(auspacken), Promise.all([0, 1, 2, 3, 4, 5, 6].map(i => hol('lage' + i + '.pak').then(auspacken)))]).then(([a, b, c]) => { const g = new Uint32Array(c.reduce((s, x) => s + x.length, 0)); let o = 0; for (const x of c) { g.set(x, o); o += x.length; } return [a, b.buffer, g.buffer]; });
  const k = new THREE.DataArrayTexture(new Uint32Array(karte), info.groesse, info.groesse, info.lagen); k.format = THREE.RGBFormat; k.type = THREE.UnsignedInt5999Type; k.minFilter = k.magFilter = THREE.LinearFilter; k.needsUpdate = true;
  return { info, uv: new Float32Array(uvs), karte: k };
}

export const fackelFarbe = uniform(new THREE.Color().setRGB(...LICHT.fackelFarbe, THREE.LinearSRGBColorSpace));
export const helligkeit = uniform(1);   // alle Fackeln zusammen
// orte: Ort jeder Fackelflamme, in der Reihenfolge der Lagen
export function lichtAnlegen(materialien, l, orte) {
  const n = l.info.lagen, staerken = Array.from({ length: n }, () => uniform(1));   // letzte Lage = Mond
  const farbe = i => i === n - 1 ? vec3(...LICHT.mondFarbe).mul(LICHT.mond) : vec3(fackelFarbe).mul(LICHT.fackel).mul(helligkeit);
  const zu = i => i === n - 1 ? normalize(vec3(...LICHT.zumMond)) : normalize(vec3(orte[i].x, orte[i].y + LICHT.flammeUeberSchale, orte[i].z).sub(positionWorld));
  const GLANZ = { gold: [7, 46], bronze: [3.5, 30], alabaster: [0.5, 20], ton: [0.25, 14], relief: [0.55, 14], deckel: [0.45, 12], quarzit: [0.45, 12], fels: [0.16, 10], schutt: [0.16, 10], wandN: [0.12, 9], wandS: [0.12, 9], wandW: [0.12, 9], wandO: [0.12, 9] };
  const NAH = ['bronze', 'kohle', 'holz'];   // Teile der Fackel stehen fast in der Flamme: Helligkeit begrenzen   // Glanzlicht der Fackeln: Stärke, Schärfe
  const HEBEN = { relief: 1.55, quarzit: 1.45, deckel: 1.25 };   // der Sarkophag ist der Blickfang: etwas aufgehellt
  const karte = (fein, glanz, nah, heben) => Fn(() => {
    const V = normalize(cameraPosition.sub(positionWorld));
    let s = vec3(0);
    for (let i = 0; i < n; i++) {
      let lage = texture(l.karte, uv(1)).depth(int(i)).rgb.mul(farbe(i)).mul(staerken[i]);
      if (fein) { const L = zu(i), grob = dot(normalWorldGeometry, L); lage = lage.mul(mix(1, clamp(dot(fein, L).div(max(grob, 0.25)), 0, 2.4), smoothstep(0.02, 0.3, grob).mul(0.85))); }
      if (glanz && i < n - 1) lage = lage.mul(pow(max(dot(normalWorld, normalize(zu(i).add(V))), 0), glanz[1]).mul(glanz[0]).add(1));
      s = s.add(lage);
    }
    s = s.mul(Math.PI * heben); const l1 = s.dot(vec3(0.2126, 0.7152, 0.0722)), knie = nah ? 0.8 : 0.7;
    return s.div(max(l1.sub(knie), 0).mul(nah ? 1.2 : 0.34).add(1));   // grelle Stellen dicht an der Fackel weich begrenzen
  })();
  for (const [name, m] of Object.entries(materialien)) m.lightMapNode = LICHTKARTE.includes(name) ? karte(m.userData.nWelt, GLANZ[name], NAH.includes(name), HEBEN[name] ?? 1) : vec3(...LICHT.mondFarbe).mul(0.02 * LICHT.mond);
  return staerken;
}
